-- 0013 · x100-masters 0.9.0: alta abierta. Aditiva sobre 0012 (aplicada en producción).
-- NO APLICADA: la aplica Tomás en el SQL Editor, ANTES de publicar 0.9.0. Prueba local: scripts/x100_e2e_local.mts (pglite).
-- Contrato: docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, sección 10 «0.9: alta abierta».
--
-- Qué hace:
--   · Persona sola. Una empresa fija «Comunidad» (empresas.comunidad) sin dominios ni verificador. x100_masters_registro_solo
--     entrega un token verificado a cualquiera, sin llave de empresa. Sirve solo para enviar: lo que sube es el sobre de siempre,
--     sellado con una llave personal que no sale del equipo, y la copia anónima sellada para 100x. equipo2 no entrega a una
--     persona de la comunidad las filas de otra.
--   · Organización por autoservicio. x100_masters_alta_organizacion crea una empresa en estado 'pendiente' (dominio, organización
--     de Claude y verificador, que no es la llave). Una empresa pendiente NO resuelve por dominio ni entrega tokens: la gente sigue
--     como persona sola hasta que 100x la aprueba (update … set estado = 'activa'). Así registrar el dominio de una empresa ajena
--     no le quita nada a esa empresa ni le da ranking a quien lo registró.
--   · empresa_por_dominio solo mira empresas activas.
--
-- Decisiones donde el diseño no decía (las reporta el agente):
--   · El servidor no puede saber si quien pide la alta es admin de su empresa ni dueño del dominio: lo comprueba el mod (rol de la
--     organización de Claude, dominio que no es de correo gratuito) y, sobre todo, lo confirma 100x al aprobar.
--   · Límites: 120 altas solo por hora, 5 tokens vivos por persona; 10 solicitudes de organización por hora.
--   · Un dominio que ya es de una empresa activa no se puede pedir: responde estado 'existe' (la persona pide la llave a su admin).
--   · empresas.organizacion es único: una organización de Claude solo puede tener una solicitud.

begin;

alter table x100_masters.empresas
  add column if not exists estado text not null default 'activa',
  add column if not exists comunidad boolean not null default false,
  add column if not exists solicitada timestamptz;
alter table x100_masters.empresas drop constraint if exists empresas_estado_valido;
alter table x100_masters.empresas add constraint empresas_estado_valido check (estado in ('activa', 'pendiente'));
-- Una sola «Comunidad».
create unique index if not exists empresas_una_comunidad on x100_masters.empresas (comunidad) where comunidad;

insert into x100_masters.empresas (nombre, organizacion, dominios, comunidad, estado)
values ('Comunidad', 'x100-comunidad', '{}', true, 'activa')
on conflict (organizacion) do nothing;

-- Un dominio, una empresa activa (0007) y que no sea la comunidad.
create or replace function x100_masters.empresa_por_dominio(p_dominio text, p_organizacion text)
returns uuid
language sql stable set search_path = '' as $$
  with c as (
    select e.id, e.organizacion = nullif(trim(p_organizacion), '') as coincide
    from x100_masters.empresas e
    where lower(trim(p_dominio)) = any(e.dominios) and e.estado = 'activa' and not e.comunidad
  )
  select case when (select count(*) from c) = 1 then (select id from c) else (select id from c where coincide) end
$$;
revoke all on function x100_masters.empresa_por_dominio(text, text) from public;

-- Correos gratuitos: nadie los registra como «empresa».
create or replace function x100_masters.dominio_gratuito(p text) returns boolean
language sql immutable set search_path = '' as $$
  select lower(trim(p)) = any(array['gmail.com','googlemail.com','outlook.com','hotmail.com','live.com','msn.com','yahoo.com','ymail.com',
    'icloud.com','me.com','mac.com','aol.com','proton.me','protonmail.com','pm.me','gmx.com','gmx.net','mail.com','zoho.com','yandex.com',
    'yandex.ru','qq.com','163.com','126.com','outlook.es','hotmail.es','yahoo.es','hotmail.com.mx','live.com.mx','yahoo.com.mx'])
$$;
revoke all on function x100_masters.dominio_gratuito(text) from public;

-- ─── Persona sola ─────────────────────────────────────────────────────────────────────────────────────────────

create or replace function public.x100_masters_registro_solo(p_persona text, p_clave_publica text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_empresa uuid;
  v_nombre text;
  v_token text;
begin
  if coalesce(p_persona, '') !~ '^[0-9a-f]{64}$' then raise exception 'persona no válida'; end if;
  if coalesce(p_clave_publica, '') !~ '^[A-Za-z0-9_-]{43}$' then raise exception 'clave pública no válida'; end if;
  select e.id, e.nombre into v_empresa, v_nombre from x100_masters.empresas e where e.comunidad;
  if v_empresa is null then raise exception 'comunidad no disponible'; end if;
  if (select count(*) from x100_masters.llaves l where l.empresa = v_empresa and l.creada > now() - interval '1 hour') >= 120 then
    raise exception 'demasiados registros';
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

-- equipo2 (0012) + la comunidad solo ve sus propias filas.
create or replace function public.x100_masters_equipo2(p_llave text, p_rol text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
  v_nombre text;
  v_comunidad boolean;
  v_admin boolean;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.llave_valida(p_llave, 'lectura') k;
  select e.nombre, e.comunidad into v_nombre, v_comunidad from x100_masters.empresas e where e.id = v_empresa;
  -- Rol declarado por el mod (como hoy) o admin fijado en el alta (llaves.admin, desde la tabla admins). Nunca en la comunidad.
  v_admin := not v_comunidad and (coalesce(p_rol in ('owner', 'primary_owner', 'admin'), false)
    or coalesce((select l.admin from x100_masters.llaves l where l.llave = encode(extensions.digest(p_llave, 'sha256'), 'hex')), false));

  return jsonb_build_object(
    'empresa', v_nombre,
    'empresa_id', v_empresa,
    'admin', v_admin,
    'corte', now(),
    'filas', (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'persona', u.persona, 'yo', u.persona = v_persona, 'herramienta', u.herramienta,
          'dia', u.dia, 'enviado', u.enviado, 'cifrado', u.cifrado)
        || case when v_admin then jsonb_build_object('cifrado_admin', u.cifrado_admin) else '{}'::jsonb end
        order by u.persona, u.herramienta), '[]'::jsonb)
      from (
        select distinct on (s.persona, s.herramienta) s.persona, s.herramienta, s.dia, s.enviado, s.cifrado, s.cifrado_admin
        from x100_masters.sobres s
        where s.empresa = v_empresa and s.esquema = 'x100-masters/6' and s.dia >= current_date - 60
          and (not v_comunidad or s.persona = v_persona)
        order by s.persona, s.herramienta, s.dia desc, s.enviado desc
      ) u
    ),
    'combinado', (select c.cifrado from x100_masters.combinados c where c.empresa = v_empresa and c.persona = v_persona)
  );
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
    -- La misma organización de Claude ya pidió: no crea otra fila (si cambió el dominio o el verificador, lo cambia mientras siga pendiente).
    if v_existente.comunidad then raise exception 'organización no válida'; end if;
    if v_existente.estado = 'activa' then return jsonb_build_object('estado', 'existe'); end if;
    update x100_masters.empresas
      set dominios = array[v_dominio], verificadores = array[p_verificador], solicitada = now()
    where id = v_existente.id;
    return jsonb_build_object('estado', 'pendiente', 'empresa_id', v_existente.id);
  end if;
  if (select count(*) from x100_masters.empresas e where e.solicitada > now() - interval '1 hour') >= 10 then
    raise exception 'demasiadas solicitudes';
  end if;
  insert into x100_masters.empresas (nombre, organizacion, dominios, verificadores, estado, solicitada)
  values (initcap(split_part(v_dominio, '.', 1)), v_organizacion, array[v_dominio], array[p_verificador], 'pendiente', now())
  returning id into v_id;
  return jsonb_build_object('estado', 'pendiente', 'empresa_id', v_id);
end;
$$;

-- ─── Permisos ─────────────────────────────────────────────────────────────────────────────────────────────────

revoke all on function public.x100_masters_registro_solo(text, text) from public;
revoke all on function public.x100_masters_alta_organizacion(text, text, text) from public;
revoke all on function public.x100_masters_equipo2(text, text) from public;
grant execute on function public.x100_masters_registro_solo(text, text) to anon, authenticated;
grant execute on function public.x100_masters_alta_organizacion(text, text, text) to anon, authenticated;
grant execute on function public.x100_masters_equipo2(text, text) to anon, authenticated;

commit;

-- ─── Aprobar o rechazar una solicitud (Tomás, a mano, después de comprobar que quien la pidió es de esa empresa) ──────────────
-- Ver lo pendiente:
--   select id, nombre, dominios, organizacion, solicitada from x100_masters.empresas where estado = 'pendiente' order by solicitada;
-- Aprobar (desde ese momento los correos del dominio se dan de alta con la llave de la empresa):
--   update x100_masters.empresas set estado = 'activa' where id = '<empresa uuid>' and estado = 'pendiente';
-- Rechazar (no hay nada colgando de una empresa pendiente: no tiene llaves ni sobres):
--   delete from x100_masters.empresas where id = '<empresa uuid>' and estado = 'pendiente';

-- ─── Para deshacer (transacción aparte) ──────────────────────────────────────────────────────────────────────────
-- Vuelve a correr el bloque equipo2 de 0012_x100_masters_seguridad.sql y empresa_por_dominio de 0007, y:
-- begin;
-- drop function if exists public.x100_masters_registro_solo(text, text);
-- drop function if exists public.x100_masters_alta_organizacion(text, text, text);
-- drop function if exists x100_masters.dominio_gratuito(text);
-- delete from x100_masters.llaves where empresa in (select id from x100_masters.empresas where comunidad);
-- delete from x100_masters.sobres where empresa in (select id from x100_masters.empresas where comunidad);
-- delete from x100_masters.empresas where comunidad or estado = 'pendiente';
-- drop index if exists x100_masters.empresas_una_comunidad;
-- alter table x100_masters.empresas drop constraint if exists empresas_estado_valido,
--   drop column if exists estado, drop column if exists comunidad, drop column if exists solicitada;
-- commit;
