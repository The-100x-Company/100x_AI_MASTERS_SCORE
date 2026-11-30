-- 0012_PRUEBA · Guion de prueba de 0012_x100_masters_seguridad.sql.
-- Requiere 0001–0012 aplicadas, pgcrypto en el schema `extensions` y los roles `anon` y `authenticated`.
-- Todo corre dentro de una transacción que termina en ROLLBACK: no deja nada (crea empresas «PRUEBA …» y las deshace).
-- Uso:  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f deploy/sql/0012_PRUEBA.sql
-- Si todo pasa, la última salida es «0012_PRUEBA: todo bien» y el ROLLBACK.

begin;

create temp table ctx (k text primary key, v text) on commit drop;

create function pg_temp.espera(p_sql text, p_patron text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    assert sqlerrm like p_patron, format('mensaje inesperado: «%s» (esperaba %s) en: %s', sqlerrm, p_patron, left(p_sql, 160));
    return;
  end;
  raise exception 'debía fallar y no falló (%): %', p_patron, left(p_sql, 160);
end;
$$;

create function pg_temp.c(p_k text) returns text language sql stable as $$ select v from ctx where k = p_k $$;

-- El sha256 en claro (lo que el mod manda como p_abierta) y un persona_k de prueba (en el mod es HMAC de K; aquí basta con que
-- sea otro hex de 64 estable por correo).
create function pg_temp.hash(p_correo text) returns text language sql as $$
  select encode(extensions.digest('x100-masters:' || lower(trim(p_correo)), 'sha256'), 'hex')
$$;
create function pg_temp.pk(p_correo text) returns text language sql as $$
  select encode(extensions.digest('persona-k:' || lower(trim(p_correo)), 'sha256'), 'hex')
$$;
create function pg_temp.prueba(p_pk text, p_clave text, p_ver text) returns text language sql as $$
  select encode(extensions.hmac(convert_to(p_pk || '|' || p_clave, 'UTF8'), decode(p_ver, 'hex'), 'sha256'), 'hex')
$$;
-- Un alta con la prueba calculada contra el verificador `p_ver`.
create function pg_temp.reg(p_correo text, p_dominio text, p_org text, p_clave text, p_ver text) returns jsonb language sql as $$
  select public.x100_masters_registro2(pg_temp.pk(p_correo), p_dominio, p_org, p_clave, pg_temp.prueba(pg_temp.pk(p_correo), p_clave, p_ver), pg_temp.hash(p_correo))
$$;

create function pg_temp.sobre(p_marca text, p_extra jsonb default '{}'::jsonb) returns jsonb language sql as $$
  select jsonb_build_object(
    'dia', current_date::text, 'herramienta', 'claude-code', 'esquema', 'x100-masters/6', 'version', '0.8.0',
    'llave_id', 'k1', 'enviado', now(),
    'cifrado', 's1.k1.' || p_marca || '.cifrado',
    'cifrado_admin', 's1.k1.' || p_marca || '.admin',
    'copia_100x', 'p1.' || p_marca || '.copia',
    'aporte_100x', 'p1.' || p_marca || '.aporte'
  ) || p_extra
$$;

-- Verificadores de prueba (en producción: hex de HKDF(K, "x100-score/reg")).
insert into ctx values
  ('va', repeat('a1', 32)), ('va_vieja', repeat('a0', 32)), ('vb', repeat('b1', 32)), ('vi', repeat('c1', 32)), ('vx', repeat('ff', 32)),
  ('sec_i', repeat('5e', 32));

-- ─── Preparación ───────────────────────────────────────────────────────────────────────────────────────────────
do $$
declare
  v_a uuid; v_b uuid; v_i uuid; v_c uuid;
begin
  insert into x100_masters.empresas (nombre, organizacion, dominios, verificadores)
    values ('PRUEBA A', 'prueba-org-a', array['prueba-a.test'], array[pg_temp.c('va'), pg_temp.c('va_vieja')]) returning id into v_a;
  insert into x100_masters.empresas (nombre, organizacion, dominios, verificadores)
    values ('PRUEBA B', 'prueba-org-b', array['prueba-b.test'], array[pg_temp.c('vb')]) returning id into v_b;
  insert into x100_masters.empresas (nombre, organizacion, dominios, interna, verificadores, interna_hash)
    values ('PRUEBA 100X', 'prueba-org-i', array['prueba-i.test'], true, array[pg_temp.c('vi')],
            encode(extensions.digest(pg_temp.c('sec_i'), 'sha256'), 'hex')) returning id into v_i;
  insert into x100_masters.empresas (nombre, organizacion, dominios) values ('PRUEBA C', 'prueba-org-c', array['prueba-c.test']) returning id into v_c;
  insert into ctx values ('A', v_a::text), ('B', v_b::text), ('I', v_i::text), ('C', v_c::text);
  -- Perfil con dos personas (a1 en A y b1 en B) y otro de una sola (i1). a2 es admin fijo de A. g1 (fuera de dominio) aceptado en A.
  insert into x100_masters.perfiles (perfil, persona) values
    ('11111111-1111-1111-1111-111111111111', pg_temp.hash('uno@prueba-a.test')),
    ('11111111-1111-1111-1111-111111111111', pg_temp.hash('uno@prueba-b.test')),
    ('22222222-2222-2222-2222-222222222222', pg_temp.hash('uno@prueba-i.test'));
  insert into x100_masters.admins (empresa, persona, nota) values (v_a, pg_temp.hash('dos@prueba-a.test'), 'prueba');
  insert into x100_masters.aceptados (empresa, persona) values (v_a, pg_temp.hash('acepto@gmail.test'));
end $$;

-- Las firmas viejas ya no existen (no queda puerta sin prueba ni acceso interno sin secreto).
do $$
begin
  assert to_regprocedure('public.x100_masters_registro2(text,text,text,text)') is null, 'registro2 de 4 argumentos borrada';
  assert to_regprocedure('public.x100_masters_global(text)') is null, 'global(text) borrada';
  assert to_regprocedure('public.x100_masters_aportes(text)') is null, 'aportes(text) borrada';
  assert to_regprocedure('public.x100_masters_combina(text,jsonb)') is null, 'combina(text, jsonb) borrada';
  assert to_regprocedure('x100_masters.llave_interna(text)') is null, 'llave_interna(text) borrada';
end $$;

-- ─── registro2: S1 (prueba) y S5 (persona_k) ───────────────────────────────────────────────────────────────────
do $$
declare r jsonb;
begin
  r := pg_temp.reg('uno@prueba-a.test', 'prueba-a.test', 'otra-org', repeat('A', 43), pg_temp.c('va'));
  assert r->>'empresa' = 'PRUEBA A', 'alta A con prueba';
  assert r->>'empresa_id' = pg_temp.c('A'), 'empresa_id';
  assert (r->>'perfil')::boolean, 'a1 tiene perfil (buscado con el sha256 en claro)';
  assert not (r->>'interna')::boolean, 'A no es interna';
  assert length(r->>'llave') = 64, 'token de 64 hex';
  insert into ctx values ('k_a1', r->>'llave');
  -- Lo guardado es persona_k; el sha256 en claro no queda en ninguna tabla nueva.
  assert exists (select 1 from x100_masters.llaves where persona = pg_temp.pk('uno@prueba-a.test') and verificada and perfil = '11111111-1111-1111-1111-111111111111' and not admin), 'llave con persona_k, verificada y perfil';
  assert not exists (select 1 from x100_masters.llaves where persona = pg_temp.hash('uno@prueba-a.test')), 'llaves sin sha256 en claro';
  assert (select perfil from x100_masters.instalaciones where persona = pg_temp.pk('uno@prueba-a.test')) = '11111111-1111-1111-1111-111111111111', 'instalaciones.perfil';
  assert not exists (select 1 from x100_masters.instalaciones where persona = pg_temp.hash('uno@prueba-a.test')), 'instalaciones sin sha256 en claro';

  -- La llave anterior de la empresa (rotación) también sirve.
  r := pg_temp.reg('dos@prueba-a.test', 'prueba-a.test', null, repeat('D', 43), pg_temp.c('va_vieja'));
  assert r->>'empresa' = 'PRUEBA A', 'prueba con el verificador anterior';
  assert not (r->>'perfil')::boolean, 'a2 sin perfil';
  assert exists (select 1 from x100_masters.llaves where persona = pg_temp.pk('dos@prueba-a.test') and admin), 'a2 admin fijado en el alta';
  insert into ctx values ('k_a2', r->>'llave');

  r := pg_temp.reg('uno@prueba-b.test', 'prueba-b.test', null, repeat('E', 43), pg_temp.c('vb'));
  insert into ctx values ('k_b1', r->>'llave');
  r := pg_temp.reg('uno@prueba-i.test', 'prueba-i.test', null, repeat('F', 43), pg_temp.c('vi'));
  assert (r->>'interna')::boolean, 'I es interna';
  insert into ctx values ('k_i1', r->>'llave');

  -- Aceptado fuera de dominio: se busca con el sha256 en claro.
  r := pg_temp.reg('acepto@gmail.test', 'gmail.test', null, repeat('G', 43), pg_temp.c('va'));
  assert r->>'empresa' = 'PRUEBA A', 'aceptados por p_abierta';
  -- Ni dominio ni aceptado: sin alta y sin pedir prueba.
  r := public.x100_masters_registro2(pg_temp.pk('nadie@x.test'), 'x.test', null, repeat('H', 43), repeat('0', 64), pg_temp.hash('nadie@x.test'));
  assert r->>'empresa' is null and r->>'llave' is null, 'sin empresa no hay token';
end $$;

select pg_temp.espera($q$select pg_temp.reg('tres@prueba-a.test', 'prueba-a.test', null, repeat('A', 43), pg_temp.c('vx'))$q$, 'llave de empresa no coincide');
select pg_temp.espera($q$select pg_temp.reg('tres@prueba-a.test', 'prueba-a.test', null, repeat('A', 43), pg_temp.c('vb'))$q$, 'llave de empresa no coincide');
select pg_temp.espera($q$select public.x100_masters_registro2(pg_temp.pk('tres@prueba-a.test'), 'prueba-a.test', null, repeat('A', 43), null, pg_temp.hash('tres@prueba-a.test'))$q$, 'llave de empresa no coincide');
-- La prueba amarra la clave pública: otra clave con la misma prueba no pasa.
select pg_temp.espera($q$select public.x100_masters_registro2(pg_temp.pk('tres@prueba-a.test'), 'prueba-a.test', null, repeat('Z', 43), pg_temp.prueba(pg_temp.pk('tres@prueba-a.test'), repeat('A', 43), pg_temp.c('va')), pg_temp.hash('tres@prueba-a.test'))$q$, 'llave de empresa no coincide');
select pg_temp.espera($q$select pg_temp.reg('uno@prueba-c.test', 'prueba-c.test', null, repeat('A', 43), pg_temp.c('va'))$q$, 'empresa sin verificador');
select pg_temp.espera($q$select public.x100_masters_registro2(pg_temp.hash('x@prueba-a.test'), 'prueba-a.test', null, repeat('A', 43), repeat('0', 64), pg_temp.hash('x@prueba-a.test'))$q$, 'persona no válida');
select pg_temp.espera($q$select public.x100_masters_registro2(pg_temp.pk('x@prueba-a.test'), 'prueba-a.test', null, repeat('A', 43), repeat('0', 64), 'no-es-hash')$q$, 'persona no válida');

do $$
begin
  assert not exists (select 1 from x100_masters.llaves where persona = pg_temp.pk('tres@prueba-a.test')), 'una prueba mala no deja token';
  assert not exists (select 1 from x100_masters.instalaciones where persona = pg_temp.pk('tres@prueba-a.test')), 'ni instalación';
end $$;

-- Revocación del sexto: por persona Y empresa (la misma persona_k en otra empresa no pierde su token).
do $$
declare r jsonb; i integer;
begin
  r := public.x100_masters_registro2(pg_temp.pk('rot@prueba-a.test'), 'prueba-b.test', null, repeat('R', 43),
         pg_temp.prueba(pg_temp.pk('rot@prueba-a.test'), repeat('R', 43), pg_temp.c('vb')), pg_temp.hash('rot@prueba-a.test'));
  insert into ctx values ('k_rot_b', r->>'llave');
  for i in 1..6 loop
    perform pg_temp.reg('rot@prueba-a.test', 'prueba-a.test', null, repeat('R', 43), pg_temp.c('va'));
  end loop;
  assert (select count(*) from x100_masters.llaves where persona = pg_temp.pk('rot@prueba-a.test') and empresa = pg_temp.c('A')::uuid and not revocada) = 5, 'cinco vigentes en A';
  assert (select count(*) from x100_masters.llaves where persona = pg_temp.pk('rot@prueba-a.test') and empresa = pg_temp.c('B')::uuid and not revocada) = 1, 'la de B sigue vigente';
end $$;

-- Un token sin prueba (0.6.x o 0.7.x) ya no abre las funciones nuevas: el mod 0.8 se registra de nuevo.
do $$
begin
  insert into x100_masters.llaves (llave, persona, empresa) values (encode(extensions.digest('token-viejo', 'sha256'), 'hex'), pg_temp.hash('uno@prueba-a.test'), pg_temp.c('A')::uuid);
end $$;
select pg_temp.espera($q$select public.x100_masters_envia('token-viejo', jsonb_build_array(pg_temp.sobre('V')))$q$, 'llave no válida');
select pg_temp.espera($q$select public.x100_masters_equipo2('token-viejo', 'owner')$q$, 'llave no válida');

-- ─── envia: S5 (día, perfil del alta) y S6 (herramienta, tamaños) ──────────────────────────────────────────────
do $$
declare r jsonb;
begin
  r := public.x100_masters_envia(pg_temp.c('k_a1'), jsonb_build_array(pg_temp.sobre('A1', jsonb_build_object('persona', pg_temp.pk('uno@prueba-b.test')))));
  assert (r->>'guardados')::int = 1, 'guardados 1';
  assert exists (select 1 from x100_masters.sobres where persona = pg_temp.pk('uno@prueba-a.test') and empresa = pg_temp.c('A')::uuid and cifrado = 's1.k1.A1.cifrado'), 'persona y empresa de la llave';
  assert (select enviado = date_trunc('day', enviado) and recibido = date_trunc('day', recibido) from x100_masters.sobres where cifrado = 's1.k1.A1.cifrado'), 'enviado y recibido al día';
  assert (select aporte_100x from x100_masters.sobres where cifrado = 's1.k1.A1.cifrado') = 'p1.A1.aporte', 'aporte con perfil del alta';
  perform public.x100_masters_envia(pg_temp.c('k_a2'), jsonb_build_array(pg_temp.sobre('A2')));
  assert (select aporte_100x from x100_masters.sobres where cifrado = 's1.k1.A2.cifrado') is null, 'sin perfil en el alta: aporte no se guarda';
  perform public.x100_masters_envia(pg_temp.c('k_b1'), jsonb_build_array(pg_temp.sobre('B1')));
  perform public.x100_masters_envia(pg_temp.c('k_i1'), jsonb_build_array(pg_temp.sobre('I1')));
end $$;

select pg_temp.espera(format($q$select public.x100_masters_envia(%L, jsonb_build_array(pg_temp.sobre('X', jsonb_build_object('herramienta', 'otra-herr'))))$q$, pg_temp.c('k_a1')), 'sobre no válido: herramienta');
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, jsonb_build_array(pg_temp.sobre('X', jsonb_build_object('cifrado', 's1.' || repeat('a', 120001)))))$q$, pg_temp.c('k_a1')), 'sobre no válido: campo no cifrado%');
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, jsonb_build_array(pg_temp.sobre('X', jsonb_build_object('copia_100x', 'c1.abc'))))$q$, pg_temp.c('k_a1')), 'sobre no válido: campo no cifrado%');
-- 18 sobres de ~119 kB cada uno: más de 2 MB en total.
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, (select jsonb_agg(pg_temp.sobre('X', jsonb_build_object('dia', (current_date - n)::text, 'cifrado', 's1.' || repeat('a', 119000)))) from generate_series(0, 17) n))$q$, pg_temp.c('k_a1')), 'sobres demasiado grandes');

do $$
begin
  assert (select count(*) from x100_masters.sobres where cifrado like 's1.k1.X.%' or cifrado like 's1.aaa%') = 0, 'nada rechazado quedó guardado';
end $$;

-- ─── equipo2: solo 'x100-masters/6' de 60 días; admin del alta ─────────────────────────────────────────────────
do $$
declare r jsonb;
begin
  -- Filas que no deben verse: un esquema anterior (persona en claro) y una de hace 61 días.
  insert into x100_masters.sobres (empresa, persona, herramienta, dia, esquema, cifrado)
  values (pg_temp.c('A')::uuid, pg_temp.hash('viejo@prueba-a.test'), 'claude-code', current_date, 'x100-masters/5', 's1.k1.VIEJO5.cifrado'),
         (pg_temp.c('A')::uuid, pg_temp.pk('lejos@prueba-a.test'), 'claude-code', current_date - 61, 'x100-masters/6', 's1.k1.LEJOS.cifrado');
  r := public.x100_masters_equipo2(pg_temp.c('k_a1'), 'user');
  assert not (r->>'admin')::boolean, 'a1 no es admin';
  assert not (r::text like '%VIEJO5%' or r::text like '%LEJOS%'), 'esquemas anteriores y filas de más de 60 días no salen';
  assert exists (select 1 from jsonb_array_elements(r->'filas') f where f->>'persona' = pg_temp.pk('uno@prueba-a.test') and (f->>'yo')::boolean), 'yo con persona_k';
  assert not exists (select 1 from jsonb_array_elements(r->'filas') f where f ? 'cifrado_admin'), 'sin cifrado_admin para no admin';
  r := public.x100_masters_equipo2(pg_temp.c('k_a2'), 'user');
  assert (r->>'admin')::boolean, 'a2 admin por llaves.admin';
  assert exists (select 1 from jsonb_array_elements(r->'filas') f where f ? 'cifrado_admin'), 'admin recibe cifrado_admin';
  r := public.x100_masters_equipo2(pg_temp.c('k_a1'), 'owner');
  assert (r->>'admin')::boolean, 'rol declarado sigue valiendo';
end $$;

-- ─── Funciones internas: S2 (secreto) ──────────────────────────────────────────────────────────────────────────
select pg_temp.espera(format($q$select public.x100_masters_global(%L, %L)$q$, pg_temp.c('k_a1'), pg_temp.c('sec_i')), 'no autorizado');
select pg_temp.espera(format($q$select public.x100_masters_global(%L, %L)$q$, pg_temp.c('k_i1'), 'secreto-malo'), 'no autorizado');
select pg_temp.espera(format($q$select public.x100_masters_global(%L, null)$q$, pg_temp.c('k_i1')), 'no autorizado');
select pg_temp.espera(format($q$select public.x100_masters_aportes(%L, 'secreto-malo')$q$, pg_temp.c('k_i1')), 'no autorizado');
select pg_temp.espera(format($q$select public.x100_masters_combina(%L, 'secreto-malo', '[]'::jsonb)$q$, pg_temp.c('k_i1')), 'no autorizado');
select pg_temp.espera(format($q$select public.x100_masters_combina(%L, %L, '[]'::jsonb)$q$, pg_temp.c('k_b1'), pg_temp.c('sec_i')), 'no autorizado');

-- ─── global: nombre, solo /6, la más reciente y la de hace 30+ días por persona ────────────────────────────────
do $$
declare r jsonb; v_a jsonb;
begin
  insert into x100_masters.sobres (empresa, persona, herramienta, dia, esquema, cifrado, copia_100x)
  select pg_temp.c('A')::uuid, pg_temp.pk('uno@prueba-a.test'), 'claude-code', current_date - d, 'x100-masters/6', 's1.k1.G.' || d, 'p1.G' || d || '.copia'
  from unnest(array[1, 10, 35, 40]) d;
  insert into x100_masters.sobres (empresa, persona, herramienta, dia, esquema, cifrado, copia_100x)
  values (pg_temp.c('A')::uuid, pg_temp.hash('viejo2@prueba-a.test'), 'claude-code', current_date, 'x100-masters/5', 's1.k1.V.c', 'p1.VIEJO.copia');
  r := public.x100_masters_global(pg_temp.c('k_i1'), pg_temp.c('sec_i'));
  select coalesce(jsonb_agg(f), '[]'::jsonb) into v_a from jsonb_array_elements(r->'filas') f where f->>'empresa' = pg_temp.c('A');
  assert exists (select 1 from jsonb_array_elements(v_a) f where f->>'copia_100x' = 'p1.A1.copia'), 'la más reciente de a1 (hoy)';
  assert exists (select 1 from jsonb_array_elements(v_a) f where f->>'copia_100x' = 'p1.G35.copia'), 'la más reciente de hace 30+ días';
  assert not exists (select 1 from jsonb_array_elements(v_a) f where f->>'copia_100x' in ('p1.G1.copia', 'p1.G10.copia', 'p1.G40.copia')), 'no los 60 días completos';
  assert not exists (select 1 from jsonb_array_elements(v_a) f where f->>'copia_100x' = 'p1.VIEJO.copia'), 'esquema anterior no sale';
  assert not exists (select 1 from jsonb_array_elements(v_a) f where f->>'nombre' is distinct from 'PRUEBA A'), 'nombre de la empresa registrada';
  assert not exists (select 1 from jsonb_array_elements(r->'filas') f where f ? 'persona'), 'global nunca trae persona';
  assert r::text not like '%' || pg_temp.pk('uno@prueba-a.test') || '%', 'ni persona_k';
end $$;

-- ─── aportes: por instalaciones.perfil ─────────────────────────────────────────────────────────────────────────
do $$
declare r jsonb;
begin
  r := public.x100_masters_aportes(pg_temp.c('k_i1'), pg_temp.c('sec_i'));
  assert (select jsonb_array_length(p->'cuentas') from jsonb_array_elements(r->'perfiles') p where p->>'perfil' = '11111111-1111-1111-1111-111111111111') = 2, 'perfil de dos cuentas (a1 en A, b1 en B)';
  assert not exists (select 1 from jsonb_array_elements(r->'perfiles') p where p->>'perfil' = '22222222-2222-2222-2222-222222222222'), 'perfil de una cuenta no sale';
  assert exists (
    select 1 from jsonb_array_elements(r->'perfiles') p, jsonb_array_elements(p->'cuentas') c, jsonb_array_elements(c->'aportes') a
    where c->>'persona' = pg_temp.pk('uno@prueba-a.test') and c->>'clave_publica' = repeat('A', 43) and a->>'aporte_100x' = 'p1.A1.aporte'), 'cuenta a1 con su aporte';
  assert r::text not like '%' || pg_temp.hash('uno@prueba-a.test') || '%', 'aportes no trae el sha256 en claro';
end $$;

-- ─── combina: solo c1 ──────────────────────────────────────────────────────────────────────────────────────────
select pg_temp.espera(format($q$select public.x100_masters_combina(%L, %L, jsonb_build_array(jsonb_build_object('empresa', %L, 'persona', %L, 'cifrado', 'p1.eph.ct')))$q$, pg_temp.c('k_i1'), pg_temp.c('sec_i'), pg_temp.c('A'), pg_temp.pk('uno@prueba-a.test')), 'fila no válida: cifrado');
do $$
declare r jsonb;
begin
  r := public.x100_masters_combina(pg_temp.c('k_i1'), pg_temp.c('sec_i'), jsonb_build_array(
         jsonb_build_object('empresa', pg_temp.c('A'), 'persona', pg_temp.pk('uno@prueba-a.test'), 'cifrado', 'c1.nonce.ct')));
  assert (r->>'guardados')::int = 1, 'combina c1';
  assert (public.x100_masters_equipo2(pg_temp.c('k_a1'), 'user'))->>'combinado' = 'c1.nonce.ct', 'equipo2 entrega el combinado al dueño';
  assert (public.x100_masters_equipo2(pg_temp.c('k_a2'), 'user'))->'combinado' = 'null'::jsonb, 'a otro no';
end $$;

-- ─── Permisos ──────────────────────────────────────────────────────────────────────────────────────────────────
do $$
begin
  assert has_function_privilege('anon', 'public.x100_masters_registro2(text, text, text, text, text, text)', 'execute'), 'anon ejecuta registro2';
  assert has_function_privilege('anon', 'public.x100_masters_global(text, text)', 'execute'), 'anon ejecuta global';
  assert not has_function_privilege('anon', 'x100_masters.llave_interna(text, text)', 'execute'), 'anon no ejecuta llave_interna';
  assert not has_function_privilege('anon', 'x100_masters.llave_valida(text, text)', 'execute'), 'anon no ejecuta llave_valida';
  assert (select prosecdef from pg_proc where oid = 'public.x100_masters_registro2(text, text, text, text, text, text)'::regprocedure), 'security definer';
  assert (select proconfig @> array['search_path=""'] from pg_proc where oid = 'public.x100_masters_global(text, text)'::regprocedure), 'search_path vacío';
end $$;

select '0012_PRUEBA: todo bien' as resultado;

rollback;
