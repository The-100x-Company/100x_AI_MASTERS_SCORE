-- 0016 · x100-masters: «Impacto» (resultados de negocio confirmados). Aditiva sobre 0015.
-- NO APLICADA. Se aplica solo con el OK del dueño, después de la 0015. Prueba local: scripts/x100_e2e_impacto.mts (pglite).
--
-- Qué hace:
--   · Un resultado es un indicador con su base y su valor de hoy. Llega sellado con la llave de la organización: el servidor no lee
--     qué indicador es ni sus números. Guarda persona_k, un id (16 hex), el día y el sobre.
--   · Cuenta como probado cuando OTRA persona de la misma empresa lo confirma. Una confirmación es de una versión: si el sobre cambia,
--     sus votos se borran; el mismo sobre los conserva.
--   · Nadie se confirma a sí mismo, tampoco desde su segunda cuenta enlazada (mismo grupo en x100_masters.enlaces). Un voto dado antes
--     de enlazar las cuentas deja de contarse.
--   · Solo organizaciones reales: «Comunidad» queda fuera (ahí nadie ve a nadie).
--
-- Decisiones donde el pedido no decía:
--   · El tope de 50 por persona es duro. Al publicar se borran primero los resultados propios de más de 180 días (ya no se listan
--     ni puntúan) y sus votos; sin eso, fechando al límite se acumularían sin fin.
--   · El día que se acepta va de hace 180 días a mañana (UTC).
--   · Límite conocido: confirma no recibe la versión que el votante vio; si el autor publica otra entre la lista y el voto, el voto
--     queda en la nueva.

begin;

create table if not exists x100_masters.impactos (
  empresa uuid not null,
  persona text not null,
  id text not null check (id ~ '^[0-9a-f]{16}$'),
  sobre text not null check (octet_length(sobre) <= 4000),
  dia date not null,
  actualizado timestamptz not null default now(),
  primary key (empresa, persona, id)
);
alter table x100_masters.impactos enable row level security;

create table if not exists x100_masters.impacto_votos (
  empresa uuid not null,
  autor text not null,
  id text not null,
  votante text not null,
  creado timestamptz not null default now(),
  primary key (empresa, autor, id, votante),
  check (autor <> votante),
  foreign key (empresa, autor, id) references x100_masters.impactos (empresa, persona, id) on delete cascade
);
alter table x100_masters.impacto_votos enable row level security;

-- La persona y la empresa del token, solo si es una organización.
create or replace function x100_masters.impacto_quien(p_llave text, p_uso text, out o_persona text, out o_empresa uuid)
language plpgsql security definer set search_path = '' as $$
begin
  select k.o_persona, k.o_empresa into o_persona, o_empresa from x100_masters.llave_valida(p_llave, p_uso) k;
  if exists (select 1 from x100_masters.empresas e where e.id = o_empresa and e.comunidad) then raise exception 'no es de una organización'; end if;
end;
$$;

-- ¿Son dos cuentas de la misma persona?
create or replace function x100_masters.impacto_mismo(p_empresa uuid, p_a text, p_b text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_a = p_b or exists (
    select 1 from x100_masters.enlaces a join x100_masters.enlaces b on b.grupo = a.grupo
    where a.empresa = p_empresa and a.persona = p_a and b.empresa = p_empresa and b.persona = p_b);
$$;

create or replace function public.x100_masters_impacto_publica(p_llave text, p_id text, p_dia text, p_sobre text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
  v_dia date;
  v_antes text;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.impacto_quien(p_llave, 'envio') k;
  if coalesce(p_id, '') !~ '^[0-9a-f]{16}$' then raise exception 'id no válido'; end if;
  if coalesce(p_dia, '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'día no válido'; end if;
  begin
    v_dia := p_dia::date;
  exception when others then
    raise exception 'día no válido';
  end;
  if v_dia < current_date - 180 or v_dia > current_date + 1 then raise exception 'día no válido'; end if;
  if coalesce(p_sobre, '') !~ '^s1\.[A-Za-z0-9_.-]+$' or octet_length(p_sobre) > 4000 then raise exception 'resultado no válido'; end if;
  -- Dos publicaciones a la vez de la misma persona no pasan el tope.
  perform pg_advisory_xact_lock(hashtextextended(v_empresa::text || v_persona, 16));
  delete from x100_masters.impactos i where i.empresa = v_empresa and i.persona = v_persona and i.dia < current_date - 180;
  if not exists (select 1 from x100_masters.impactos i where i.empresa = v_empresa and i.persona = v_persona and i.id = p_id)
     and (select count(*) from x100_masters.impactos i where i.empresa = v_empresa and i.persona = v_persona) >= 50 then
    raise exception 'demasiados resultados';
  end if;
  select i.sobre into v_antes from x100_masters.impactos i
  where i.empresa = v_empresa and i.persona = v_persona and i.id = p_id for update;
  if v_antes is not null and v_antes is distinct from p_sobre then
    delete from x100_masters.impacto_votos v where v.empresa = v_empresa and v.autor = v_persona and v.id = p_id;
  end if;
  insert into x100_masters.impactos (empresa, persona, id, sobre, dia) values (v_empresa, v_persona, p_id, p_sobre, v_dia)
  on conflict (empresa, persona, id) do update set sobre = excluded.sobre, dia = excluded.dia, actualizado = now();
  return jsonb_build_object('guardado', true);
end;
$$;

create or replace function public.x100_masters_impacto_retira(p_llave text, p_id text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
  v_n integer;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.impacto_quien(p_llave, 'envio') k;
  if coalesce(p_id, '') !~ '^[0-9a-f]{16}$' then raise exception 'id no válido'; end if;
  delete from x100_masters.impactos i where i.empresa = v_empresa and i.persona = v_persona and i.id = p_id;
  get diagnostics v_n = row_count;
  return jsonb_build_object('retirado', v_n > 0);
end;
$$;

create or replace function public.x100_masters_impacto_lista(p_llave text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.impacto_quien(p_llave, 'lectura') k;
  return jsonb_build_object(
    'empresa_id', v_empresa,
    'filas', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'persona', i.persona, 'id', i.id, 'dia', i.dia, 'sobre', i.sobre, 'yo', i.persona = v_persona,
        'votos', (select count(*) from x100_masters.impacto_votos v
                  where v.empresa = i.empresa and v.autor = i.persona and v.id = i.id
                    and not x100_masters.impacto_mismo(i.empresa, i.persona, v.votante)),
        'voto_mio', exists (select 1 from x100_masters.impacto_votos v
                  where v.empresa = i.empresa and v.autor = i.persona and v.id = i.id and v.votante = v_persona
                    and not x100_masters.impacto_mismo(i.empresa, i.persona, v_persona)))
        order by i.dia desc, i.persona, i.id), '[]'::jsonb)
      from x100_masters.impactos i
      where i.empresa = v_empresa and i.dia >= current_date - 180));
end;
$$;

create or replace function public.x100_masters_impacto_confirma(p_llave text, p_persona text, p_id text, p_si boolean, p_sobre text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.impacto_quien(p_llave, 'envio') k;
  if coalesce(p_persona, '') !~ '^[0-9a-f]{64}$' then raise exception 'persona no válida'; end if;
  if coalesce(p_id, '') !~ '^[0-9a-f]{16}$' then raise exception 'id no válido'; end if;
  if p_si is null then raise exception 'respuesta no válida'; end if;
  if x100_masters.impacto_mismo(v_empresa, p_persona, v_persona) then raise exception 'no puedes confirmar lo tuyo'; end if;
  -- La fila se busca solo en la empresa de quien confirma; el candado evita confirmar mientras cambia.
  perform 1 from x100_masters.impactos i where i.empresa = v_empresa and i.persona = p_persona and i.id = p_id for share;
  if not found then raise exception 'ese resultado no existe en tu empresa'; end if;
  -- Se confirma la versión que la persona vio: si el autor la cambió entre la lista y el clic, no cuenta.
  if p_si and not exists (select 1 from x100_masters.impactos i where i.empresa = v_empresa and i.persona = p_persona and i.id = p_id and i.sobre = p_sobre) then
    raise exception 'ese resultado cambió: vuelve a abrirlo';
  end if;
  if p_si then
    insert into x100_masters.impacto_votos (empresa, autor, id, votante) values (v_empresa, p_persona, p_id, v_persona) on conflict do nothing;
  else
    delete from x100_masters.impacto_votos v where v.empresa = v_empresa and v.autor = p_persona and v.id = p_id and v.votante = v_persona;
  end if;
  return jsonb_build_object('confirmado', p_si);
end;
$$;

-- ─── Permisos ─────────────────────────────────────────────────────────────────────────────────────────────────

revoke all on function x100_masters.impacto_quien(text, text) from public;
revoke all on function x100_masters.impacto_mismo(uuid, text, text) from public;
revoke all on function public.x100_masters_impacto_publica(text, text, text, text) from public;
revoke all on function public.x100_masters_impacto_retira(text, text) from public;
revoke all on function public.x100_masters_impacto_lista(text) from public;
revoke all on function public.x100_masters_impacto_confirma(text, text, text, boolean, text) from public;
grant execute on function public.x100_masters_impacto_publica(text, text, text, text) to anon, authenticated;
grant execute on function public.x100_masters_impacto_retira(text, text) to anon, authenticated;
grant execute on function public.x100_masters_impacto_lista(text) to anon, authenticated;
grant execute on function public.x100_masters_impacto_confirma(text, text, text, boolean, text) to anon, authenticated;

commit;

-- ─── Para deshacer (transacción aparte; borra los resultados publicados) ──────────────────────────────────────────
-- begin;
-- drop function if exists public.x100_masters_impacto_publica(text, text, text, text);
-- drop function if exists public.x100_masters_impacto_retira(text, text);
-- drop function if exists public.x100_masters_impacto_lista(text);
-- drop function if exists public.x100_masters_impacto_confirma(text, text, text, boolean, text);
-- drop function if exists x100_masters.impacto_quien(text, text);
-- drop function if exists x100_masters.impacto_mismo(uuid, text, text);
-- drop table if exists x100_masters.impacto_votos, x100_masters.impactos;
-- commit;
