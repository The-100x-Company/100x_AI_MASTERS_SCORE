-- 0012 · x100-masters 0.8: seguridad (revisión de 2026-11-30). Aditiva sobre 0010 (aplicada en producción).
-- NO APLICADA: la aplica Tomás. Probar antes con 0012_PRUEBA.sql (begin … rollback).
-- Contrato: docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, sección 9 «0.8: seguridad».
--
-- Qué hace:
--   S1 · Prueba de llave en el alta. empresas.verificadores (hex de HKDF(K, "x100-score/reg"), uno por llave vigente).
--        registro2 exige p_prueba = HMAC-SHA256(verificador, persona_k || '|' || clave_publica). Se borra la firma de 4
--        argumentos (alta sin prueba).
--   S2 · Acceso interno. empresas.interna_hash = sha256 del secreto hex(HKDF(privada 100x, "x100-score/interna")).
--        global, aportes y combina exigen además p_interna. Se borran las firmas viejas.
--   S3 · Combinado autenticado: combina solo acepta sobres `c1.`; global devuelve el nombre de la empresa (empresas.nombre).
--   S5 · Persona con llave: llaves/instalaciones/sobres/combinados guardan persona_k (HMAC de K sobre el sha256 del correo).
--        p_abierta (el sha256 en claro) solo se usa dentro de registro2 para buscar en aceptados, admins y perfiles; no se
--        guarda. llaves.admin y llaves.perfil / instalaciones.perfil se fijan en el alta. enviado y recibido se guardan al día.
--        equipo2, global y aportes solo devuelven filas 'x100-masters/6' de los últimos 60 días (las de persona en claro dejan
--        de verse sin borrar nada). global entrega por (empresa, persona, herramienta) solo la fila más reciente y la más reciente
--        de hace 30 días o más.
--   S6 · envia: herramienta solo 'claude-code', p_sobres ≤ 2 MB, cada campo cifrado ≤ 120 kB.
--   Menores: llave_valida bloquea la fila (for update).
--
-- Decisiones donde el diseño no decía (las reporta el agente):
--   · llaves.verificada (nuevo): solo un token salido de registro2 con prueba sirve en envia/equipo2/global/aportes/combina.
--     Cierra también la puerta del registro de 0.6.x (x100_masters_registro, 3 argumentos, sin prueba), que sigue vivo para los
--     clientes 0.6.x pero cuyos tokens ya no abren las funciones de 0.7+. Los tokens de 0.7.x (registro2 sin prueba) responden
--     «llave no válida» y el mod 0.8 se registra de nuevo solo.
--   · registro2 rechaza p_persona = p_abierta (un cliente viejo que mandara el sha256 en claro como persona_k).
--   · Un admin agregado después a x100_masters.admins (0009) cuenta desde el siguiente alta de esa persona (llaves.admin se fija
--     en el alta). Lo mismo con perfiles.
--   · combina: cada cifrado ≤ 120 kB, igual que los campos de envia.

begin;

-- ─── Columnas ─────────────────────────────────────────────────────────────────────────────────────────────────

alter table x100_masters.empresas
  add column if not exists verificadores text[] not null default '{}',
  add column if not exists interna_hash text;
alter table x100_masters.empresas drop constraint if exists empresas_verificadores_hex;
alter table x100_masters.empresas add constraint empresas_verificadores_hex
  check (array_to_string(verificadores, ',') ~ '^([0-9a-f]{64}(,[0-9a-f]{64})*)?$');
alter table x100_masters.empresas drop constraint if exists empresas_interna_hash_hex;
alter table x100_masters.empresas add constraint empresas_interna_hash_hex
  check (interna_hash is null or interna_hash ~ '^[0-9a-f]{64}$');

alter table x100_masters.llaves
  add column if not exists admin boolean not null default false,
  add column if not exists perfil uuid,
  add column if not exists verificada boolean not null default false;

alter table x100_masters.instalaciones add column if not exists perfil uuid;
create index if not exists instalaciones_perfil on x100_masters.instalaciones (perfil) where perfil is not null;
create index if not exists sobres_esquema_dia on x100_masters.sobres (esquema, dia desc);
create index if not exists llaves_persona_empresa on x100_masters.llaves (persona, empresa, creada desc);

-- ─── Ayudantes internos ───────────────────────────────────────────────────────────────────────────────────────

-- 0010 + for update (dos llamadas a la vez con la misma llave no se saltan el límite) + solo tokens verificados (S1).
create or replace function x100_masters.llave_valida(p_llave text, p_uso text, out o_persona text, out o_empresa uuid)
language plpgsql security definer set search_path = '' as $$
declare
  v_llave text := encode(extensions.digest(coalesce(p_llave, ''), 'sha256'), 'hex');
  v_usos integer;
  v_ventana timestamptz;
  v_envia integer;
  v_envia_v timestamptz;
begin
  select l.persona, l.empresa, l.usos, l.ventana, l.envia_n, l.envia_ventana
  into o_persona, o_empresa, v_usos, v_ventana, v_envia, v_envia_v
  from x100_masters.llaves l where l.llave = v_llave and not l.revocada and l.verificada
  for update;
  if o_persona is null then raise exception 'llave no válida'; end if;
  if p_uso = 'envio' then
    if v_envia_v > now() - interval '1 hour' and v_envia >= 240 then raise exception 'demasiados envíos'; end if;
    update x100_masters.llaves set
      envia_n = case when envia_ventana > now() - interval '1 hour' then envia_n + 1 else 1 end,
      envia_ventana = case when envia_ventana > now() - interval '1 hour' then envia_ventana else now() end,
      usada = now()
    where llave = v_llave;
  else
    if v_ventana > now() - interval '1 hour' and v_usos >= 120 then raise exception 'demasiadas consultas'; end if;
    update x100_masters.llaves set
      usos = case when ventana > now() - interval '1 hour' then usos + 1 else 1 end,
      ventana = case when ventana > now() - interval '1 hour' then ventana else now() end,
      usada = now()
    where llave = v_llave;
  end if;
end;
$$;
revoke all on function x100_masters.llave_valida(text, text) from public;

-- S2: interna y, además, el secreto derivado de la llave privada de 100x (el servidor guarda solo su sha256).
drop function if exists x100_masters.llave_interna(text);
create or replace function x100_masters.llave_interna(p_llave text, p_interna text, out o_persona text, out o_empresa uuid)
language plpgsql security definer set search_path = '' as $$
begin
  select v.o_persona, v.o_empresa into o_persona, o_empresa from x100_masters.llave_valida(p_llave, 'lectura') v;
  if not exists (
    select 1 from x100_masters.empresas e
    where e.id = o_empresa and e.interna and e.interna_hash is not null
      and e.interna_hash = encode(extensions.digest(coalesce(p_interna, ''), 'sha256'), 'hex')
  ) then
    raise exception 'no autorizado';
  end if;
end;
$$;
revoke all on function x100_masters.llave_interna(text, text) from public;

-- S6: un campo cifrado es nulo, o ≤ 120 kB con prefijo s1. / p1.
create or replace function x100_masters.campo_cifrado_ok(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p is null or (octet_length(p) <= 120000 and p ~ '^(s1|p1)\.[A-Za-z0-9_.-]+$')
$$;
revoke all on function x100_masters.campo_cifrado_ok(text) from public;

-- ─── registro2 (S1 + S5) ──────────────────────────────────────────────────────────────────────────────────────

drop function if exists public.x100_masters_registro2(text, text, text, text);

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
  -- 1) por dominio (y organización si el dominio está en dos empresas); 2) por individuos aceptados (sha256 en claro).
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
  -- S1: quien no tiene la llave de la empresa no recibe token.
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
  -- S5: admin y perfil se resuelven aquí con el sha256 en claro y quedan fijos en el alta; el sha256 no se guarda.
  v_admin := exists (select 1 from x100_masters.admins a where a.empresa = v_empresa and a.persona = p_abierta);
  select f.perfil into v_perfil from x100_masters.perfiles f where f.persona = p_abierta;
  -- Hasta cinco equipos por persona y empresa: el sexto retira el más viejo.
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
    'empresa', v_nombre,
    'empresa_id', v_empresa,
    'ranking', 'Ranking ' || v_nombre,
    'llave', v_token,
    'perfil', v_perfil is not null,
    'interna', v_interna
  );
end;
$$;

-- ─── envia (S5 + S6) ──────────────────────────────────────────────────────────────────────────────────────────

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
  -- S5: el perfil quedó fijo en el alta (llaves.perfil); la base ya no busca a la persona en `perfiles`.
  select l.perfil is not null into v_perfil
  from x100_masters.llaves l where l.llave = encode(extensions.digest(p_llave, 'sha256'), 'hex');

  for v_s in select value from jsonb_array_elements(p_sobres) loop
    if jsonb_typeof(v_s) is distinct from 'object' then raise exception 'sobre no válido'; end if;
    -- La persona y la empresa salen de la llave; lo que diga el sobre se ignora.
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
    -- S5: solo el día. La hora real viaja dentro de `cifrado`.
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
            v_s->>'cifrado', v_s->>'cifrado_admin', v_s->>'copia_100x',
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

-- ─── equipo2 (S5) ─────────────────────────────────────────────────────────────────────────────────────────────

create or replace function public.x100_masters_equipo2(p_llave text, p_rol text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
  v_nombre text;
  v_admin boolean;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.llave_valida(p_llave, 'lectura') k;
  select e.nombre into v_nombre from x100_masters.empresas e where e.id = v_empresa;
  -- Rol declarado por el mod (como hoy) o admin fijado en el alta (llaves.admin, desde la tabla admins).
  v_admin := coalesce(p_rol in ('owner', 'primary_owner', 'admin'), false)
    or coalesce((select l.admin from x100_masters.llaves l where l.llave = encode(extensions.digest(p_llave, 'sha256'), 'hex')), false);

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
        order by s.persona, s.herramienta, s.dia desc, s.enviado desc
      ) u
    ),
    'combinado', (select c.cifrado from x100_masters.combinados c where c.empresa = v_empresa and c.persona = v_persona)
  );
end;
$$;

-- ─── global (S2 + S3 + S5, solo 100x) ─────────────────────────────────────────────────────────────────────────

drop function if exists public.x100_masters_global(text);

create or replace function public.x100_masters_global(p_llave text, p_interna text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform x100_masters.llave_interna(p_llave, p_interna);
  -- Por (empresa, persona, herramienta): la fila más reciente y la más reciente de hace 30 días o más (para el «cambio»).
  -- Nunca devuelve persona. `nombre` es el de la empresa registrada (el cliente no confía en el que viene en la copia).
  return jsonb_build_object('filas', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'empresa', u.empresa, 'nombre', e.nombre, 'herramienta', u.herramienta, 'dia', u.dia, 'copia_100x', u.copia_100x)
      order by u.dia desc, u.empresa), '[]'::jsonb)
    from (
      (select distinct on (s.empresa, s.persona, s.herramienta) s.empresa, s.herramienta, s.dia, s.copia_100x
       from x100_masters.sobres s
       where s.copia_100x is not null and s.esquema = 'x100-masters/6' and s.dia >= current_date - 60
       order by s.empresa, s.persona, s.herramienta, s.dia desc)
      union
      (select distinct on (s.empresa, s.persona, s.herramienta) s.empresa, s.herramienta, s.dia, s.copia_100x
       from x100_masters.sobres s
       where s.copia_100x is not null and s.esquema = 'x100-masters/6' and s.dia >= current_date - 60 and s.dia <= current_date - 30
       order by s.empresa, s.persona, s.herramienta, s.dia desc)
    ) u
    join x100_masters.empresas e on e.id = u.empresa
  ));
end;
$$;

-- ─── aportes (S2 + S5, solo 100x) ─────────────────────────────────────────────────────────────────────────────

drop function if exists public.x100_masters_aportes(text);

create or replace function public.x100_masters_aportes(p_llave text, p_interna text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform x100_masters.llave_interna(p_llave, p_interna);
  -- S5: las instalaciones se agrupan por el perfil fijado en el alta; ya no hay join por persona con `perfiles`.
  return jsonb_build_object('perfiles', (
    select coalesce(jsonb_agg(jsonb_build_object('perfil', p.perfil, 'cuentas', p.cuentas) order by p.perfil), '[]'::jsonb)
    from (
      select i.perfil,
        jsonb_agg(jsonb_build_object(
          'empresa', i.empresa, 'persona', i.persona, 'clave_publica', i.clave_publica,
          'aportes', (
            select coalesce(jsonb_agg(jsonb_build_object('dia', s.dia, 'herramienta', s.herramienta, 'aporte_100x', s.aporte_100x)
                                      order by s.dia, s.herramienta), '[]'::jsonb)
            from x100_masters.sobres s
            where s.empresa = i.empresa and s.persona = i.persona and s.esquema = 'x100-masters/6'
              and s.aporte_100x is not null and s.dia >= current_date - 45))
          order by i.empresa, i.persona) cuentas
      from x100_masters.instalaciones i
      where i.perfil is not null
        and i.perfil in (select i2.perfil from x100_masters.instalaciones i2 where i2.perfil is not null group by i2.perfil having count(*) >= 2)
      group by i.perfil
    ) p
  ));
end;
$$;

-- ─── combina (S2 + S3, solo 100x) ─────────────────────────────────────────────────────────────────────────────

drop function if exists public.x100_masters_combina(text, jsonb);

create or replace function public.x100_masters_combina(p_llave text, p_interna text, p_filas jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_f jsonb;
  v_empresa uuid;
  v_persona text;
  v_cifrado text;
  v_n integer := 0;
begin
  perform x100_masters.llave_interna(p_llave, p_interna);
  if jsonb_typeof(p_filas) is distinct from 'array' then raise exception 'filas no válidas'; end if;
  if jsonb_array_length(p_filas) > 500 then raise exception 'demasiadas filas'; end if;
  for v_f in select value from jsonb_array_elements(p_filas) loop
    if jsonb_typeof(v_f) is distinct from 'object' then raise exception 'fila no válida'; end if;
    if coalesce(v_f->>'empresa', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'fila no válida: empresa';
    end if;
    v_empresa := (v_f->>'empresa')::uuid;
    v_persona := v_f->>'persona';
    v_cifrado := v_f->>'cifrado';
    if coalesce(v_persona, '') !~ '^[0-9a-f]{64}$' then raise exception 'fila no válida: persona'; end if;
    -- S3: solo la caja autenticada (c1), que la instalación sabe que viene de 100x.
    if v_cifrado is null or octet_length(v_cifrado) > 120000 or v_cifrado !~ '^c1\.[A-Za-z0-9_.-]+$' then
      raise exception 'fila no válida: cifrado';
    end if;
    if not exists (select 1 from x100_masters.instalaciones i where i.empresa = v_empresa and i.persona = v_persona) then
      raise exception 'fila no válida: instalación desconocida';
    end if;
    insert into x100_masters.combinados (empresa, persona, cifrado, calculado) values (v_empresa, v_persona, v_cifrado, now())
    on conflict (empresa, persona) do update set cifrado = excluded.cifrado, calculado = now();
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('guardados', v_n);
end;
$$;

-- ─── Permisos ─────────────────────────────────────────────────────────────────────────────────────────────────

revoke all on function public.x100_masters_registro2(text, text, text, text, text, text) from public;
revoke all on function public.x100_masters_envia(text, jsonb) from public;
revoke all on function public.x100_masters_equipo2(text, text) from public;
revoke all on function public.x100_masters_global(text, text) from public;
revoke all on function public.x100_masters_aportes(text, text) from public;
revoke all on function public.x100_masters_combina(text, text, jsonb) from public;
grant execute on function public.x100_masters_registro2(text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.x100_masters_envia(text, jsonb) to anon, authenticated;
grant execute on function public.x100_masters_equipo2(text, text) to anon, authenticated;
grant execute on function public.x100_masters_global(text, text) to anon, authenticated;
grant execute on function public.x100_masters_aportes(text, text) to anon, authenticated;
grant execute on function public.x100_masters_combina(text, text, jsonb) to anon, authenticated;

commit;

-- ─── Carga de verificadores y del hash interno (Tomás, después de aplicar; sin exponer llaves) ────────────────────
-- Los valores salen de scripts/x100_verificadores.mjs (ver docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, sección 9).
-- update x100_masters.empresas set verificadores = array['<verificador hex k1>'] where id = '<empresa uuid>';
-- -- Durante una rotación, los dos: array['<hex k2>', '<hex k1>']; al terminar, solo el nuevo.
-- update x100_masters.empresas set interna_hash = '<interna_hash hex>' where interna;

-- ─── Limpieza (la corre Tomás aparte, con confirmación, cuando los equipos ya enviaron con 0.8) ─────────────────
-- Borra lo que lleva la persona en claro (esquemas anteriores a 'x100-masters/6' y altas sin prueba). OJO: borrar llaves no
-- verificadas también corta a los clientes 0.6.x que aún usen x100_masters_registro/ingest.
-- begin;
-- delete from x100_masters.sobres where esquema is distinct from 'x100-masters/6';
-- delete from x100_masters.combinados c
--   where not exists (select 1 from x100_masters.llaves l where l.persona = c.persona and l.empresa = c.empresa and l.verificada);
-- delete from x100_masters.instalaciones i
--   where not exists (select 1 from x100_masters.llaves l where l.persona = i.persona and l.empresa = i.empresa and l.verificada);
-- delete from x100_masters.llaves where not verificada;
-- commit;

-- ─── Para deshacer (en una transacción aparte; vuelve a las funciones de 0010) ───────────────────────────────────
-- Las funciones de 0010 se recrean corriendo de nuevo su bloque correspondiente (registro2, global, aportes, combina,
-- llave_interna(text), llave_valida, campo_cifrado_ok de 0010_x100_masters_cifrado.sql) después de:
-- begin;
-- drop function if exists public.x100_masters_combina(text, text, jsonb);
-- drop function if exists public.x100_masters_aportes(text, text);
-- drop function if exists public.x100_masters_global(text, text);
-- drop function if exists public.x100_masters_registro2(text, text, text, text, text, text);
-- drop function if exists x100_masters.llave_interna(text, text);
-- drop index if exists x100_masters.instalaciones_perfil;
-- drop index if exists x100_masters.sobres_esquema_dia;
-- drop index if exists x100_masters.llaves_persona_empresa;
-- alter table x100_masters.instalaciones drop column if exists perfil;
-- alter table x100_masters.llaves drop column if exists verificada, drop column if exists perfil, drop column if exists admin;
-- alter table x100_masters.empresas drop constraint if exists empresas_interna_hash_hex,
--   drop constraint if exists empresas_verificadores_hex, drop column if exists interna_hash, drop column if exists verificadores;
-- commit;
-- (y luego, en otra transacción, los bloques de 0010 citados arriba, que dejan envia/equipo2 como en 0.7.)
