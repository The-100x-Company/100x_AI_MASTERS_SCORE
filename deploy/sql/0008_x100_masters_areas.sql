-- 0008 · Áreas de negocio (hilo D). NO APLICADA: la base es producción; la aplica quien integra, ANTES de publicar
-- el mod que manda el esquema /4 (un /4 rechazado es un 4xx y el mod lo da por entregado: se perdería).
-- · envios.areas jsonb: solo puntajes ({v, listo, perfil, fuertes, a: {área: [hace, apto]}, s: {subárea: [hace, apto]}, frases}).
--   Nunca frases ni evidencia: esas se quedan en la computadora de la persona.
-- · ingest acepta x100-masters/4 (= /3 + areas); /2 y /3 siguen igual.
-- · equipo devuelve `areas` de cada persona a todos (columna «Área» del ranking, idéntica para todos).
-- Base: ingest de 0004 y equipo de 0006. Si 0007 (hilo C) cambia alguna de las dos, fusionar: lo de 0008 son las
-- líneas marcadas «-- 0008».

alter table x100_masters.envios add column if not exists areas jsonb;

create or replace function public.x100_masters_ingest(paquete jsonb)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_esquema text := paquete->>'esquema';
  v_correo text;
  v_llave text;
  v_persona text;
  v_nombre text;
  v_dominio text;
  v_empresa uuid;
  v_id text;
  v_areas jsonb; -- 0008
begin
  if octet_length(paquete::text) > 200000 then raise exception 'paquete demasiado grande'; end if;

  if v_esquema = 'x100-masters/2' then
    -- Mods 0.3.x y 0.4.0: el correo llega en claro; se convierte aquí y no se guarda.
    v_correo := lower(trim(paquete->>'correo'));
    if coalesce(v_correo, '') !~ '^[^@\s]+@[^@\s]+$' then raise exception 'correo no válido'; end if;
    v_dominio := split_part(v_correo, '@', 2);
    select e.id into v_empresa from x100_masters.empresas e
    where e.organizacion = paquete->>'organizacion' and v_dominio = any(e.dominios);
    if v_empresa is null then raise exception 'empresa no registrada'; end if;
    v_persona := encode(extensions.digest('x100-masters:' || v_correo, 'sha256'), 'hex');
    v_nombre := x100_masters.nombre_corto(split_part(v_correo, '@', 1));
  elsif v_esquema in ('x100-masters/3', 'x100-masters/4') then -- 0008: /4 = /3 + areas
    v_llave := encode(extensions.digest(coalesce(paquete->>'llave', ''), 'sha256'), 'hex');
    select l.persona, l.empresa into v_persona, v_empresa from x100_masters.llaves l where l.llave = v_llave and not l.revocada;
    if v_persona is null or v_persona is distinct from paquete->>'persona' then raise exception 'llave no válida'; end if;
    v_dominio := lower(trim(paquete->>'dominio'));
    if not exists (select 1 from x100_masters.empresas e where e.id = v_empresa and v_dominio = any(e.dominios)) then
      raise exception 'dominio no permitido';
    end if;
    v_nombre := left(trim(regexp_replace(coalesce(paquete->>'nombre', ''), '[^[:alpha:] .''-]', '', 'g')), 60);
    if v_nombre = '' then v_nombre := 'Sin nombre'; end if;
    update x100_masters.llaves set usada = now() where llave = v_llave;
  else
    raise exception 'esquema no soportado';
  end if;

  if (select count(*) from x100_masters.envios e where e.persona = v_persona and e.recibido > now() - interval '10 minutes') >= 30 then
    raise exception 'demasiados envíos';
  end if;

  -- 0008: only the expected shape and size; anything else is dropped, never refused (the rest of the package counts).
  if v_esquema = 'x100-masters/4' and jsonb_typeof(paquete->'areas') = 'object'
     and jsonb_typeof(paquete->'areas'->'a') = 'object' and jsonb_typeof(paquete->'areas'->'s') = 'object'
     and octet_length((paquete->'areas')::text) <= 8000 then
    v_areas := jsonb_build_object(
      'v', left(coalesce(paquete->'areas'->>'v', ''), 12),
      'listo', coalesce(paquete->'areas'->>'listo' = 'true', false),
      'perfil', case when paquete->'areas'->>'perfil' in ('especialista', 'generalista', 'en formación') then paquete->'areas'->>'perfil' else 'en formación' end,
      'fuertes', case when jsonb_typeof(paquete->'areas'->'fuertes') = 'array' then paquete->'areas'->'fuertes' else '[]'::jsonb end,
      'a', paquete->'areas'->'a',
      's', paquete->'areas'->'s',
      'frases', case when jsonb_typeof(paquete->'areas'->'frases') = 'number' then least(round((paquete->'areas'->>'frases')::numeric), 1000000)::integer else 0 end);
  end if;

  insert into x100_masters.envios (persona, nombre, empresa, dominio, rol, licencia, consumo, talento, areas, organizacion, superficie, disparador, version, puntaje, nivel, categorias, uso, resumen, enviado, paquete)
  values (
    v_persona, v_nombre, v_empresa, v_dominio,
    case when paquete->>'rol' in ('owner', 'primary_owner', 'admin', 'user', 'membership_admin') then paquete->>'rol' end,
    case when paquete->>'licencia' in ('premium', 'estandar') then paquete->>'licencia' end,
    case when jsonb_typeof(paquete->'consumo') = 'object' then paquete->'consumo' end,
    case when jsonb_typeof(paquete->'talento') = 'object' then paquete->'talento' end,
    v_areas, -- 0008
    paquete->>'organizacion', paquete->>'superficie', paquete->>'disparador', paquete->>'version',
    (paquete->>'puntaje')::integer, paquete->>'nivel', coalesce(paquete->'categorias', '{}'::jsonb), coalesce(paquete->'uso', '{}'::jsonb),
    paquete->>'resumen', coalesce((paquete->>'enviado')::timestamptz, now()), paquete - 'correo' - 'llave' - 'consumo' - 'areas' -- 0008: areas lives in its column
  )
  returning id into v_id;

  insert into x100_masters.metricas (envio_id, metrica, categoria, nivel, valor, evaluador, modelo, evaluado)
  select v_id, m->>'id', m->>'categoria', (m->>'nivel')::integer, (m->>'valor')::numeric, m->>'evaluador', m->>'modelo', (m->>'evaluado')::timestamptz
  from jsonb_array_elements(coalesce(paquete->'metricas', '[]'::jsonb)) m;

  insert into x100_masters.recomendaciones (envio_id, orden, categoria, texto, evaluador, modelo, evaluado)
  select v_id, (r.ord)::integer, r.value->>'categoria', r.value->>'texto', r.value->>'evaluador', r.value->>'modelo', (r.value->>'evaluado')::timestamptz
  from jsonb_array_elements(coalesce(paquete->'recomendaciones', '[]'::jsonb)) with ordinality as r(value, ord);

  return v_id;
end;
$$;

create or replace function public.x100_masters_equipo(p_llave text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_llave text := encode(extensions.digest(coalesce(p_llave, ''), 'sha256'), 'hex');
  v_persona text;
  v_empresa uuid;
  v_usos integer;
  v_ventana timestamptz;
  v_nombre text;
  v_admin boolean;
  v_out jsonb;
begin
  select l.persona, l.empresa, l.usos, l.ventana into v_persona, v_empresa, v_usos, v_ventana
  from x100_masters.llaves l where l.llave = v_llave and not l.revocada;
  if v_persona is null then raise exception 'llave no válida'; end if;
  if v_ventana > now() - interval '1 hour' and v_usos >= 120 then raise exception 'demasiadas consultas'; end if;
  update x100_masters.llaves set
    usos = case when ventana > now() - interval '1 hour' then usos + 1 else 1 end,
    ventana = case when ventana > now() - interval '1 hour' then ventana else now() end,
    usada = now()
  where llave = v_llave;
  select e.nombre into v_nombre from x100_masters.empresas e where e.id = v_empresa;
  select coalesce(e.rol in ('owner', 'primary_owner', 'admin'), false) into v_admin
  from x100_masters.envios e where e.persona = v_persona and e.empresa = v_empresa and e.rol is not null order by e.recibido desc limit 1;
  v_admin := coalesce(v_admin, false);

  with ultimo as (
    select distinct on (e.persona) e.persona, e.nombre, e.puntaje, e.nivel, e.categorias, e.paquete, e.enviado, e.licencia, e.talento, e.consumo,
      e.areas -- 0008
    from x100_masters.envios e
    where e.empresa = v_empresa and e.disparador <> 'prueba'
    order by e.persona, e.enviado desc
  ), met as (
    select u.persona, u.nombre, m->>'id' id, (m->>'nivel')::numeric nivel,
      coalesce((m->>'potencial')::numeric, (m->>'nivel')::numeric) potencial
    from ultimo u, jsonb_array_elements(coalesce(u.paquete->'metricas', '[]'::jsonb)) m
    where m->>'nivel' is not null
  ), detalle as (
    select persona, jsonb_object_agg(id, jsonb_build_array(nivel, potencial)) d from met group by persona
  ), por_metrica as (
    select id, round(avg(nivel), 1) media,
      (array_agg(nombre order by potencial desc, nivel desc))[1] master,
      max(potencial) master_nivel
    from met group by id
  ), por_categoria as (
    select c.cat, round(avg((u.categorias->>c.cat)::numeric)) media,
      (array_agg(u.nombre order by coalesce((u.paquete->'potencial'->'categorias'->>c.cat)::numeric, (u.categorias->>c.cat)::numeric) desc nulls last))[1] master,
      max(coalesce((u.paquete->'potencial'->'categorias'->>c.cat)::numeric, (u.categorias->>c.cat)::numeric)) master_nivel
    from ultimo u cross join (values ('herramienta'), ('estructura'), ('sistema'), ('valor')) c(cat)
    where u.categorias->>c.cat is not null
    group by c.cat
  )
  select jsonb_build_object(
    'empresa', v_nombre,
    'ranking', 'Ranking ' || v_nombre,
    'admin', v_admin,
    'corte', now(),
    'personas', (select coalesce(jsonb_agg(jsonb_build_object(
        'nombre', u.nombre, 'puntaje', u.puntaje, 'nivel', u.nivel, 'categorias', u.categorias,
        'potencial', u.paquete->'potencial', 'dias', coalesce((u.paquete->'uso'->>'dias_promedio')::int, 0),
        'yo', u.persona = v_persona, 'metricas', coalesce(d.d, '{}'::jsonb), 'licencia', u.licencia, 'talento', u.talento,
        'areas', u.areas) -- 0008
        || case when v_admin then jsonb_build_object('resumen', u.paquete->>'resumen',
             'consumo', u.consumo,
             'recomendaciones', (select coalesce(jsonb_agg(jsonb_build_object('categoria', r->>'categoria', 'texto', r->>'texto')), '[]'::jsonb) from jsonb_array_elements(coalesce(u.paquete->'recomendaciones', '[]'::jsonb)) r))
           else '{}'::jsonb end
        order by coalesce((u.paquete->'potencial'->>'puntaje')::int, u.puntaje) desc, u.puntaje desc), '[]'::jsonb)
      from ultimo u left join detalle d using (persona)),
    'metricas', (select coalesce(jsonb_object_agg(id, jsonb_build_object('media', media, 'master', master, 'master_nivel', master_nivel)), '{}'::jsonb) from por_metrica),
    'categorias', (select coalesce(jsonb_object_agg(cat, jsonb_build_object('media', media, 'master', master, 'master_nivel', master_nivel)), '{}'::jsonb) from por_categoria)
  ) into v_out;

  return v_out;
end;
$$;

revoke all on function public.x100_masters_ingest(jsonb) from public;
revoke all on function public.x100_masters_equipo(text) from public;
grant execute on function public.x100_masters_ingest(jsonb) to anon, authenticated;
grant execute on function public.x100_masters_equipo(text) to anon, authenticated;
