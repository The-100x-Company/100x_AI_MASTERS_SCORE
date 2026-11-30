-- 0011 · Borra el histórico en claro de 0.6.x.
-- NO APLICAR junto con 0010. Se aplica aparte, con confirmación explícita de Tomás, SOLO cuando todos los equipos
-- ya envían cifrado en 0.7.0 (se vio un envío cifrado real desde un equipo y `x100_masters_equipo2` devuelve filas).
-- IRREVERSIBLE: no hay copia. Si hace falta, sacar antes un respaldo (pg_dump -t x100_masters.envios ...).
--
-- Qué vacía: envios, metricas, recomendaciones (las dos últimas referencian a envios con on delete cascade, por eso
-- van en el mismo truncate, sin CASCADE). `ranking` es una VISTA sobre envios (0004): no se trunca; queda vacía sola.
-- No toca: empresas, llaves, admins, aceptados, instalaciones, perfiles, sobres, combinados.
-- Efecto en clientes viejos (0.6.x): su ranking queda vacío hasta que vuelvan a enviar; sus RPC siguen existiendo.

begin;
truncate table x100_masters.envios, x100_masters.metricas, x100_masters.recomendaciones;
commit;
