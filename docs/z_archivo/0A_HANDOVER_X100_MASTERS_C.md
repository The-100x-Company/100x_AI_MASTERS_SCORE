# Handover hilo C · Alta por dominio (x100-masters)

Estado: listo para integrar. **El SQL no está aplicado** (producción). Rama del hilo, sin merge a `main`.

## Hecho

- `deploy/sql/0007_x100_masters_alta_por_dominio.sql`, en una transacción, con bloque para deshacer al final (comentado).
  - `x100_masters.empresa_por_dominio(dominio, organizacion)`: un dominio en una sola empresa → esa; en dos → la que también coincide en organización; ninguna coincide → `null`.
  - `x100_masters_registro` usa esa función. Sin empresa responde `{"empresa": null}` (igual que antes). Límite de 60 registros por hora por empresa, intacto.
  - Mitigación: columna `origen` (`team` | `personal`; `null` si el envío no trae organización) en `envios` y `llaves`. Un disparador `before insert` en `envios` la llena sola: `ingest` no se toca. Los 826 envíos existentes se rellenan en la migración.
  - Tope propio: 20 registros por hora de origen no-team por empresa, dentro de los 60.
  - `x100_masters_origenes(p_llave)`: solo owners/admins (rol del último envío que lo declara); devuelve `[{nombre, dominio, origen, desde}]` de quienes entraron con origen personal. Cualquier otro rol recibe `[]`. El portal (hilo A) puede mostrarlo; hoy no hay UI.
- Revisión de organización en otros lados: `x100_masters_equipo` no filtra por organización (usa la empresa de la llave). `x100_masters_ingest` rama `/3` tampoco (dominio contra la empresa de la llave). Solo la rama `/2` (mods 0.3.x y 0.4.0) exige organización.
- `hooks/register.tsx`, `enroll`: ya no exige `organizationId`; exige persona y un dominio con forma válida. Una cuenta personal (otra organización, sin organización, rol vacío, otra licencia) manda `p_dominio` y se registra. La organización viaja como dato (`''` si no hay). `identity` no cambió.
- `hooks/domain.test.ts`: 3 pruebas (cuenta personal por `oauthAccount` con otra organización; sin organización; identidad del motor con otra organización). Las tres comprueban `p_dominio` en minúsculas y `p_organizacion`.
- Documentación: «Límites conocidos» de `docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md` y `_EN`: riesgo del dominio declarado por el cliente, mitigación y regla de dominios repetidos; frase del inicio actualizada.

## Pruebas

- `claude plugin test plugins/x100-masters`: 10 pasan, 0 fallan.
- `claude plugin validate plugins/x100-masters`: pasa (solo el aviso del README sobre la línea de instalación).
- `tsc` (config del motor de referencia, incluye `hooks` y `types`): sin errores.
- Lógica de `empresa_por_dominio` probada en solo lectura con datos sintéticos (7 casos: único, mayúsculas/espacios, repetido con organización de una u otra empresa, repetido sin coincidencia, organización vacía, dominio desconocido). El SQL completo **no** se ejecutó: no hay Postgres local y no se aplica en producción. Aplicarlo en una rama de Supabase o en una ventana con GO.

## Para la sesión integradora

1. Aplicar `deploy/sql/0007_x100_masters_alta_por_dominio.sql` completo (con GO de Tomás). Antes de 0.5.5 o junto con él: un cliente nuevo sin el SQL seguiría rechazado por el servidor para cuentas de otra organización; un cliente viejo con el SQL nuevo funciona igual.
2. Verificar:

```sql
-- funciones nuevas y vigentes
select proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('public', 'x100_masters') and proname in ('x100_masters_origenes', 'empresa_por_dominio', 'origen_de', 'envios_origen') order by 1;
-- registro ya no filtra por organización
select pg_get_functiondef('public.x100_masters_registro(text,text,text)'::regprocedure) like '%empresa_por_dominio%' as registro_por_dominio;
-- origen rellenado
select origen, count(*) from x100_masters.envios group by 1 order by 1;
-- resolución de dominio (devuelve el id de la empresa de ISMO con cualquier organización)
select x100_masters.empresa_por_dominio('ismomotors.com', 'organizacion-cualquiera') is not null as por_dominio,
       x100_masters.empresa_por_dominio('dominio-que-no-existe.com', null) is null as desconocido;
-- disparador activo
select tgname from pg_trigger where tgrelid = 'x100_masters.envios'::regclass and tgname = 'envios_origen';
```

   Esperado: 4 funciones, `registro_por_dominio = true`, `origen` sin filas `personal` si nadie de otra organización ha enviado aún, `por_dominio = true`, `desconocido = true`, un disparador.
3. Si el hilo D (`0008`) reemplaza `x100_masters_ingest`, partir de la versión viva: 0007 no la toca. Si reemplaza `x100_masters_equipo`, no hace falta nada de 0007.
4. Opcional, rama `/2` de `ingest` (mods ≤ 0.4.0): para que también resuelva por dominio, cambiar el `select ... where e.organizacion = paquete->>'organizacion' and v_dominio = any(e.dominios)` por `v_empresa := x100_masters.empresa_por_dominio(v_dominio, paquete->>'organizacion');`. No se hizo para no chocar con otras migraciones de `ingest`.
5. Versión: subir `VERSION` en `register.tsx` y `plugin.json` al integrar (este hilo no la cambió).

## Pendiente

- UI para admins con `x100_masters_origenes` (hilo A o ronda siguiente): lista de «Entraron con cuenta personal» con botón para revocar llave. Hoy se revisa con SQL: `select * from x100_masters.llaves where origen = 'personal' and not revocada;` y `update x100_masters.llaves set revocada = true where llave = '<hash>';`.
- Verificar el dominio de verdad (código por correo, o lista de correos autorizados por empresa) si el riesgo del dominio declarado deja de ser aceptable.
