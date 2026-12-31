-- 0018 · x100-masters: un envío que sabe menos no borra uno completo. Cambia solo x100_masters_envia (0015).
-- NO APLICADA. Se aplica solo con el OK del dueño. No depende de 0016 ni de 0017. Prueba local: scripts/x100_e2e_pasado.mts (pglite).
--
-- El fallo: al registrarse otra vez (equipo nuevo, reinstalación, otra llave), el mod reenvía hasta 59 días pasados solo con nombre y puntaje.
-- El servidor guarda un sobre por persona y día, así que cada uno borraba las métricas, las áreas y los días del sobre completo.
-- Las versiones ya instaladas lo siguen haciendo: por eso la protección va aquí.
--
-- Qué cambia: un sobre guardado con la parte de admins no se reemplaza por uno sin ella, sea del día que sea: el envío del día siempre la trae,
-- solo el reenvío de días pasados no. En Comunidad ningún sobre la trae: ahí, en un día de hace dos o más, no se reemplaza cuando la copia de
-- 100x del nuevo mide menos de 70 % de la guardada. Hoy y ayer quedan fuera de esa medida: «hoy» de la persona puede ser «ayer» en UTC.
-- La respuesta no cambia: el mod da el sobre por entregado y no insiste.
-- Lo que ya se borró no vuelve.

begin;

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
      copia_100x = excluded.copia_100x, aporte_100x = excluded.aporte_100x
    -- 0018: un día pasado que llega solo con el puntaje no pisa el sobre completo que ya está.
    where not (
      (excluded.cifrado_admin is null and sobres.cifrado_admin is not null)
      or (v_dia < current_date - 1 and octet_length(coalesce(excluded.copia_100x, '')) * 10 < octet_length(coalesce(sobres.copia_100x, '')) * 7));
    v_n := v_n + 1;
  end loop;

  return jsonb_build_object('guardados', v_n);
end;
$$;
revoke all on function public.x100_masters_envia(text, jsonb) from public;
grant execute on function public.x100_masters_envia(text, jsonb) to anon, authenticated;

commit;

-- Para deshacer: vuelve a correr x100_masters_envia de 0015.
