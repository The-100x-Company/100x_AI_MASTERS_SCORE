-- 0007 · Alta por dominio. La empresa se resuelve por el dominio del correo; la organización de Claude queda como dato.
-- NO APLICADA: es producción. La aplica la sesión integradora con GO de Tomás (ver docs/0A_HANDOVER_X100_MASTERS_C.md).
--
-- Qué cambia:
--   · registro: la empresa sale del dominio. Una persona con plan personal (otra organización de Claude, sin rol, otra
--     licencia) y correo de un dominio de la empresa recibe llave.
--   · Si un dominio está en dos empresas, gana la que también coincide en organización; si ninguna coincide, no hay alta
--     (responde empresa = null, igual que una empresa no registrada).
--   · origen = 'team' (la organización del envío es la de la empresa) o 'personal' (otra); null si el envío no trae
--     organización. Se llena solo, con un disparador en envios, sin tocar ingest.
--   · Límites: 60 registros por hora por empresa (igual que antes) y, dentro de ellos, 20 por hora de origen personal,
--     para que un tercero que conozca el dominio no agote el cupo de la gente del Team.
--   · x100_masters_origenes(p_llave): solo para owners y admins, lista quién entró con origen personal.
--
-- Revisado y sin cambios: x100_masters_equipo y x100_masters_ingest /3 ya no filtran por organización (equipo usa la
-- empresa de la llave; ingest /3 valida el dominio contra la empresa de la llave). Queda la rama /2 de ingest
-- (mods 0.3.x y 0.4.0), que sigue exigiendo organización: se deja igual para no chocar con otras migraciones de
-- ingest; el parche opcional está en el handover.

begin;

-- Un dominio, una empresa: la fila que gana es la única, o la que también coincide en organización.
create or replace function x100_masters.empresa_por_dominio(p_dominio text, p_organizacion text)
returns uuid
language sql stable set search_path = '' as $$
  with c as (
    select e.id, e.organizacion = nullif(trim(p_organizacion), '') as coincide
    from x100_masters.empresas e
    where lower(trim(p_dominio)) = any(e.dominios)
  )
  select case when (select count(*) from c) = 1 then (select id from c) else (select id from c where coincide) end
$$;
revoke all on function x100_masters.empresa_por_dominio(text, text) from public;

alter table x100_masters.envios add column if not exists origen text check (origen in ('team', 'personal'));
alter table x100_masters.llaves add column if not exists origen text check (origen in ('team', 'personal'));

create or replace function x100_masters.origen_de(p_empresa uuid, p_organizacion text)
returns text
language sql stable set search_path = '' as $$
  select case
    when coalesce(trim(p_organizacion), '') = '' then null
    when exists (select 1 from x100_masters.empresas e where e.id = p_empresa and e.organizacion = trim(p_organizacion)) then 'team'
    else 'personal'
  end
$$;
revoke all on function x100_masters.origen_de(uuid, text) from public;

create or replace function x100_masters.envios_origen() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.origen := x100_masters.origen_de(new.empresa, new.organizacion);
  return new;
end;
$$;
drop trigger if exists envios_origen on x100_masters.envios;
create trigger envios_origen before insert on x100_masters.envios
  for each row execute function x100_masters.envios_origen();

-- Envíos que ya existen.
update x100_masters.envios set origen = x100_masters.origen_de(empresa, organizacion) where origen is null;

create index if not exists llaves_empresa_origen on x100_masters.llaves (empresa, origen, creada desc);

create or replace function public.x100_masters_registro(p_persona text, p_dominio text, p_organizacion text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_empresa uuid;
  v_nombre text;
  v_origen text;
  v_token text;
begin
  if coalesce(p_persona, '') !~ '^[0-9a-f]{64}$' then raise exception 'persona no válida'; end if;
  v_empresa := x100_masters.empresa_por_dominio(p_dominio, p_organizacion);
  if v_empresa is null then return jsonb_build_object('empresa', null); end if;
  select e.nombre into v_nombre from x100_masters.empresas e where e.id = v_empresa;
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
  insert into x100_masters.llaves (llave, persona, empresa, origen) values (encode(extensions.digest(v_token, 'sha256'), 'hex'), p_persona, v_empresa, v_origen);
  return jsonb_build_object('empresa', v_nombre, 'ranking', 'Ranking ' || v_nombre, 'llave', v_token);
end;
$$;

-- Quién entró con una cuenta fuera del Team de la empresa. Solo owners y admins (por el rol del último envío que lo declara).
create or replace function public.x100_masters_origenes(p_llave text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_llave text := encode(extensions.digest(coalesce(p_llave, ''), 'sha256'), 'hex');
  v_persona text;
  v_empresa uuid;
  v_admin boolean;
begin
  select l.persona, l.empresa into v_persona, v_empresa from x100_masters.llaves l where l.llave = v_llave and not l.revocada;
  if v_persona is null then raise exception 'llave no válida'; end if;
  select coalesce(e.rol in ('owner', 'primary_owner', 'admin'), false) into v_admin
  from x100_masters.envios e where e.persona = v_persona and e.empresa = v_empresa and e.rol is not null order by e.recibido desc limit 1;
  if not coalesce(v_admin, false) then return '[]'::jsonb; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object('nombre', u.nombre, 'dominio', u.dominio, 'origen', u.origen, 'desde', u.desde) order by u.desde desc), '[]'::jsonb)
    from (
      select e.persona, (array_agg(e.nombre order by e.recibido desc))[1] nombre, (array_agg(e.dominio order by e.recibido desc))[1] dominio,
        (array_agg(e.origen order by e.recibido desc))[1] origen, min(e.recibido) desde
      from x100_masters.envios e
      where e.empresa = v_empresa and e.disparador <> 'prueba'
      group by e.persona
    ) u
    where u.origen = 'personal'
  );
end;
$$;

revoke all on function public.x100_masters_registro(text, text, text) from public;
revoke all on function public.x100_masters_origenes(text) from public;
grant execute on function public.x100_masters_registro(text, text, text) to anon, authenticated;
grant execute on function public.x100_masters_origenes(text) to anon, authenticated;

commit;

-- ─── Para deshacer (correr en una transacción aparte) ───────────────────────────────────────────────────────────
-- Devuelve registro a la versión de 0004 (empresa por organización y dominio) y quita lo que agrega 0007.
-- Las llaves ya entregadas a cuentas personales siguen vigentes: si hay que cortarlas, revócalas a mano
-- (update x100_masters.llaves set revocada = true where origen = 'personal').
--
-- begin;
-- create or replace function public.x100_masters_registro(p_persona text, p_dominio text, p_organizacion text)
-- returns jsonb
-- language plpgsql security definer set search_path = '' as $f$
-- declare
--   v_empresa uuid;
--   v_nombre text;
--   v_token text;
-- begin
--   if coalesce(p_persona, '') !~ '^[0-9a-f]{64}$' then raise exception 'persona no válida'; end if;
--   select e.id, e.nombre into v_empresa, v_nombre
--   from x100_masters.empresas e
--   where e.organizacion = p_organizacion and lower(trim(p_dominio)) = any(e.dominios);
--   if v_empresa is null then return jsonb_build_object('empresa', null); end if;
--   if (select count(*) from x100_masters.llaves l where l.empresa = v_empresa and l.creada > now() - interval '1 hour') >= 60 then
--     raise exception 'demasiados registros';
--   end if;
--   update x100_masters.llaves set revocada = true
--   where llave in (select l.llave from x100_masters.llaves l where l.persona = p_persona and not l.revocada order by l.creada desc offset 4);
--   v_token := encode(extensions.gen_random_bytes(32), 'hex');
--   insert into x100_masters.llaves (llave, persona, empresa) values (encode(extensions.digest(v_token, 'sha256'), 'hex'), p_persona, v_empresa);
--   return jsonb_build_object('empresa', v_nombre, 'ranking', 'Ranking ' || v_nombre, 'llave', v_token);
-- end;
-- $f$;
-- drop function if exists public.x100_masters_origenes(text);
-- drop trigger if exists envios_origen on x100_masters.envios;
-- drop function if exists x100_masters.envios_origen();
-- drop function if exists x100_masters.origen_de(uuid, text);
-- drop function if exists x100_masters.empresa_por_dominio(text, text);
-- drop index if exists x100_masters.llaves_empresa_origen;
-- alter table x100_masters.llaves drop column if exists origen;
-- alter table x100_masters.envios drop column if exists origen;
-- commit;
