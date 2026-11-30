-- 0010 · x100-masters 0.7.0: cifrado de extremo a extremo, copia anónima para 100x y perfil combinado.
-- APLICADA en producción (0.7.0). Prueba: 0010_PRUEBA.sql (begin … rollback). La endurece 0012_x100_masters_seguridad.sql (0.8).
-- Contrato: docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md (secciones 4 y 5).
--
-- Qué hace:
--   · Tablas nuevas: sobres, instalaciones, aceptados, perfiles, combinados. Todas con RLS y sin permisos a anon/authenticated.
--   · empresas.interna (true solo para 100x) y llaves.envia_n / envia_ventana (límite de envíos por llave).
--   · Funciones nuevas: registro2, envia, equipo2, global, aportes, combina.
--   · NO toca ni borra nada de 0.6.x (x100_masters_registro, _ingest, _equipo, _origenes, envios, metricas, ...): los
--     clientes viejos siguen funcionando. El histórico en claro se borra aparte con 0011.
--
-- Decisiones donde el diseño no decía:
--   · La base nunca ve el rol cifrado: equipo2 recibe `p_rol` declarado por el mod (igual que en 0.5.0, no verificable)
--     o la tabla `admins` (0009). Es higiene, no barrera: todos los equipos de la empresa tienen la misma llave K.
--   · Límites por llave: envia 240 llamadas/hora (columnas nuevas); equipo2/global/aportes/combina comparten el
--     contador de lectura existente (usos/ventana, 120/hora) igual que x100_masters_equipo.
--   · `persona` sí sale en equipo2 (hash; el cliente lo necesita para armar el AAD). Nunca en `global`.

begin;

-- ─── Tablas ───────────────────────────────────────────────────────────────────────────────────────────────────

alter table x100_masters.empresas add column if not exists interna boolean not null default false;
update x100_masters.empresas set interna = true where 'the100xco.com' = any(dominios);

alter table x100_masters.llaves
  add column if not exists envia_n integer not null default 0,
  add column if not exists envia_ventana timestamptz not null default now();

create table if not exists x100_masters.sobres (
  empresa      uuid not null references x100_masters.empresas(id),
  persona      text not null check (persona ~ '^[0-9a-f]{64}$'),
  herramienta  text not null default 'claude-code' check (herramienta ~ '^[a-z0-9-]{2,32}$'),
  dia          date not null,
  esquema      text,
  version      text,
  llave_id     text,
  enviado      timestamptz not null default now(),
  recibido     timestamptz not null default now(),
  cifrado      text,
  cifrado_admin text,
  copia_100x   text,
  aporte_100x  text,
  primary key (empresa, persona, herramienta, dia)
);
create index if not exists sobres_empresa_dia on x100_masters.sobres (empresa, dia desc);
create index if not exists sobres_dia on x100_masters.sobres (dia desc);

create table if not exists x100_masters.instalaciones (
  empresa       uuid not null references x100_masters.empresas(id),
  persona       text not null check (persona ~ '^[0-9a-f]{64}$'),
  clave_publica text not null check (clave_publica ~ '^[A-Za-z0-9_-]{43}$'),
  vista         timestamptz not null default now(),
  primary key (empresa, persona)
);

create table if not exists x100_masters.aceptados (
  empresa uuid not null references x100_masters.empresas(id),
  persona text not null check (persona ~ '^[0-9a-f]{64}$'),
  creado  timestamptz not null default now(),
  primary key (empresa, persona)
);
create index if not exists aceptados_persona on x100_masters.aceptados (persona);

create table if not exists x100_masters.perfiles (
  perfil  uuid not null,
  persona text primary key check (persona ~ '^[0-9a-f]{64}$'),
  creado  timestamptz not null default now()
);
create index if not exists perfiles_perfil on x100_masters.perfiles (perfil);

create table if not exists x100_masters.combinados (
  empresa    uuid not null references x100_masters.empresas(id),
  persona    text not null check (persona ~ '^[0-9a-f]{64}$'),
  cifrado    text not null,
  calculado  timestamptz not null default now(),
  primary key (empresa, persona)
);

alter table x100_masters.sobres enable row level security;
alter table x100_masters.instalaciones enable row level security;
alter table x100_masters.aceptados enable row level security;
alter table x100_masters.perfiles enable row level security;
alter table x100_masters.combinados enable row level security;
revoke all on x100_masters.sobres, x100_masters.instalaciones, x100_masters.aceptados,
              x100_masters.perfiles, x100_masters.combinados from anon, authenticated;

-- ─── Ayudantes internos (no se exponen) ───────────────────────────────────────────────────────────────────────

-- Valida la llave de instalación (sha256 contra llaves, no revocada) y cuenta el uso.
-- p_uso 'envio': 240 llamadas por hora. p_uso 'lectura': 120 por hora (mismo contador que x100_masters_equipo).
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
  from x100_masters.llaves l where l.llave = v_llave and not l.revocada;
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

-- Igual que llave_valida(…, 'lectura') pero exige que la empresa de la llave sea interna (100x).
create or replace function x100_masters.llave_interna(p_llave text, out o_persona text, out o_empresa uuid)
language plpgsql security definer set search_path = '' as $$
begin
  select v.o_persona, v.o_empresa into o_persona, o_empresa from x100_masters.llave_valida(p_llave, 'lectura') v;
  if not exists (select 1 from x100_masters.empresas e where e.id = o_empresa and e.interna) then
    raise exception 'no autorizado';
  end if;
end;
$$;
revoke all on function x100_masters.llave_interna(text) from public;

-- Un campo cifrado: nulo, o ≤ 200 kB con prefijo s1. / p1.
create or replace function x100_masters.campo_cifrado_ok(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p is null or (octet_length(p) <= 200000 and p ~ '^(s1|p1)\.[A-Za-z0-9_.-]+$')
$$;
revoke all on function x100_masters.campo_cifrado_ok(text) from public;

-- ─── registro2 ────────────────────────────────────────────────────────────────────────────────────────────────

create or replace function public.x100_masters_registro2(p_persona text, p_dominio text, p_organizacion text, p_clave_publica text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_empresa uuid;
  v_nombre text;
  v_interna boolean;
  v_origen text;
  v_token text;
begin
  if coalesce(p_persona, '') !~ '^[0-9a-f]{64}$' then raise exception 'persona no válida'; end if;
  if coalesce(p_clave_publica, '') !~ '^[A-Za-z0-9_-]{43}$' then raise exception 'clave pública no válida'; end if;
  -- 1) por dominio (y organización si el dominio está en dos empresas); 2) por individuos aceptados.
  v_empresa := x100_masters.empresa_por_dominio(p_dominio, p_organizacion);
  if v_empresa is null then
    select a.empresa into v_empresa
    from x100_masters.aceptados a join x100_masters.empresas e on e.id = a.empresa
    where a.persona = p_persona
    order by coalesce(e.organizacion = nullif(trim(p_organizacion), ''), false) desc, a.creado asc
    limit 1;
  end if;
  if v_empresa is null then return jsonb_build_object('empresa', null); end if;
  select e.nombre, e.interna into v_nombre, v_interna from x100_masters.empresas e where e.id = v_empresa;
  v_origen := x100_masters.origen_de(v_empresa, p_organizacion);
  if (select count(*) from x100_masters.llaves l where l.empresa = v_empresa and l.creada > now() - interval '1 hour') >= 60 then
    raise exception 'demasiados registros';
  end if;
  if v_origen is distinct from 'team'
     and (select count(*) from x100_masters.llaves l where l.empresa = v_empresa and l.origen is distinct from 'team' and l.creada > now() - interval '1 hour') >= 20 then
    raise exception 'demasiados registros';
  end if;
  -- Hasta cinco equipos por persona: el sexto retira el más viejo.
  update x100_masters.llaves set revocada = true
  where llave in (select l.llave from x100_masters.llaves l where l.persona = p_persona and not l.revocada order by l.creada desc offset 4);
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into x100_masters.llaves (llave, persona, empresa, origen)
  values (encode(extensions.digest(v_token, 'sha256'), 'hex'), p_persona, v_empresa, v_origen);
  insert into x100_masters.instalaciones (empresa, persona, clave_publica) values (v_empresa, p_persona, p_clave_publica)
  on conflict (empresa, persona) do update set clave_publica = excluded.clave_publica, vista = now();
  return jsonb_build_object(
    'empresa', v_nombre,
    'empresa_id', v_empresa,
    'ranking', 'Ranking ' || v_nombre,
    'llave', v_token,
    'perfil', exists (select 1 from x100_masters.perfiles f where f.persona = p_persona),
    'interna', v_interna
  );
end;
$$;

-- ─── envia ────────────────────────────────────────────────────────────────────────────────────────────────────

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
  if jsonb_array_length(p_sobres) > 60 then raise exception 'demasiados sobres'; end if;
  v_perfil := exists (select 1 from x100_masters.perfiles f where f.persona = v_persona);

  for v_s in select value from jsonb_array_elements(p_sobres) loop
    if jsonb_typeof(v_s) is distinct from 'object' then raise exception 'sobre no válido'; end if;
    -- La persona y la empresa salen de la llave; lo que diga el sobre se ignora.
    if coalesce(v_s->>'dia', '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'sobre no válido: día'; end if;
    v_dia := (v_s->>'dia')::date;
    if v_dia < current_date - 60 or v_dia > current_date + 1 then raise exception 'sobre no válido: día fuera de rango'; end if;
    v_herr := coalesce(v_s->>'herramienta', 'claude-code');
    if v_herr !~ '^[a-z0-9-]{2,32}$' then raise exception 'sobre no válido: herramienta'; end if;
    v_llave_id := nullif(v_s->>'llave_id', '');
    if v_llave_id is not null and v_llave_id !~ '^[A-Za-z0-9]{1,16}$' then raise exception 'sobre no válido: llave_id'; end if;
    if v_s->>'cifrado' is null then raise exception 'sobre no válido: falta cifrado'; end if;
    if not (x100_masters.campo_cifrado_ok(v_s->>'cifrado')
        and x100_masters.campo_cifrado_ok(v_s->>'cifrado_admin')
        and x100_masters.campo_cifrado_ok(v_s->>'copia_100x')
        and x100_masters.campo_cifrado_ok(v_s->>'aporte_100x')) then
      raise exception 'sobre no válido: campo no cifrado o demasiado grande';
    end if;
    v_enviado := coalesce(nullif(v_s->>'enviado', '')::timestamptz, now());
    if v_enviado > now() + interval '1 day' then v_enviado := now(); end if;

    insert into x100_masters.sobres (empresa, persona, herramienta, dia, esquema, version, llave_id, enviado, recibido,
                                     cifrado, cifrado_admin, copia_100x, aporte_100x)
    values (v_empresa, v_persona, v_herr, v_dia, left(v_s->>'esquema', 32), left(v_s->>'version', 32), v_llave_id, v_enviado, now(),
            v_s->>'cifrado', v_s->>'cifrado_admin', v_s->>'copia_100x',
            case when v_perfil then v_s->>'aporte_100x' end)
    on conflict (empresa, persona, herramienta, dia) do update set
      esquema = excluded.esquema, version = excluded.version, llave_id = excluded.llave_id,
      enviado = excluded.enviado, recibido = now(),
      cifrado = excluded.cifrado, cifrado_admin = excluded.cifrado_admin,
      copia_100x = excluded.copia_100x, aporte_100x = excluded.aporte_100x;
    v_n := v_n + 1;
  end loop;

  return jsonb_build_object('guardados', v_n);
end;
$$;

-- ─── equipo2 ──────────────────────────────────────────────────────────────────────────────────────────────────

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
  v_admin := coalesce(p_rol in ('owner', 'primary_owner', 'admin'), false)
    or exists (select 1 from x100_masters.admins a where a.empresa = v_empresa and a.persona = v_persona);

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
        where s.empresa = v_empresa
        order by s.persona, s.herramienta, s.dia desc, s.enviado desc
      ) u
    ),
    'combinado', (select c.cifrado from x100_masters.combinados c where c.empresa = v_empresa and c.persona = v_persona)
  );
end;
$$;

-- ─── global (solo 100x) ───────────────────────────────────────────────────────────────────────────────────────

create or replace function public.x100_masters_global(p_llave text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform x100_masters.llave_interna(p_llave);
  return jsonb_build_object('filas', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'empresa', s.empresa, 'herramienta', s.herramienta, 'dia', s.dia, 'copia_100x', s.copia_100x)
      order by s.dia desc, s.empresa), '[]'::jsonb)
    from x100_masters.sobres s
    where s.copia_100x is not null and s.dia >= current_date - 60
  ));
end;
$$;

-- ─── aportes (solo 100x) ──────────────────────────────────────────────────────────────────────────────────────

create or replace function public.x100_masters_aportes(p_llave text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform x100_masters.llave_interna(p_llave);
  return jsonb_build_object('perfiles', (
    select coalesce(jsonb_agg(jsonb_build_object('perfil', p.perfil, 'cuentas', p.cuentas) order by p.perfil), '[]'::jsonb)
    from (
      select f.perfil,
        jsonb_agg(jsonb_build_object(
          'empresa', i.empresa, 'persona', i.persona, 'clave_publica', i.clave_publica,
          'aportes', (
            select coalesce(jsonb_agg(jsonb_build_object('dia', s.dia, 'herramienta', s.herramienta, 'aporte_100x', s.aporte_100x)
                                      order by s.dia, s.herramienta), '[]'::jsonb)
            from x100_masters.sobres s
            where s.empresa = i.empresa and s.persona = i.persona
              and s.aporte_100x is not null and s.dia >= current_date - 45))
          order by i.empresa, i.persona) cuentas
      from x100_masters.perfiles f
      join x100_masters.instalaciones i on i.persona = f.persona
      where f.perfil in (select f2.perfil from x100_masters.perfiles f2 group by f2.perfil having count(*) >= 2)
      group by f.perfil
    ) p
  ));
end;
$$;

-- ─── combina (solo 100x) ──────────────────────────────────────────────────────────────────────────────────────

create or replace function public.x100_masters_combina(p_llave text, p_filas jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_f jsonb;
  v_empresa uuid;
  v_persona text;
  v_cifrado text;
  v_n integer := 0;
begin
  perform x100_masters.llave_interna(p_llave);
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
    if v_cifrado is null or octet_length(v_cifrado) > 200000 or v_cifrado !~ '^p1\.[A-Za-z0-9_.-]+$' then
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

revoke all on function public.x100_masters_registro2(text, text, text, text) from public;
revoke all on function public.x100_masters_envia(text, jsonb) from public;
revoke all on function public.x100_masters_equipo2(text, text) from public;
revoke all on function public.x100_masters_global(text) from public;
revoke all on function public.x100_masters_aportes(text) from public;
revoke all on function public.x100_masters_combina(text, jsonb) from public;
grant execute on function public.x100_masters_registro2(text, text, text, text) to anon, authenticated;
grant execute on function public.x100_masters_envia(text, jsonb) to anon, authenticated;
grant execute on function public.x100_masters_equipo2(text, text) to anon, authenticated;
grant execute on function public.x100_masters_global(text) to anon, authenticated;
grant execute on function public.x100_masters_aportes(text) to anon, authenticated;
grant execute on function public.x100_masters_combina(text, jsonb) to anon, authenticated;

commit;

-- ─── Para deshacer (en una transacción aparte; borra los datos cifrados ya recibidos) ────────────────────────────
-- begin;
-- drop function if exists public.x100_masters_combina(text, jsonb);
-- drop function if exists public.x100_masters_aportes(text);
-- drop function if exists public.x100_masters_global(text);
-- drop function if exists public.x100_masters_equipo2(text, text);
-- drop function if exists public.x100_masters_envia(text, jsonb);
-- drop function if exists public.x100_masters_registro2(text, text, text, text);
-- drop function if exists x100_masters.campo_cifrado_ok(text);
-- drop function if exists x100_masters.llave_interna(text);
-- drop function if exists x100_masters.llave_valida(text, text);
-- drop table if exists x100_masters.combinados, x100_masters.perfiles, x100_masters.aceptados,
--                      x100_masters.instalaciones, x100_masters.sobres;
-- alter table x100_masters.llaves drop column if exists envia_n, drop column if exists envia_ventana;
-- alter table x100_masters.empresas drop column if exists interna;
-- commit;
