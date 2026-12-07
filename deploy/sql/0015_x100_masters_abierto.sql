-- 0015 · x100-masters 0.10.0: «Score abierto» (AFD D1–D16 de Tomás, 2026-12-07). Aditiva sobre 0013 (aplicada en producción).
-- NO APLICADA. Se aplica solo con el OK de Tomás. Prueba local: scripts/x100_e2e_local.mts, sección 11 (pglite).
-- Contrato: docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, sección 11. Sustituye a 0014, que nunca se aplicó (D12: solo un tope duro).
--
-- Invariantes (D15: nadie borra datos ni reinstala): no cambia ninguna firma que use la 0.9.x, ni persona_k, ni el esquema
-- 'x100-masters/6', ni los sobres guardados. Todo lo nuevo son columnas con valor por defecto, tablas y funciones nuevas.
--
-- Qué hace:
--   · D1 · La organización es su llave. empresas.huellas = sha256 de cada verificador. x100_masters_registro3 encuentra la empresa por
--     esa huella, sin dominio, sin id de organización de Claude y sin correo. x100_masters_alta_org crea la empresa ya activa: quien no
--     tiene la llave no obtiene nada, así que no hace falta la aprobación de 100x.
--   · D2 + D17 · empresas.ve_100x, tres niveles de lo que 100x puede leer: 'anonimo' (ni la organización ni los miembros: solo
--     puntajes; global no entrega empresa ni nombre), 'organizacion' (la organización y los puntajes, nada de los miembros) y 'todo'
--     (también el nombre de cada persona, después de que vio el aviso D8). Por defecto 'todo'; las empresas que ya existen también
--     pasan a 'todo' (D17: autorizado por Tomás, admin de ISMO). Lo que va dentro de la copia lo decide el mod; el servidor no la abre.
--   · D21 · Visores: un owner o admin de Claude da a una lista de personas la vista de admin de toda la organización. La lista viaja
--     como persona_k (HMAC con la llave de la organización del sha256 del correo): ni el correo ni un hash comparable entre empresas.
--   · D3–D6 · Enlace de cuentas de una misma persona. El servidor solo guarda a qué grupo (32 hex, derivado en el equipo de una llave
--     personal) pertenece cada cuenta, y un resumen sellado con esa llave por cuenta. El combinado se calcula en los equipos de la
--     persona. Máximo de cuentas por grupo: parámetro 'max_cuentas' (2). empresas.bloquea_combinado: la organización lo puede bloquear.
--   · D12 · Tope duro de personas: parámetro 'tope_personas' (30 000) en cada alta nueva (registro2, registro_solo, registro3) y en
--     alta_org (empresas nuevas). Nada más se fuerza.
--   · D14 · x100_masters_retira_solo: la persona que ya envía con la llave de su organización retira su propia alta de «Comunidad».
--     global deja de mostrar esas filas. No borra nada y se revierte.
--
-- Decisiones donde el AFD no decía (las reporta el agente):
--   · El ajuste de ve_100x y bloquea_combinado después del alta lo hace 100x con su OK (SQL al final), no un RPC: el servidor no puede
--     comprobar el rol que declara el mod, y cualquiera con la llave podría cambiarlo.
--   · La persona cuenta una vez por (empresa, persona_k) en llaves no revocadas.
--   · registro3 acepta una empresa 'pendiente' de 0.9 si la prueba de llave coincide (D1); el camino por dominio de la 0.9.x sigue
--     viendo solo empresas activas.

begin;

-- ─── Parámetros que edita 100x ────────────────────────────────────────────────────────────────────────────────

create table if not exists x100_masters.parametros (
  clave text primary key,
  valor jsonb not null,
  nota text
);
alter table x100_masters.parametros enable row level security;
insert into x100_masters.parametros (clave, valor, nota) values
  ('tope_personas', '30000'::jsonb, 'D12: máximo de personas (empresa, persona_k) y de empresas. Freno duro.'),
  ('max_cuentas', '2'::jsonb, 'D5: máximo de cuentas que una persona enlaza en un grupo.')
on conflict (clave) do nothing;

create or replace function x100_masters.parametro(p_clave text, p_defecto integer) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce((select (p.valor #>> '{}')::integer from x100_masters.parametros p where p.clave = p_clave), p_defecto);
$$;

-- D12: ¿cabe una persona más? Quien ya tiene alta en esa empresa siempre cabe.
create or replace function x100_masters.cupo_ok(p_empresa uuid, p_persona text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from x100_masters.llaves l where l.empresa = p_empresa and l.persona = p_persona)
    or (select count(*) from (select distinct l.empresa, l.persona from x100_masters.llaves l where not l.revocada) u)
       < x100_masters.parametro('tope_personas', 30000);
$$;

-- ─── Empresas: huella de la llave, qué ve 100x, combinado ────────────────────────────────────────────────────

alter table x100_masters.empresas
  add column if not exists huellas text[] not null default '{}',
  add column if not exists ve_100x text not null default 'todo',
  add column if not exists bloquea_combinado boolean not null default false;
alter table x100_masters.empresas drop constraint if exists empresas_ve_100x_valido;
alter table x100_masters.empresas add constraint empresas_ve_100x_valido check (ve_100x in ('anonimo', 'organizacion', 'todo'));
create index if not exists empresas_huellas on x100_masters.empresas using gin (huellas);

create or replace function x100_masters.huella(p_verificador text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(lower(p_verificador), 'sha256'), 'hex');
$$;

-- Las que ya existen: huellas de sus verificadores y nivel 'todo' (D17).
update x100_masters.empresas e
  set huellas = coalesce((select array_agg(x100_masters.huella(v)) from unnest(e.verificadores) v), '{}');
update x100_masters.empresas set ve_100x = 'todo';

-- ─── Personas retiradas de «Comunidad» (D14) ─────────────────────────────────────────────────────────────────

create table if not exists x100_masters.retiradas (
  empresa uuid not null,
  persona text not null,
  creado timestamptz not null default now(),
  primary key (empresa, persona)
);
alter table x100_masters.retiradas enable row level security;

-- ─── Visores de toda la organización (D21) ──────────────────────────────────────────────────────────────────

create table if not exists x100_masters.visores (
  empresa uuid not null,
  persona text not null check (persona ~ '^[0-9a-f]{64}$'),
  creado timestamptz not null default now(),
  primary key (empresa, persona)
);
alter table x100_masters.visores enable row level security;

-- ─── Grupos de cuentas de una persona (D3–D6) ───────────────────────────────────────────────────────────────

create table if not exists x100_masters.enlaces (
  empresa uuid not null,
  persona text not null,
  grupo text not null check (grupo ~ '^[0-9a-f]{32}$'),
  creado timestamptz not null default now(),
  primary key (empresa, persona)
);
create index if not exists enlaces_grupo on x100_masters.enlaces (grupo);
alter table x100_masters.enlaces enable row level security;

create table if not exists x100_masters.resumenes (
  empresa uuid not null,
  persona text not null,
  grupo text not null,
  dia date not null,
  sobre text not null,
  recibido timestamptz not null default now(),
  primary key (empresa, persona)
);
create index if not exists resumenes_grupo on x100_masters.resumenes (grupo);
alter table x100_masters.resumenes enable row level security;

-- ─── registro3: la empresa por la huella de su llave (D1) ────────────────────────────────────────────────────

create or replace function public.x100_masters_registro3(p_persona text, p_clave_publica text, p_prueba text, p_huella text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_e x100_masters.empresas%rowtype;
  v_token text;
begin
  if coalesce(p_persona, '') !~ '^[0-9a-f]{64}$' then raise exception 'persona no válida'; end if;
  if coalesce(p_clave_publica, '') !~ '^[A-Za-z0-9_-]{43}$' then raise exception 'clave pública no válida'; end if;
  if coalesce(p_huella, '') !~ '^[0-9a-f]{64}$' then raise exception 'huella no válida'; end if;
  select * into v_e from x100_masters.empresas e where e.huellas @> array[p_huella] and not e.comunidad limit 1;
  if not found then return jsonb_build_object('empresa', null); end if;
  if coalesce(p_prueba, '') !~ '^[0-9a-fA-F]{64}$' or not exists (
    select 1 from unnest(v_e.verificadores) v
    where encode(extensions.hmac(convert_to(p_persona || '|' || p_clave_publica, 'UTF8'), decode(v, 'hex'), 'sha256'), 'hex') = lower(p_prueba)
  ) then
    raise exception 'llave de empresa no coincide';
  end if;
  if (select count(*) from x100_masters.llaves l where l.empresa = v_e.id and l.creada > now() - interval '1 hour') >= 60 then
    raise exception 'demasiados registros';
  end if;
  if not x100_masters.cupo_ok(v_e.id, p_persona) then raise exception 'cupo lleno'; end if;
  update x100_masters.llaves set revocada = true
  where llave in (
    select l.llave from x100_masters.llaves l
    where l.persona = p_persona and l.empresa = v_e.id and not l.revocada
    order by l.creada desc offset 4);
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into x100_masters.llaves (llave, persona, empresa, origen, admin, perfil, verificada)
  values (encode(extensions.digest(v_token, 'sha256'), 'hex'), p_persona, v_e.id, 'team', false, null, true);
  insert into x100_masters.instalaciones (empresa, persona, clave_publica, perfil) values (v_e.id, p_persona, p_clave_publica, null)
  on conflict (empresa, persona) do update set clave_publica = excluded.clave_publica, vista = now();
  return jsonb_build_object(
    'empresa', v_e.nombre, 'empresa_id', v_e.id, 'ranking', 'Ranking ' || v_e.nombre, 'llave', v_token,
    'perfil', false, 'interna', v_e.interna, 've_100x', v_e.ve_100x, 'combina', not v_e.bloquea_combinado);
end;
$$;

-- ─── alta_org: la organización nace activa con su llave (D1, D2) ─────────────────────────────────────────────

create or replace function public.x100_masters_alta_org(p_nombre text, p_verificador text, p_ve_100x text default 'todo')
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_nombre text := trim(regexp_replace(coalesce(p_nombre, ''), '[[:cntrl:]<>]', '', 'g'));
  v_huella text;
  v_id uuid;
begin
  if length(v_nombre) < 2 or length(v_nombre) > 60 then raise exception 'nombre no válido'; end if;
  if coalesce(p_verificador, '') !~ '^[0-9a-f]{64}$' then raise exception 'verificador no válido'; end if;
  if coalesce(p_ve_100x, '') not in ('anonimo', 'organizacion', 'todo') then raise exception 've_100x no válido'; end if;
  v_huella := x100_masters.huella(p_verificador);
  select e.id into v_id from x100_masters.empresas e where e.huellas @> array[v_huella];
  if found then return jsonb_build_object('estado', 'existe', 'empresa_id', v_id); end if;
  if (select count(*) from x100_masters.empresas) >= x100_masters.parametro('tope_personas', 30000) then raise exception 'cupo lleno'; end if;
  insert into x100_masters.empresas (nombre, organizacion, dominios, verificadores, huellas, estado, ve_100x, solicitada)
  values (v_nombre, 'llave:' || left(v_huella, 32), '{}', array[lower(p_verificador)], array[v_huella], 'activa', p_ve_100x, now())
  returning id into v_id;
  return jsonb_build_object('estado', 'activa', 'empresa_id', v_id);
end;
$$;

-- ─── registro2 (0012) y registro_solo (0013) con el tope de D12; nada más cambia ─────────────────────────────

create or replace function public.x100_masters_registro2(
  p_persona text, p_dominio text, p_organizacion text, p_clave_publica text, p_prueba text, p_abierta text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_empresa uuid;
  v_nombre text;
  v_interna boolean;
  v_verificadores text[];
  v_origen text;
  v_token text;
  v_admin boolean;
  v_perfil uuid;
begin
  if coalesce(p_persona, '') !~ '^[0-9a-f]{64}$' then raise exception 'persona no válida'; end if;
  if coalesce(p_abierta, '') !~ '^[0-9a-f]{64}$' or p_abierta = p_persona then raise exception 'persona no válida'; end if;
  if coalesce(p_clave_publica, '') !~ '^[A-Za-z0-9_-]{43}$' then raise exception 'clave pública no válida'; end if;
  v_empresa := x100_masters.empresa_por_dominio(p_dominio, p_organizacion);
  if v_empresa is null then
    select a.empresa into v_empresa
    from x100_masters.aceptados a join x100_masters.empresas e on e.id = a.empresa
    where a.persona = p_abierta
    order by coalesce(e.organizacion = nullif(trim(p_organizacion), ''), false) desc, a.creado asc
    limit 1;
  end if;
  if v_empresa is null then return jsonb_build_object('empresa', null); end if;
  select e.nombre, e.interna, e.verificadores into v_nombre, v_interna, v_verificadores
  from x100_masters.empresas e where e.id = v_empresa;
  if coalesce(cardinality(v_verificadores), 0) = 0 then raise exception 'empresa sin verificador'; end if;
  if coalesce(p_prueba, '') !~ '^[0-9a-fA-F]{64}$' or not exists (
    select 1 from unnest(v_verificadores) v
    where encode(extensions.hmac(convert_to(p_persona || '|' || p_clave_publica, 'UTF8'), decode(v, 'hex'), 'sha256'), 'hex') = lower(p_prueba)
  ) then
    raise exception 'llave de empresa no coincide';
  end if;
  v_origen := x100_masters.origen_de(v_empresa, p_organizacion);
  if (select count(*) from x100_masters.llaves l where l.empresa = v_empresa and l.creada > now() - interval '1 hour') >= 60 then
    raise exception 'demasiados registros';
  end if;
  if v_origen is distinct from 'team'
     and (select count(*) from x100_masters.llaves l where l.empresa = v_empresa and l.origen is distinct from 'team' and l.creada > now() - interval '1 hour') >= 20 then
    raise exception 'demasiados registros';
  end if;
  if not x100_masters.cupo_ok(v_empresa, p_persona) then raise exception 'cupo lleno'; end if;
  v_admin := exists (select 1 from x100_masters.admins a where a.empresa = v_empresa and a.persona = p_abierta);
  select f.perfil into v_perfil from x100_masters.perfiles f where f.persona = p_abierta;
  update x100_masters.llaves set revocada = true
  where llave in (
    select l.llave from x100_masters.llaves l
    where l.persona = p_persona and l.empresa = v_empresa and not l.revocada
    order by l.creada desc offset 4);
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into x100_masters.llaves (llave, persona, empresa, origen, admin, perfil, verificada)
  values (encode(extensions.digest(v_token, 'sha256'), 'hex'), p_persona, v_empresa, v_origen, v_admin, v_perfil, true);
  insert into x100_masters.instalaciones (empresa, persona, clave_publica, perfil) values (v_empresa, p_persona, p_clave_publica, v_perfil)
  on conflict (empresa, persona) do update set clave_publica = excluded.clave_publica, perfil = excluded.perfil, vista = now();
  return jsonb_build_object(
    'empresa', v_nombre, 'empresa_id', v_empresa, 'ranking', 'Ranking ' || v_nombre, 'llave', v_token,
    'perfil', v_perfil is not null, 'interna', v_interna);
end;
$$;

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
  if not x100_masters.cupo_ok(v_empresa, p_persona) then raise exception 'cupo lleno'; end if;
  update x100_masters.llaves set revocada = true
  where llave in (
    select l.llave from x100_masters.llaves l
    where l.persona = p_persona and l.empresa = v_empresa and not l.revocada
    order by l.creada desc offset 4);
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into x100_masters.llaves (llave, persona, empresa, origen, admin, perfil, verificada)
  values (encode(extensions.digest(v_token, 'sha256'), 'hex'), p_persona, v_empresa, 'personal', false, null, true);
  -- D14: si esta persona se había retirado y vuelve a la comunidad (perdió la llave de su organización), reaparece.
  delete from x100_masters.retiradas r where r.empresa = v_empresa and r.persona = p_persona;
  return jsonb_build_object(
    'empresa', v_nombre, 'empresa_id', v_empresa, 'ranking', null, 'llave', v_token, 'perfil', false, 'interna', false, 'solo', true);
end;
$$;

-- ─── envia: igual que 0012 (se vuelve a crear para dejar la 0015 completa; no cambia nada) ──────────────────────

create or replace function public.x100_masters_envia(p_llave text, p_sobres jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
  v_perfil boolean;
  v_s jsonb;
  v_dia date;
  v_herr text;
  v_llave_id text;
  v_enviado timestamptz;
  v_n integer := 0;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.llave_valida(p_llave, 'envio') k;
  if jsonb_typeof(p_sobres) is distinct from 'array' then raise exception 'sobres no válidos'; end if;
  if octet_length(p_sobres::text) > 2000000 then raise exception 'sobres demasiado grandes'; end if;
  if jsonb_array_length(p_sobres) > 60 then raise exception 'demasiados sobres'; end if;
  select l.perfil is not null into v_perfil
  from x100_masters.llaves l where l.llave = encode(extensions.digest(p_llave, 'sha256'), 'hex');

  for v_s in select value from jsonb_array_elements(p_sobres) loop
    if jsonb_typeof(v_s) is distinct from 'object' then raise exception 'sobre no válido'; end if;
    if coalesce(v_s->>'dia', '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'sobre no válido: día'; end if;
    v_dia := (v_s->>'dia')::date;
    if v_dia < current_date - 60 or v_dia > current_date + 1 then raise exception 'sobre no válido: día fuera de rango'; end if;
    v_herr := coalesce(v_s->>'herramienta', 'claude-code');
    if v_herr <> 'claude-code' then raise exception 'sobre no válido: herramienta'; end if;
    v_llave_id := nullif(v_s->>'llave_id', '');
    if v_llave_id is not null and v_llave_id !~ '^[A-Za-z0-9]{1,16}$' then raise exception 'sobre no válido: llave_id'; end if;
    if v_s->>'cifrado' is null then raise exception 'sobre no válido: falta cifrado'; end if;
    if not (x100_masters.campo_cifrado_ok(v_s->>'cifrado')
        and x100_masters.campo_cifrado_ok(v_s->>'cifrado_admin')
        and x100_masters.campo_cifrado_ok(v_s->>'copia_100x')
        and x100_masters.campo_cifrado_ok(v_s->>'aporte_100x')) then
      raise exception 'sobre no válido: campo no cifrado o demasiado grande';
    end if;
    begin
      v_enviado := coalesce(nullif(v_s->>'enviado', '')::timestamptz, now());
    exception when others then
      v_enviado := now();
    end;
    if v_enviado > now() + interval '1 day' then v_enviado := now(); end if;
    v_enviado := date_trunc('day', v_enviado);

    insert into x100_masters.sobres (empresa, persona, herramienta, dia, esquema, version, llave_id, enviado, recibido,
                                     cifrado, cifrado_admin, copia_100x, aporte_100x)
    values (v_empresa, v_persona, v_herr, v_dia, left(v_s->>'esquema', 32), left(v_s->>'version', 32), v_llave_id, v_enviado,
            date_trunc('day', now()),
            v_s->>'cifrado', v_s->>'cifrado_admin',
            v_s->>'copia_100x',
            case when v_perfil then v_s->>'aporte_100x' end)
    on conflict (empresa, persona, herramienta, dia) do update set
      esquema = excluded.esquema, version = excluded.version, llave_id = excluded.llave_id,
      enviado = excluded.enviado, recibido = excluded.recibido,
      cifrado = excluded.cifrado, cifrado_admin = excluded.cifrado_admin,
      copia_100x = excluded.copia_100x, aporte_100x = excluded.aporte_100x;
    v_n := v_n + 1;
  end loop;

  return jsonb_build_object('guardados', v_n);
end;
$$;

-- ─── equipo2 (0013) + ve_100x y combina, para que el mod siga la decisión vigente ────────────────────────────

create or replace function public.x100_masters_equipo2(p_llave text, p_rol text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
  v_e x100_masters.empresas%rowtype;
  v_admin boolean;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.llave_valida(p_llave, 'lectura') k;
  select * into v_e from x100_masters.empresas e where e.id = v_empresa;
  -- D21: admin = owner o admin de Claude (rol declarado), admin fijado en el alta (0.9) o visor de la organización.
  v_admin := not v_e.comunidad and (coalesce(p_rol in ('owner', 'primary_owner', 'admin'), false)
    or coalesce((select l.admin from x100_masters.llaves l where l.llave = encode(extensions.digest(p_llave, 'sha256'), 'hex')), false)
    or exists (select 1 from x100_masters.visores v where v.empresa = v_empresa and v.persona = v_persona));

  return jsonb_build_object(
    'empresa', v_e.nombre,
    'empresa_id', v_empresa,
    'admin', v_admin,
    'corte', now(),
    've_100x', v_e.ve_100x,
    'combina', not v_e.bloquea_combinado,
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
          and (not v_e.comunidad or s.persona = v_persona)
        order by s.persona, s.herramienta, s.dia desc, s.enviado desc
      ) u
    ),
    'combinado', (select c.cifrado from x100_masters.combinados c where c.empresa = v_empresa and c.persona = v_persona)
  );
end;
$$;

-- ─── global (0012) sin las personas que se retiraron de «Comunidad» (D14) ───────────────────────────────────

create or replace function public.x100_masters_global(p_llave text, p_interna text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform x100_masters.llave_interna(p_llave, p_interna);
  return jsonb_build_object('filas', (
    -- D17 nivel 'anonimo': 100x no recibe ni la empresa ni su nombre, solo la copia (que el mod arma sin organización).
    select coalesce(jsonb_agg(jsonb_build_object(
      'empresa', case when e.ve_100x = 'anonimo' then null else u.empresa end,
      'nombre', case when e.ve_100x = 'anonimo' then null else e.nombre end,
      'herramienta', u.herramienta, 'dia', u.dia, 'copia_100x', u.copia_100x)
      order by u.dia desc, u.empresa), '[]'::jsonb)
    from (
      (select distinct on (s.empresa, s.persona, s.herramienta) s.empresa, s.herramienta, s.dia, s.copia_100x
       from x100_masters.sobres s
       where s.copia_100x is not null and s.esquema = 'x100-masters/6' and s.dia >= current_date - 60
         and not exists (select 1 from x100_masters.retiradas r where r.empresa = s.empresa and r.persona = s.persona)
       order by s.empresa, s.persona, s.herramienta, s.dia desc)
      union
      (select distinct on (s.empresa, s.persona, s.herramienta) s.empresa, s.herramienta, s.dia, s.copia_100x
       from x100_masters.sobres s
       where s.copia_100x is not null and s.esquema = 'x100-masters/6' and s.dia >= current_date - 60 and s.dia <= current_date - 30
         and not exists (select 1 from x100_masters.retiradas r where r.empresa = s.empresa and r.persona = s.persona)
       order by s.empresa, s.persona, s.herramienta, s.dia desc)
    ) u
    join x100_masters.empresas e on e.id = u.empresa
  ));
end;
$$;

-- ─── D14: la persona retira su propia alta de «Comunidad» ────────────────────────────────────────────────────

create or replace function public.x100_masters_retira_solo(p_llave text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.llave_valida(p_llave, 'envio') k;
  if not exists (select 1 from x100_masters.empresas e where e.id = v_empresa and e.comunidad) then raise exception 'no es de la comunidad'; end if;
  insert into x100_masters.retiradas (empresa, persona) values (v_empresa, v_persona) on conflict do nothing;
  update x100_masters.llaves set revocada = true where empresa = v_empresa and persona = v_persona and not revocada;
  return jsonb_build_object('retirada', true);
end;
$$;

-- ─── D21: un owner o admin de Claude fija la lista de visores (persona_k de cada correo, calculada en su equipo) ─────
-- Reemplaza la lista completa; una lista vacía la borra. Mismo modelo de confianza que equipo2: el rol lo declara el mod.

create or replace function public.x100_masters_visores(p_llave text, p_rol text, p_personas jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
  v_p jsonb;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.llave_valida(p_llave, 'envio') k;
  if exists (select 1 from x100_masters.empresas e where e.id = v_empresa and e.comunidad) then raise exception 'no es de una organización'; end if;
  if coalesce(p_rol, '') not in ('owner', 'primary_owner', 'admin') then raise exception 'solo owner o admin'; end if;
  if jsonb_typeof(p_personas) is distinct from 'array' or jsonb_array_length(p_personas) > 200 then raise exception 'lista no válida'; end if;
  for v_p in select value from jsonb_array_elements(p_personas) loop
    if jsonb_typeof(v_p) is distinct from 'string' or (v_p #>> '{}') !~ '^[0-9a-f]{64}$' then raise exception 'lista no válida'; end if;
  end loop;
  delete from x100_masters.visores v where v.empresa = v_empresa;
  insert into x100_masters.visores (empresa, persona)
  select distinct v_empresa, value #>> '{}' from jsonb_array_elements(p_personas);
  return jsonb_build_object('visores', (select count(*) from x100_masters.visores v where v.empresa = v_empresa));
end;
$$;

-- ─── D3–D6: grupo de cuentas y resumen sellado con la llave personal ─────────────────────────────────────────

create or replace function public.x100_masters_enlaza(p_llave text, p_grupo text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
  v_max integer := x100_masters.parametro('max_cuentas', 2);
  v_otras integer;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.llave_valida(p_llave, 'envio') k;
  if coalesce(p_grupo, '') !~ '^[0-9a-f]{32}$' then raise exception 'grupo no válido'; end if;
  select count(*) into v_otras from x100_masters.enlaces n
  where n.grupo = p_grupo and not (n.empresa = v_empresa and n.persona = v_persona);
  if v_otras >= v_max then raise exception 'grupo lleno'; end if;
  -- Una cuenta está en un solo grupo: si cambia de grupo, su resumen viejo se va.
  delete from x100_masters.resumenes r where r.empresa = v_empresa and r.persona = v_persona and r.grupo <> p_grupo;
  insert into x100_masters.enlaces (empresa, persona, grupo) values (v_empresa, v_persona, p_grupo)
  on conflict (empresa, persona) do update set grupo = excluded.grupo, creado = now();
  return jsonb_build_object('grupo', p_grupo, 'cuentas', v_otras + 1, 'max', v_max);
end;
$$;

create or replace function public.x100_masters_desenlaza(p_llave text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.llave_valida(p_llave, 'envio') k;
  delete from x100_masters.resumenes r where r.empresa = v_empresa and r.persona = v_persona;
  delete from x100_masters.enlaces n where n.empresa = v_empresa and n.persona = v_persona;
  return jsonb_build_object('desenlazada', true);
end;
$$;

create or replace function public.x100_masters_resumen(p_llave text, p_dia text, p_sobre text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
  v_grupo text;
  v_dia date;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.llave_valida(p_llave, 'envio') k;
  select n.grupo into v_grupo from x100_masters.enlaces n where n.empresa = v_empresa and n.persona = v_persona;
  if v_grupo is null then raise exception 'sin grupo'; end if;
  if coalesce(p_dia, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'día no válido'; end if;
  v_dia := p_dia::date;
  if v_dia < current_date - 1 or v_dia > current_date + 1 then raise exception 'día no válido'; end if;
  if coalesce(p_sobre, '') !~ '^s1\.' or octet_length(p_sobre) > 200000 then raise exception 'resumen no válido'; end if;
  insert into x100_masters.resumenes (empresa, persona, grupo, dia, sobre) values (v_empresa, v_persona, v_grupo, v_dia, p_sobre)
  on conflict (empresa, persona) do update set grupo = excluded.grupo, dia = excluded.dia, sobre = excluded.sobre, recibido = now();
  return jsonb_build_object('guardado', true);
end;
$$;

create or replace function public.x100_masters_grupo(p_llave text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
  v_grupo text;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.llave_valida(p_llave, 'lectura') k;
  select n.grupo into v_grupo from x100_masters.enlaces n where n.empresa = v_empresa and n.persona = v_persona;
  if v_grupo is null then return jsonb_build_object('grupo', null, 'max', x100_masters.parametro('max_cuentas', 2)); end if;
  return jsonb_build_object(
    'grupo', v_grupo,
    'max', x100_masters.parametro('max_cuentas', 2),
    'cuentas', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'empresa', n.empresa, 'persona', n.persona, 'yo', n.empresa = v_empresa and n.persona = v_persona,
        'dia', r.dia, 'sobre', r.sobre) order by n.creado), '[]'::jsonb)
      from x100_masters.enlaces n
      left join x100_masters.resumenes r on r.empresa = n.empresa and r.persona = n.persona and r.dia >= current_date - 60
      where n.grupo = v_grupo));
end;
$$;

-- ─── Permisos ─────────────────────────────────────────────────────────────────────────────────────────────────

revoke all on function x100_masters.parametro(text, integer) from public;
revoke all on function x100_masters.cupo_ok(uuid, text) from public;
revoke all on function public.x100_masters_registro3(text, text, text, text) from public;
revoke all on function public.x100_masters_alta_org(text, text, text) from public;
revoke all on function public.x100_masters_registro2(text, text, text, text, text, text) from public;
revoke all on function public.x100_masters_registro_solo(text, text) from public;
revoke all on function public.x100_masters_envia(text, jsonb) from public;
revoke all on function public.x100_masters_equipo2(text, text) from public;
revoke all on function public.x100_masters_global(text, text) from public;
revoke all on function public.x100_masters_retira_solo(text) from public;
revoke all on function public.x100_masters_enlaza(text, text) from public;
revoke all on function public.x100_masters_desenlaza(text) from public;
revoke all on function public.x100_masters_resumen(text, text, text) from public;
revoke all on function public.x100_masters_grupo(text) from public;
revoke all on function public.x100_masters_visores(text, text, jsonb) from public;
grant execute on function public.x100_masters_registro3(text, text, text, text) to anon, authenticated;
grant execute on function public.x100_masters_alta_org(text, text, text) to anon, authenticated;
grant execute on function public.x100_masters_registro2(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.x100_masters_registro_solo(text, text) to anon, authenticated;
grant execute on function public.x100_masters_envia(text, jsonb) to anon, authenticated;
grant execute on function public.x100_masters_equipo2(text, text) to anon, authenticated;
grant execute on function public.x100_masters_global(text, text) to anon, authenticated;
grant execute on function public.x100_masters_retira_solo(text) to anon, authenticated;
grant execute on function public.x100_masters_enlaza(text, text) to anon, authenticated;
grant execute on function public.x100_masters_desenlaza(text) to anon, authenticated;
grant execute on function public.x100_masters_resumen(text, text, text) to anon, authenticated;
grant execute on function public.x100_masters_grupo(text) to anon, authenticated;
grant execute on function public.x100_masters_visores(text, text, jsonb) to anon, authenticated;

commit;

-- ─── Ajustes de 100x, solo con el OK de Tomás (ids, nunca nombres, en este repo público) ─────────────────────────
-- Qué ve 100x de una empresa (D2, D16):
--   update x100_masters.empresas set ve_100x = 'organizacion' where id = '<empresa uuid>';
-- Bloquear el combinado en una empresa (D5):
--   update x100_masters.empresas set bloquea_combinado = true where id = '<empresa uuid>';
-- Tope de personas o de cuentas enlazadas (D5, D12):
--   update x100_masters.parametros set valor = '3'::jsonb where clave = 'max_cuentas';
-- Devolver a «Comunidad» a una persona retirada (D14): delete from x100_masters.retiradas where empresa = '<uuid>' and persona = '<persona_k>';

-- ─── Para deshacer (transacción aparte) ──────────────────────────────────────────────────────────────────────────
-- Vuelve a correr registro2, envia y global de 0012, equipo2 y registro_solo de 0013, y:
-- begin;
-- drop function if exists public.x100_masters_registro3(text, text, text, text);
-- drop function if exists public.x100_masters_alta_org(text, text, text);
-- drop function if exists public.x100_masters_retira_solo(text);
-- drop function if exists public.x100_masters_enlaza(text, text);
-- drop function if exists public.x100_masters_desenlaza(text);
-- drop function if exists public.x100_masters_resumen(text, text, text);
-- drop function if exists public.x100_masters_grupo(text);
-- drop function if exists public.x100_masters_visores(text, text, jsonb);
-- drop function if exists x100_masters.cupo_ok(uuid, text);
-- drop function if exists x100_masters.parametro(text, integer);
-- drop table if exists x100_masters.resumenes, x100_masters.enlaces, x100_masters.retiradas, x100_masters.visores, x100_masters.parametros;
-- alter table x100_masters.empresas drop column if exists huellas, drop column if exists ve_100x, drop column if exists bloquea_combinado;
-- commit;
