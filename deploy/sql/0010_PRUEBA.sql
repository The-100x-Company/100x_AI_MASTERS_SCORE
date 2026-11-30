-- 0010_PRUEBA · Guion de prueba de 0010_x100_masters_cifrado.sql.
-- Requiere 0001–0010 aplicadas, pgcrypto en el schema `extensions` y los roles `anon` y `authenticated` (Supabase o creados a mano).
-- Todo corre dentro de una transacción que termina en ROLLBACK: no deja nada. Se puede correr contra producción
-- (solo crea empresas «PRUEBA …» y las deshace), pero lo ideal es una base local o una rama.
-- Uso:  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f deploy/sql/0010_PRUEBA.sql
-- Si todo pasa, la última salida es «0010_PRUEBA: todo bien» y el ROLLBACK.

begin;

create temp table ctx (k text primary key, v text) on commit drop;

-- Espera que `p_sql` falle con un mensaje que cumpla `p_patron` (like). Si no falla o el mensaje no cuadra, aborta.
create function pg_temp.espera(p_sql text, p_patron text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    assert sqlerrm like p_patron, format('mensaje inesperado: «%s» (esperaba %s) en: %s', sqlerrm, p_patron, left(p_sql, 120));
    return;
  end;
  raise exception 'debía fallar y no falló (%): %', p_patron, left(p_sql, 120);
end;
$$;

create function pg_temp.c(p_k text) returns text language sql stable as $$ select v from ctx where k = p_k $$;

create function pg_temp.hash(p_correo text) returns text language sql as $$
  select encode(extensions.digest('x100-masters:' || lower(trim(p_correo)), 'sha256'), 'hex')
$$;

-- Un sobre válido; `p_marca` identifica de quién es.
create function pg_temp.sobre(p_marca text, p_extra jsonb default '{}'::jsonb) returns jsonb language sql as $$
  select jsonb_build_object(
    'dia', current_date::text, 'herramienta', 'claude-code', 'esquema', 'x100-score/1', 'version', '0.7.0',
    'llave_id', 'k1', 'enviado', now(),
    'cifrado', 's1.k1.' || p_marca || '.cifrado',
    'cifrado_admin', 's1.k1.' || p_marca || '.admin',
    'copia_100x', 'p1.' || p_marca || '.copia',
    'aporte_100x', 'p1.' || p_marca || '.aporte'
  ) || p_extra
$$;

-- ─── Preparación ───────────────────────────────────────────────────────────────────────────────────────────────
do $$
declare
  v_a uuid; v_b uuid; v_i uuid;
begin
  insert into x100_masters.empresas (nombre, organizacion, dominios) values ('PRUEBA A', 'prueba-org-a', array['prueba-a.test']) returning id into v_a;
  insert into x100_masters.empresas (nombre, organizacion, dominios) values ('PRUEBA B', 'prueba-org-b', array['prueba-b.test']) returning id into v_b;
  insert into x100_masters.empresas (nombre, organizacion, dominios, interna) values ('PRUEBA 100X', 'prueba-org-i', array['prueba-i.test'], true) returning id into v_i;
  insert into ctx values ('A', v_a::text), ('B', v_b::text), ('I', v_i::text);
  insert into ctx values
    ('a1', pg_temp.hash('uno@prueba-a.test')), ('a2', pg_temp.hash('dos@prueba-a.test')),
    ('b1', pg_temp.hash('uno@prueba-b.test')), ('i1', pg_temp.hash('uno@prueba-i.test')),
    ('g1', pg_temp.hash('acepto@gmail.test'));
  -- Perfil con dos personas (a1 y b1) y otro con una sola (i1).
  insert into x100_masters.perfiles (perfil, persona) values
    ('11111111-1111-1111-1111-111111111111', pg_temp.c('a1')),
    ('11111111-1111-1111-1111-111111111111', pg_temp.c('b1')),
    ('22222222-2222-2222-2222-222222222222', pg_temp.c('i1'));
  -- a2 es admin fijo por tabla (0009).
  insert into x100_masters.admins (empresa, persona, nota) values (v_a, pg_temp.c('a2'), 'prueba');
  -- g1 (correo fuera de dominio) está aceptado en A y en B.
  insert into x100_masters.aceptados (empresa, persona, creado) values (v_a, pg_temp.c('g1'), now() - interval '2 days'), (v_b, pg_temp.c('g1'), now() - interval '1 day');
end $$;

-- ─── registro2 ─────────────────────────────────────────────────────────────────────────────────────────────────
do $$
declare r jsonb;
begin
  r := public.x100_masters_registro2(pg_temp.c('a1'), 'prueba-a.test', 'otra-org', repeat('A', 43));
  assert r->>'empresa' = 'PRUEBA A', 'registro2 A por dominio';
  assert r->>'empresa_id' = pg_temp.c('A'), 'empresa_id';
  assert r->>'ranking' = 'Ranking PRUEBA A', 'ranking';
  assert (r->>'perfil')::boolean, 'a1 tiene perfil';
  assert not (r->>'interna')::boolean, 'A no es interna';
  assert length(r->>'llave') = 64, 'llave de 64 hex';
  insert into ctx values ('k_a1', r->>'llave');
  assert (select clave_publica from x100_masters.instalaciones where persona = pg_temp.c('a1')) = repeat('A', 43), 'clave pública guardada';

  -- Re-registro: actualiza la clave pública, no duplica.
  r := public.x100_masters_registro2(pg_temp.c('a1'), 'prueba-a.test', 'otra-org', repeat('C', 43));
  assert (select count(*) from x100_masters.instalaciones where persona = pg_temp.c('a1')) = 1, 'upsert instalaciones';
  assert (select clave_publica from x100_masters.instalaciones where persona = pg_temp.c('a1')) = repeat('C', 43), 'clave actualizada';
  insert into ctx values ('k_a1', r->>'llave') on conflict (k) do update set v = excluded.v;

  r := public.x100_masters_registro2(pg_temp.c('a2'), 'prueba-a.test', null, repeat('D', 43));
  assert not (r->>'perfil')::boolean, 'a2 sin perfil';
  insert into ctx values ('k_a2', r->>'llave');
  r := public.x100_masters_registro2(pg_temp.c('b1'), 'prueba-b.test', null, repeat('E', 43));
  insert into ctx values ('k_b1', r->>'llave');
  r := public.x100_masters_registro2(pg_temp.c('i1'), 'prueba-i.test', null, repeat('F', 43));
  assert (r->>'interna')::boolean, 'I es interna';
  insert into ctx values ('k_i1', r->>'llave');

  -- Por aceptados: dominio desconocido, organización decide entre dos empresas; si no coincide, la más antigua.
  r := public.x100_masters_registro2(pg_temp.c('g1'), 'gmail.test', 'prueba-org-b', repeat('G', 43));
  assert r->>'empresa' = 'PRUEBA B', 'aceptados: gana la que coincide en organización';
  r := public.x100_masters_registro2(pg_temp.c('g1'), 'gmail.test', 'nada', repeat('G', 43));
  assert r->>'empresa' = 'PRUEBA A', 'aceptados: sin coincidencia gana la más antigua';
  -- Ni dominio ni aceptado: sin alta.
  r := public.x100_masters_registro2(pg_temp.hash('nadie@x.test'), 'x.test', null, repeat('H', 43));
  assert r->>'empresa' is null and r->>'llave' is null, 'sin empresa no hay llave';
end $$;

select pg_temp.espera($q$select public.x100_masters_registro2(pg_temp.c('a1'), 'prueba-a.test', null, 'corta')$q$, 'clave pública no válida');
select pg_temp.espera($q$select public.x100_masters_registro2('no-es-hash', 'prueba-a.test', null, repeat('A', 43))$q$, 'persona no válida');


-- ─── envia ─────────────────────────────────────────────────────────────────────────────────────────────────────
do $$
declare r jsonb;
begin
  -- a1: el sobre trae persona y empresa falsos (de B); se ignoran: salen de la llave.
  r := public.x100_masters_envia(pg_temp.c('k_a1'), jsonb_build_array(
         pg_temp.sobre('A1', jsonb_build_object('persona', pg_temp.c('b1'), 'empresa', pg_temp.c('B')))));
  assert (r->>'guardados')::int = 1, 'guardados 1';
  assert (select count(*) from x100_masters.sobres where cifrado = 's1.k1.A1.cifrado'
            and persona = pg_temp.c('a1') and empresa = pg_temp.c('A')::uuid) = 1, 'persona y empresa salen de la llave';
  assert (select count(*) from x100_masters.sobres where persona = pg_temp.c('a1') and empresa = pg_temp.c('B')::uuid) = 0, 'nada en B';

  -- a2 (sin perfil) manda aporte_100x: no se guarda. a1 y b1 (con perfil): sí.
  perform public.x100_masters_envia(pg_temp.c('k_a2'), jsonb_build_array(pg_temp.sobre('A2')));
  perform public.x100_masters_envia(pg_temp.c('k_b1'), jsonb_build_array(pg_temp.sobre('B1')));
  perform public.x100_masters_envia(pg_temp.c('k_i1'), jsonb_build_array(pg_temp.sobre('I1')));
  assert (select aporte_100x from x100_masters.sobres where persona = pg_temp.c('a2')) is null, 'aporte de quien no tiene perfil no se guarda';
  assert (select copia_100x from x100_masters.sobres where persona = pg_temp.c('a2')) is not null, 'la copia sí';
  assert (select aporte_100x from x100_masters.sobres where persona = pg_temp.c('a1')) = 'p1.A1.aporte', 'aporte con perfil se guarda';
  assert (select aporte_100x from x100_masters.sobres where persona = pg_temp.c('b1')) = 'p1.B1.aporte', 'aporte de b1';

  -- Reenviar el mismo día reemplaza, no duplica.
  perform public.x100_masters_envia(pg_temp.c('k_a1'), jsonb_build_array(pg_temp.sobre('A1', jsonb_build_object('cifrado', 's1.k1.A1.v2'))));
  assert (select count(*) from x100_masters.sobres where persona = pg_temp.c('a1')) = 1, 'upsert por (empresa, persona, herramienta, dia)';
  assert (select cifrado from x100_masters.sobres where persona = pg_temp.c('a1')) = 's1.k1.A1.v2', 'reemplazado';
  -- Un día pasado y otra herramienta crean filas nuevas.
  perform public.x100_masters_envia(pg_temp.c('k_a1'), jsonb_build_array(
    pg_temp.sobre('A1', jsonb_build_object('dia', (current_date - 3)::text, 'cifrado', 's1.k1.A1.viejo')),
    pg_temp.sobre('A1', jsonb_build_object('herramienta', 'otra-herr', 'cifrado', 's1.k1.A1.otra'))));
  assert (select count(*) from x100_masters.sobres where persona = pg_temp.c('a1')) = 3, 'tres filas de a1';
end $$;

-- Rechazos (cada uno debe fallar sin guardar nada).
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, jsonb_build_array(pg_temp.sobre('X', jsonb_build_object('dia', (current_date - 61)::text))))$q$, pg_temp.c('k_a1')), 'sobre no válido: día fuera de rango');
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, jsonb_build_array(pg_temp.sobre('X', jsonb_build_object('dia', (current_date + 2)::text))))$q$, pg_temp.c('k_a1')), 'sobre no válido: día fuera de rango');
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, jsonb_build_array(pg_temp.sobre('X', jsonb_build_object('cifrado', 'texto plano sin prefijo'))))$q$, pg_temp.c('k_a1')), 'sobre no válido: campo no cifrado%');
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, jsonb_build_array(pg_temp.sobre('X', jsonb_build_object('cifrado_admin', '{"nombre":"Ana"}'))))$q$, pg_temp.c('k_a1')), 'sobre no válido: campo no cifrado%');
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, jsonb_build_array(pg_temp.sobre('X', jsonb_build_object('copia_100x', 'x1.abc'))))$q$, pg_temp.c('k_a1')), 'sobre no válido: campo no cifrado%');
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, jsonb_build_array(pg_temp.sobre('X', jsonb_build_object('cifrado', 's1.' || repeat('a', 200001)))))$q$, pg_temp.c('k_a1')), 'sobre no válido: campo no cifrado%');
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, jsonb_build_array(pg_temp.sobre('X', jsonb_build_object('herramienta', 'Mala Herr'))))$q$, pg_temp.c('k_a1')), 'sobre no válido: herramienta');
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, jsonb_build_array(pg_temp.sobre('X') - 'cifrado'))$q$, pg_temp.c('k_a1')), 'sobre no válido: falta cifrado');
select pg_temp.espera($q$select public.x100_masters_envia('llave-inventada', jsonb_build_array(pg_temp.sobre('X')))$q$, 'llave no válida');
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, '{"no":"arreglo"}'::jsonb)$q$, pg_temp.c('k_a1')), 'sobres no válidos');
-- Más de 60 sobres.
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, (select jsonb_agg(pg_temp.sobre('X', jsonb_build_object('herramienta', 'hh' || n))) from generate_series(10, 70) n))$q$, pg_temp.c('k_a1')), 'demasiados sobres');
-- Una llamada con un sobre bueno y uno malo no guarda ninguno (atómica).
select pg_temp.espera(format($q$select public.x100_masters_envia(%L, jsonb_build_array(pg_temp.sobre('A1', jsonb_build_object('herramienta', 'atomica')), pg_temp.sobre('X', jsonb_build_object('cifrado', 'plano'))))$q$, pg_temp.c('k_a1')), 'sobre no válido%');

do $$
begin
  assert (select count(*) from x100_masters.sobres where persona = pg_temp.c('a1') and herramienta = 'atomica') = 0, 'llamada atómica: no guardó el bueno';
  assert (select count(*) from x100_masters.sobres where cifrado like 's1.k1.X.%' or cifrado = 'plano') = 0, 'ningún sobre rechazado quedó guardado';
end $$;

-- ─── equipo2 ───────────────────────────────────────────────────────────────────────────────────────────────────
do $$
declare r jsonb;
begin
  -- a1 (rol user, no está en admins): solo filas de A, sin cifrado_admin.
  r := public.x100_masters_equipo2(pg_temp.c('k_a1'), 'user');
  assert r->>'empresa' = 'PRUEBA A', 'equipo2: empresa';
  assert r->>'empresa_id' = pg_temp.c('A'), 'equipo2: empresa_id';
  assert not (r->>'admin')::boolean, 'a1 no es admin';
  assert (select count(distinct f->>'persona') from jsonb_array_elements(r->'filas') f) = 2, 'equipo2: dos personas (a1, a2)';
  assert not exists (select 1 from jsonb_array_elements(r->'filas') f where f->>'persona' not in (pg_temp.c('a1'), pg_temp.c('a2'))), 'equipo2: solo personas de A';
  assert not (r::text like '%B1%' or r::text like '%I1%'), 'equipo2: nada de B ni de I';
  assert not exists (select 1 from jsonb_array_elements(r->'filas') f where f ? 'cifrado_admin'), 'cifrado_admin no sale a quien no es admin';
  assert (select count(*) from jsonb_array_elements(r->'filas') f where (f->>'yo')::boolean) = 2, 'yo marca las filas propias (a1: dos herramientas)';
  -- último sobre por (persona, herramienta): a1 tiene claude-code (el de hoy, no el de hace 3 días) y otra-herr.
  assert (select count(*) from jsonb_array_elements(r->'filas') f where f->>'persona' = pg_temp.c('a1')) = 2, 'una fila por (persona, herramienta)';
  assert exists (select 1 from jsonb_array_elements(r->'filas') f where f->>'cifrado' = 's1.k1.A1.v2'), 'la fila de claude-code es la de hoy';
  assert not exists (select 1 from jsonb_array_elements(r->'filas') f where f->>'cifrado' = 's1.k1.A1.viejo'), 'el día viejo no sale';
  assert r->'combinado' = 'null'::jsonb, 'sin combinado aún';

  -- a1 declara rol admin: ve cifrado_admin.
  r := public.x100_masters_equipo2(pg_temp.c('k_a1'), 'admin');
  assert (r->>'admin')::boolean, 'rol admin declarado';
  assert exists (select 1 from jsonb_array_elements(r->'filas') f where f->>'cifrado_admin' = 's1.k1.A1.admin'), 'admin recibe cifrado_admin';
  r := public.x100_masters_equipo2(pg_temp.c('k_a1'), 'rol-inventado');
  assert not (r->>'admin')::boolean, 'rol desconocido no es admin';

  -- a2 está en la tabla admins: admin aunque declare user.
  r := public.x100_masters_equipo2(pg_temp.c('k_a2'), 'user');
  assert (r->>'admin')::boolean, 'admin por tabla';
  assert exists (select 1 from jsonb_array_elements(r->'filas') f where f ? 'cifrado_admin'), 'admin por tabla recibe cifrado_admin';

  -- b1: solo B.
  r := public.x100_masters_equipo2(pg_temp.c('k_b1'), null);
  assert (select count(*) from jsonb_array_elements(r->'filas')) = 1, 'B: una fila';
  assert not (r::text like '%A1%' or r::text like '%A2%'), 'B no ve A';
end $$;

-- ─── Llaves de empresa no interna: global, aportes y combina prohibidos ──────────────────────────────────────────
select pg_temp.espera(format($q$select public.x100_masters_global(%L)$q$, pg_temp.c('k_a1')), 'no autorizado');
select pg_temp.espera(format($q$select public.x100_masters_aportes(%L)$q$, pg_temp.c('k_a1')), 'no autorizado');
select pg_temp.espera(format($q$select public.x100_masters_combina(%L, '[]'::jsonb)$q$, pg_temp.c('k_b1')), 'no autorizado');
select pg_temp.espera($q$select public.x100_masters_global('llave-inventada')$q$, 'llave no válida');

-- ─── global / aportes / combina con llave interna ───────────────────────────────────────────────────────────────
do $$
declare r jsonb; v_filas jsonb;
begin
  r := public.x100_masters_global(pg_temp.c('k_i1'));
  -- Solo mis empresas de prueba (producción puede traer otras).
  select coalesce(jsonb_agg(f), '[]'::jsonb) into v_filas from jsonb_array_elements(r->'filas') f
  where f->>'empresa' in (pg_temp.c('A'), pg_temp.c('B'), pg_temp.c('I'));
  assert (select count(*) from jsonb_array_elements(v_filas)) >= 4, 'global trae copias de A, B e I';
  assert exists (select 1 from jsonb_array_elements(v_filas) f where f->>'copia_100x' = 'p1.A1.copia' and f->>'empresa' = pg_temp.c('A')), 'copia de a1';
  assert exists (select 1 from jsonb_array_elements(v_filas) f where f->>'copia_100x' = 'p1.B1.copia' and f->>'empresa' = pg_temp.c('B')), 'copia de b1';
  assert not exists (select 1 from jsonb_array_elements(r->'filas') f where f ? 'persona'), 'global no trae la clave persona';
  assert r::text not like '%' || pg_temp.c('a1') || '%' and r::text not like '%' || pg_temp.c('b1') || '%', 'global no trae hashes de persona';
  assert not exists (select 1 from jsonb_array_elements(r->'filas') f where f->>'copia_100x' is null), 'solo filas con copia';

  -- aportes: el perfil de dos personas (a1 en A, b1 en B) aparece; el de una sola (i1) no.
  r := public.x100_masters_aportes(pg_temp.c('k_i1'));
  assert (select count(*) from jsonb_array_elements(r->'perfiles') p where p->>'perfil' = '11111111-1111-1111-1111-111111111111') = 1, 'perfil con dos personas aparece';
  assert not exists (select 1 from jsonb_array_elements(r->'perfiles') p where p->>'perfil' = '22222222-2222-2222-2222-222222222222'), 'perfil de una sola persona no aparece';
  assert (select jsonb_array_length(p->'cuentas') from jsonb_array_elements(r->'perfiles') p where p->>'perfil' = '11111111-1111-1111-1111-111111111111') = 2, 'dos cuentas';
  assert exists (
    select 1 from jsonb_array_elements(r->'perfiles') p, jsonb_array_elements(p->'cuentas') c, jsonb_array_elements(c->'aportes') a
    where c->>'persona' = pg_temp.c('a1') and c->>'empresa' = pg_temp.c('A')
      and c->>'clave_publica' = repeat('C', 43) and a->>'aporte_100x' = 'p1.A1.aporte'), 'cuenta a1 con clave pública y aporte';
  assert exists (
    select 1 from jsonb_array_elements(r->'perfiles') p, jsonb_array_elements(p->'cuentas') c, jsonb_array_elements(c->'aportes') a
    where c->>'persona' = pg_temp.c('b1') and a->>'aporte_100x' = 'p1.B1.aporte'), 'cuenta b1 con aporte';
  assert not exists (
    select 1 from jsonb_array_elements(r->'perfiles') p, jsonb_array_elements(p->'cuentas') c
    where c->>'persona' = pg_temp.c('a2')), 'a2 (sin perfil) no sale en aportes';

  -- combina: guarda para a1; equipo2 de a1 lo devuelve; el de a2 y el de b1 no.
  r := public.x100_masters_combina(pg_temp.c('k_i1'), jsonb_build_array(
         jsonb_build_object('empresa', pg_temp.c('A'), 'persona', pg_temp.c('a1'), 'cifrado', 'p1.eph.combinado1')));
  assert (r->>'guardados')::int = 1, 'combina guardó 1';
  assert (public.x100_masters_equipo2(pg_temp.c('k_a1'), 'user'))->>'combinado' = 'p1.eph.combinado1', 'equipo2 devuelve el combinado al dueño';
  assert (public.x100_masters_equipo2(pg_temp.c('k_a2'), 'user'))->'combinado' = 'null'::jsonb, 'a2 no recibe el combinado de a1';
  assert (public.x100_masters_equipo2(pg_temp.c('k_b1'), 'user'))->'combinado' = 'null'::jsonb, 'b1 tampoco';
  -- Reemplaza.
  perform public.x100_masters_combina(pg_temp.c('k_i1'), jsonb_build_array(
         jsonb_build_object('empresa', pg_temp.c('A'), 'persona', pg_temp.c('a1'), 'cifrado', 'p1.eph.combinado2')));
  assert (select count(*) from x100_masters.combinados where persona = pg_temp.c('a1')) = 1, 'combinados: upsert';
  assert (public.x100_masters_equipo2(pg_temp.c('k_a1'), 'user'))->>'combinado' = 'p1.eph.combinado2', 'combinado reemplazado';
end $$;

select pg_temp.espera(format($q$select public.x100_masters_combina(%L, jsonb_build_array(jsonb_build_object('empresa', %L, 'persona', %L, 'cifrado', 's1.k1.noes.p1')))$q$, pg_temp.c('k_i1'), pg_temp.c('A'), pg_temp.c('a1')), 'fila no válida: cifrado');
select pg_temp.espera(format($q$select public.x100_masters_combina(%L, jsonb_build_array(jsonb_build_object('empresa', %L, 'persona', %L, 'cifrado', 'p1.eph.ok')))$q$, pg_temp.c('k_i1'), pg_temp.c('A'), pg_temp.hash('fantasma@prueba-a.test')), 'fila no válida: instalación desconocida');

-- ─── Tablas cerradas: anon y authenticated no tocan nada directo ────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['sobres', 'instalaciones', 'aceptados', 'perfiles', 'combinados'] loop
    assert (select relrowsecurity from pg_class where oid = ('x100_masters.' || t)::regclass), 'RLS activo en ' || t;
    assert not has_table_privilege('anon', 'x100_masters.' || t, 'select'), 'anon sin select en ' || t;
    assert not has_table_privilege('authenticated', 'x100_masters.' || t, 'select'), 'authenticated sin select en ' || t;
  end loop;
  assert has_function_privilege('anon', 'public.x100_masters_envia(text, jsonb)', 'execute'), 'anon ejecuta envia';
  assert not has_function_privilege('anon', 'x100_masters.llave_valida(text, text)', 'execute'), 'anon no ejecuta ayudantes internos';
end $$;

-- ─── Límite de envíos por llave (240 por hora): al final, consume el cupo de b1 ─────────────────────────────────
do $$
declare i integer; v_falla boolean := false;
begin
  for i in 1..245 loop
    begin
      perform public.x100_masters_envia(pg_temp.c('k_b1'), jsonb_build_array(pg_temp.sobre('B1')));
    exception when others then
      assert sqlerrm = 'demasiados envíos', 'mensaje del límite: ' || sqlerrm;
      v_falla := true;
      exit;
    end;
  end loop;
  assert v_falla, 'el límite de 240 envíos por hora debe saltar';
end $$;

select '0010_PRUEBA: todo bien' as resultado;

rollback;
