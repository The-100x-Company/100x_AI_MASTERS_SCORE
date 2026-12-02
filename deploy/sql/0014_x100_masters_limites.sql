-- 0014 · x100-masters 0.9.2: límites por IP y solicitudes de organización que no se sobrescriben. Aditiva sobre 0013 (aplicada en producción).
-- NO APLICADA: requiere GO de Tomás (la aplica en el SQL Editor). Prueba local: scripts/x100_e2e_local.mts (pglite).
-- Cierra CR5 y CR6 del code review 0.9.0.
--
-- Qué hace:
--   · CR5. x100_masters_alta_organizacion: si ya hay una solicitud pendiente de la misma organización y llega otro verificador u otro
--     dominio, NO sobrescribe. Responde {estado: pendiente, empresa_id} y no toca dominios ni verificadores. Solo anota, en columnas
--     nuevas de empresas, cuántas veces y cuándo se pidió (solicitudes, ultima_solicitud) y si llegó un verificador o un dominio
--     distinto (en_disputa). 100x ve eso al aprobar y no aprueba a ciegas.
--   · CR6. Límite por IP además del global. p_persona lo elige quien llama: un límite por persona no frena nada. El cubo es el sha256 de
--     la primera IP de x-forwarded-for (request.headers de PostgREST). Se guarda solo el hash, nunca la IP, en x100_masters.limites
--     (sin grants, RLS activado sin políticas) y se limpia lo de más de 1 h dentro de las mismas funciones.
--     Sin cabeceras (pglite, llamadas directas) el cubo es null y solo rige el límite global.
--       - altas solo: 10 por IP y hora; global 600 por hora (antes 120).
--       - solicitudes de organización nuevas: 3 por IP y hora; global 30 por hora (antes 10).
--   · Redefine x100_masters_registro_solo y x100_masters_alta_organizacion partiendo del cuerpo de 0013.
--
-- Decisión: una solicitud repetida de la misma organización no cuenta contra el límite por IP (no crea filas); solo suma a solicitudes.

begin;

alter table x100_masters.empresas
  add column if not exists solicitudes int not null default 1,
  add column if not exists ultima_solicitud timestamptz,
  add column if not exists en_disputa boolean not null default false;

-- Cubos de límite por IP. Solo el hash.
create table if not exists x100_masters.limites (
  cubo text not null,
  accion text not null,
  momento timestamptz not null default now()
);
create index if not exists limites_cubo_accion_momento on x100_masters.limites (cubo, accion, momento desc);
create index if not exists limites_momento on x100_masters.limites (momento);
alter table x100_masters.limites enable row level security;
revoke all on table x100_masters.limites from public, anon, authenticated;

-- Cubo de la IP de quien llama: sha256 de la primera IP de x-forwarded-for, o null si no hay cabeceras.
create or replace function x100_masters.cubo_ip() returns text
language plpgsql stable set search_path = '' as $$
declare
  v_ip text;
begin
  begin
    v_ip := trim(split_part(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ''), ',', 1));
  exception when others then
    return null;
  end;
  if v_ip = '' then return null; end if;
  return encode(extensions.digest(v_ip, 'sha256'), 'hex');
end;
$$;
revoke all on function x100_masters.cubo_ip() from public;

-- ─── Persona sola ─────────────────────────────────────────────────────────────────────────────────────────────

create or replace function public.x100_masters_registro_solo(p_persona text, p_clave_publica text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_empresa uuid;
  v_nombre text;
  v_token text;
  v_cubo text := x100_masters.cubo_ip();
begin
  if coalesce(p_persona, '') !~ '^[0-9a-f]{64}$' then raise exception 'persona no válida'; end if;
  if coalesce(p_clave_publica, '') !~ '^[A-Za-z0-9_-]{43}$' then raise exception 'clave pública no válida'; end if;
  select e.id, e.nombre into v_empresa, v_nombre from x100_masters.empresas e where e.comunidad;
  if v_empresa is null then raise exception 'comunidad no disponible'; end if;
  delete from x100_masters.limites where momento < now() - interval '1 hour';
  if (select count(*) from x100_masters.llaves l where l.empresa = v_empresa and l.creada > now() - interval '1 hour') >= 600 then
    raise exception 'demasiados registros';
  end if;
  if v_cubo is not null then
    if (select count(*) from x100_masters.limites m where m.cubo = v_cubo and m.accion = 'solo' and m.momento > now() - interval '1 hour') >= 10 then
      raise exception 'demasiados registros';
    end if;
    insert into x100_masters.limites (cubo, accion) values (v_cubo, 'solo');
  end if;
  -- Hasta cinco equipos por persona: el sexto retira el más viejo (como en registro2).
  update x100_masters.llaves set revocada = true
  where llave in (
    select l.llave from x100_masters.llaves l
    where l.persona = p_persona and l.empresa = v_empresa and not l.revocada
    order by l.creada desc offset 4);
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into x100_masters.llaves (llave, persona, empresa, origen, admin, perfil, verificada)
  values (encode(extensions.digest(v_token, 'sha256'), 'hex'), p_persona, v_empresa, 'personal', false, null, true);
  return jsonb_build_object(
    'empresa', v_nombre, 'empresa_id', v_empresa, 'ranking', null, 'llave', v_token, 'perfil', false, 'interna', false, 'solo', true);
end;
$$;

-- ─── Organización por autoservicio ────────────────────────────────────────────────────────────────────────────

create or replace function public.x100_masters_alta_organizacion(
  p_dominio text, p_organizacion text, p_verificador text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_dominio text := lower(trim(coalesce(p_dominio, '')));
  v_organizacion text := trim(coalesce(p_organizacion, ''));
  v_existente x100_masters.empresas%rowtype;
  v_id uuid;
  v_cubo text := x100_masters.cubo_ip();
begin
  if v_dominio !~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$' or length(v_dominio) > 100 then raise exception 'dominio no válido'; end if;
  if x100_masters.dominio_gratuito(v_dominio) then raise exception 'dominio de correo gratuito'; end if;
  if length(v_organizacion) < 8 or length(v_organizacion) > 80 then raise exception 'organización no válida'; end if;
  if coalesce(p_verificador, '') !~ '^[0-9a-f]{64}$' then raise exception 'verificador no válido'; end if;
  -- El dominio ya es de una empresa activa: no se pide otra vez (la persona pide la llave a su administrador).
  if exists (select 1 from x100_masters.empresas e where v_dominio = any(e.dominios) and e.estado = 'activa' and not e.comunidad) then
    return jsonb_build_object('estado', 'existe');
  end if;
  select * into v_existente from x100_masters.empresas e where e.organizacion = v_organizacion;
  if found then
    if v_existente.comunidad then raise exception 'organización no válida'; end if;
    if v_existente.estado = 'activa' then return jsonb_build_object('estado', 'existe'); end if;
    -- La misma organización de Claude ya pidió: no se sobrescribe nada. Si llega otro verificador u otro dominio, queda marcada
    -- en disputa para que 100x no apruebe a ciegas; los dominios y verificadores originales no cambian.
    update x100_masters.empresas
      set solicitudes = solicitudes + 1,
          ultima_solicitud = now(),
          en_disputa = en_disputa or not (verificadores = array[p_verificador] and dominios = array[v_dominio])
    where id = v_existente.id;
    return jsonb_build_object('estado', 'pendiente', 'empresa_id', v_existente.id);
  end if;
  delete from x100_masters.limites where momento < now() - interval '1 hour';
  if (select count(*) from x100_masters.empresas e where e.solicitada > now() - interval '1 hour') >= 30 then
    raise exception 'demasiadas solicitudes';
  end if;
  if v_cubo is not null then
    if (select count(*) from x100_masters.limites m where m.cubo = v_cubo and m.accion = 'organizacion' and m.momento > now() - interval '1 hour') >= 3 then
      raise exception 'demasiadas solicitudes';
    end if;
    insert into x100_masters.limites (cubo, accion) values (v_cubo, 'organizacion');
  end if;
  insert into x100_masters.empresas (nombre, organizacion, dominios, verificadores, estado, solicitada, ultima_solicitud)
  values (initcap(split_part(v_dominio, '.', 1)), v_organizacion, array[v_dominio], array[p_verificador], 'pendiente', now(), now())
  returning id into v_id;
  return jsonb_build_object('estado', 'pendiente', 'empresa_id', v_id);
end;
$$;

-- ─── Permisos ─────────────────────────────────────────────────────────────────────────────────────────────────

revoke all on function public.x100_masters_registro_solo(text, text) from public;
revoke all on function public.x100_masters_alta_organizacion(text, text, text) from public;
grant execute on function public.x100_masters_registro_solo(text, text) to anon, authenticated;
grant execute on function public.x100_masters_alta_organizacion(text, text, text) to anon, authenticated;

commit;

-- ─── Aprobar o rechazar una solicitud (Tomás, a mano, después de comprobar que quien la pidió es de esa empresa) ──────────────
-- Ver lo pendiente. NO aprobar una fila con en_disputa = true sin confirmar con el administrador de esa empresa cuál es el
-- verificador y el dominio correctos (alguien más pidió con otro verificador u otro dominio); solicitudes y ultima_solicitud dicen cuántas veces:
--   select id, nombre, dominios, organizacion, solicitada, solicitudes, ultima_solicitud, en_disputa
--   from x100_masters.empresas where estado = 'pendiente' order by en_disputa desc, solicitada;
-- Aprobar (desde ese momento los correos del dominio se dan de alta con la llave de la empresa):
--   update x100_masters.empresas set estado = 'activa' where id = '<empresa uuid>' and estado = 'pendiente' and not en_disputa;
-- Si estaba en disputa y ya se confirmó, se limpia a propósito: update x100_masters.empresas set en_disputa = false where id = '<empresa uuid>';
-- Rechazar (no hay nada colgando de una empresa pendiente: no tiene llaves ni sobres):
--   delete from x100_masters.empresas where id = '<empresa uuid>' and estado = 'pendiente';

-- ─── Para deshacer (transacción aparte) ──────────────────────────────────────────────────────────────────────────
-- Vuelve a correr desde 0013_x100_masters_abierta.sql las funciones x100_masters_registro_solo y x100_masters_alta_organizacion
-- (create or replace con su cuerpo original), y después:
-- begin;
-- drop function if exists x100_masters.cubo_ip();
-- drop table if exists x100_masters.limites;
-- alter table x100_masters.empresas drop column if exists solicitudes, drop column if exists ultima_solicitud, drop column if exists en_disputa;
-- commit;
