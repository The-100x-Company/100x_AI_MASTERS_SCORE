-- 0017 · x100-masters: el pasado que el servidor ya guarda, para «Evolución». Aditiva sobre 0015; no depende de 0016.
-- NO APLICADA. Se aplica solo con el OK del dueño. Prueba local: scripts/x100_e2e_pasado.mts (pglite).
--
-- Qué hace:
--   · Dos lecturas nuevas. No crea tablas, no cambia filas ni toca las funciones que ya existen.
--   · x100_masters_pasado: los sobres de la empresa del token, uno por persona y semana, de los últimos 60 días. Los mismos campos y la
--     misma regla de quién ve qué que x100_masters_equipo2: en «Comunidad» cada quien solo ve lo suyo. Nunca entrega cifrado_admin.
--   · x100_masters_global_pasado: lo mismo con la copia de 100x, con el secreto interno y los niveles de x100_masters_global (0015).
--   · Todo sigue sellado: el servidor no lee ninguna cifra. Quien no tiene la llave no abre nada.
-- Tope: 2.000 filas, las más recientes.

begin;

create or replace function public.x100_masters_pasado(p_llave text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_persona text;
  v_empresa uuid;
  v_comunidad boolean;
begin
  select k.o_persona, k.o_empresa into v_persona, v_empresa from x100_masters.llave_valida(p_llave, 'lectura') k;
  select e.comunidad into v_comunidad from x100_masters.empresas e where e.id = v_empresa;
  return jsonb_build_object('empresa_id', v_empresa, 'filas', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'persona', u.persona, 'yo', u.persona = v_persona, 'herramienta', u.herramienta, 'dia', u.dia, 'cifrado', u.cifrado)
      order by u.dia, u.persona), '[]'::jsonb)
    from (
      select * from (
        select distinct on (s.persona, s.herramienta, (current_date - s.dia) / 7) s.persona, s.herramienta, s.dia, s.cifrado
        from x100_masters.sobres s
        where s.empresa = v_empresa and s.esquema = 'x100-masters/6' and s.cifrado is not null
          and s.dia >= current_date - 60 and (not v_comunidad or s.persona = v_persona)
        order by s.persona, s.herramienta, (current_date - s.dia) / 7, s.dia desc
      ) t order by t.dia desc limit 2000
    ) u));
end;
$$;

create or replace function public.x100_masters_global_pasado(p_llave text, p_interna text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform x100_masters.llave_interna(p_llave, p_interna);
  return jsonb_build_object('filas', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'empresa', case when e.ve_100x = 'anonimo' then null else u.empresa end,
      'nombre', case when e.ve_100x = 'anonimo' then null else e.nombre end,
      'herramienta', u.herramienta, 'dia', u.dia, 'copia_100x', u.copia_100x)
      order by u.dia desc, u.empresa), '[]'::jsonb)
    from (
      select * from (
        select distinct on (s.empresa, s.persona, s.herramienta, (current_date - s.dia) / 7) s.empresa, s.herramienta, s.dia, s.copia_100x
        from x100_masters.sobres s
        where s.copia_100x is not null and s.esquema = 'x100-masters/6' and s.dia >= current_date - 60
          and not exists (select 1 from x100_masters.retiradas r where r.empresa = s.empresa and r.persona = s.persona)
        order by s.empresa, s.persona, s.herramienta, (current_date - s.dia) / 7, s.dia desc
      ) t order by t.dia desc limit 2000
    ) u
    join x100_masters.empresas e on e.id = u.empresa
  ));
end;
$$;

revoke all on function public.x100_masters_pasado(text) from public;
revoke all on function public.x100_masters_global_pasado(text, text) from public;
grant execute on function public.x100_masters_pasado(text) to anon, authenticated;
grant execute on function public.x100_masters_global_pasado(text, text) to anon, authenticated;

commit;

-- Para deshacer:
-- begin;
-- drop function if exists public.x100_masters_pasado(text);
-- drop function if exists public.x100_masters_global_pasado(text, text);
-- commit;
