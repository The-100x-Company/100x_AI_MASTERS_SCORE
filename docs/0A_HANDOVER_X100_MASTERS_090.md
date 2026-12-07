# x100-masters 0.9.0 · Traspaso (2026-11-30, hora de México)

Para el agente que continúa sin contexto. Lee también `docs/0A_HANDOVER_X100_MASTERS_080.md` (dónde está todo, cómo se trabaja: sigue
vigente), `docs/0A_CHECKLIST_X100_MASTERS.md` y `docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md` (§9 seguridad, §10 alta abierta).
Este repo es PÚBLICO: nunca llaves, verificadores, correos ni hashes de personas. Lo que no esté verificado dice «sin verificar».

## 0. Para abrir el score a cualquiera: un solo paso de Tomás

1. En el SQL Editor de Supabase (proyecto `oqhqazffrdeegqesukia`), correr `deploy/sql/0013_x100_masters_abierta.sql` completo. Es aditiva
   (no borra nada). Producción hoy: 0001–0010 y 0012 aplicadas, 0013 NO (comprobado con consulta de solo lectura).
2. Comprobar: `select proname from pg_proc where proname in ('x100_masters_registro_solo','x100_masters_alta_organizacion');` → 2 filas, y
   `select nombre, estado from x100_masters.empresas where comunidad;` → «Comunidad · activa».
3. Nada más: la 0.9.0 ya está en `release`. Los equipos la toman en su siguiente sesión (o con `/reload-plugins`) y, apenas exista 0013,
   la persona sola se registra sola. Hasta entonces la 0.9.0 se comporta como la 0.8.1 (quien no tiene llave sigue sin enviar; el
   intento a `registro_solo` falla en silencio y se reintenta cada 2 minutos).

Cada solicitud de organización nueva llega como fila `pendiente` en `x100_masters.empresas`; 100x la aprueba o rechaza a mano (consulta
y comandos al final del 0013). Mientras está pendiente, su gente usa el score personal.

## 1. Qué trae

- **0.8.1** (publicada, `release` = `2e0bc50`): una llave de Managed settings que el servidor rechaza para la organización se salta
  (3 días) y la cuenta pasa a la de `/masters-llave`. Arregla el caso de ISMO. Registro único y espera por bytes de la llave, no por id.
- **0.9.0** (publicada junto con este traspaso): alta abierta.
  - Persona sola: sin llave de empresa, o con una empresa que el servidor no conoce o tiene pendiente, el mod envía bajo la empresa
    «Comunidad» con una llave personal (`llaveSolo`, `_solo` en `x100-score-keys.json`): sobre mínimo sin nombre ni resumen, y la copia
    anónima para 100x. Sin ranking. Un miembro con la llave rechazada NO pasa a la comunidad.
  - Organización por autoservicio: `/masters-llave <llave>` de un owner, primary_owner o admin, con un dominio que no es de correo gratuito
    y que no está dado de alta, pide el alta (dominio, id de organización de Claude y verificador; nunca la llave). Queda «pendiente».
  - Interfaz (rama del agente de interfaz, fusionada): columna Perfil sin recorte a 1440 px, rangos largos legibles a 375 px, aviso del idioma
    en que se escribió el resumen, fixture con resumen en inglés.
- Pruebas: 230 del mod; e2e local con pglite 111 pasos (la sección 9 es nueva).

## 2. Decisiones que tomé donde el diseño no decía (revísalas)

- La llave personal no usa un generador seguro (el motor no lo tiene): mezcla el id de instalación de `~/.claude.json`, 48 `Math.random`, la
  hora y la carpeta. Protege solo un seudónimo; lo único que sube la persona sola es el sobre mínimo y la copia sellada para 100x.
- El servidor no puede saber si quien pide el alta de una empresa es de ella: por eso queda pendiente hasta la aprobación de 100x. Un tercero
  que pida un dominio ajeno no le quita nada a la empresa real (los dominios activos ganan) ni obtiene ranking.
- Un miembro de empresa con la llave de otra organización en Managed settings (el caso ISMO) queda como persona sola hasta pegar la suya.
- Spam: cualquiera puede registrar personas solas (120 por hora en total, 5 tokens vivos por persona). Lo que suben aparece en 100x como
  «Comunidad», sin verificar. Quien luego recibe la llave de su empresa deja de enviar a la comunidad, pero 100x puede contarlo dos veces
  durante 60 días.
- Versionado: la propuesta «abierta» que el traspaso 0.8.0 llamaba 0.8.1 salió como 0.9.0 (lleva migración y producto nuevo).

## 3. Evidencia

| Punto | Resultado | Cómo repetirlo |
|---|---|---|
| Pruebas del mod | 230 pasan, 0 fallan | `claude plugin test plugins/x100-masters` |
| Validación y catálogo | en verde | `claude plugin validate .` y `python3 -I scripts/build.py --check` |
| Contrato cliente–servidor | 111 pasos OK en pglite (0013 incluida) | `X100_PGLITE_DIR=<dir>/node_modules/@electric-sql/pglite node --experimental-strip-types scripts/x100_e2e_local.mts` |
| Interfaz | capturas a 375 y 1440 px, es y en, miradas una por una; sin errores de consola | `node scripts/x100_portal_muestra.mts --lang en --out <dir> --base <nombre>` |

Sin verificar: todo en el app real (dos cuentas, `/masters-llave`, persona sola, solicitud de organización, detección de idioma); la migración
0013 contra Postgres de producción (solo en pglite); uso táctil real; navegadores distintos de Chromium; TMGRAM.

## 4. Pendientes

### 4.1 Operación (solo Tomás o su máquina)

- Correr 0013 (§0). Después, crear la etiqueta `x100-masters-v0.8.1` y `x100-masters-v0.9.0` y sus notas de release: esta sesión no puede
  (`git push` de etiquetas y `gh release` bloqueados). `release` ya está movido.
- ISMO: pegar `deploy/managed-settings.ismo.json` en claude.ai de ISMO con la llave de `ISM_SCORE_KEY`. Mientras tanto, en la cuenta de ISMO:
  sesión nueva, `/masters-llave <valor de ISM_SCORE_KEY>`, luego `/clear` (resultado sin verificar).
- dos empresas cliente ya no necesitan alta a mano: el admin pega `/masters-llave` y llega la solicitud pendiente; solo hay que aprobarla.
- Quitar `X100_SCORE_PRIVATE` del `env` de Managed settings y de `settings.json` de 100x (ya vive en `x100-score-keys.json`).
- TMGRAM: reiniciar el app para que tome la nueva versión.
- Copiar `J:\My Drive\0A_100X\01_CLIENTES\10 Score Prompts Instalacion\ (fuera del repo) ` y los JSON a Drive (`J:\My Drive`).
- Borrados que solo corre Tomás, con confirmación: la limpieza comentada al final de `deploy/sql/0012_…` y `0011`.
- Tarea programada `x100-masters-080-corrida` y los worktrees de `.claude/worktrees/` en su máquina: ya no hacen falta.

### 4.2 Hallazgos de la revisión (aceptados por diseño; no se tocaron)

`X100_SCORE_KEY` viaja en `env`; `cifrado_admin` por rol declarado; un `c1.` de un tercero pasa `combina`; rotar la llave duplica a cada
persona 60 días; la línea `/masters-llave k1…` queda en el historial local; el tab 100x escribe a disco los `.g*.js`; `admins`, `aceptados` y
`perfiles` por sha256 del correo. (`construyeGlobal` ya está memorizado: `globalNow`.)

### 4.3 Interfaz

- El resumen y las recomendaciones ya generados siguen en el idioma en que se generaron: el portal ya lo avisa (`lg`); falta regenerarlos al
  cambiar el idioma (guardar el idioma junto al resumen en `register.tsx`/`score.ts` y disparar la revisión al cambiar el ajuste).

### 4.4 Calibración

- Los cortes de texto (×1,3) y los de las 3 subáreas nuevas no pasaron por la mesa de asesores (`docs/0B_LINEA_BASE_X100_MASTERS.md` §9).
- Al actualizar, cada equipo relee sus 60 días con Haiku una vez (barrido `v4-0.8`).

### 4.5 Fuera de este trabajo, a petición de Tomás

Portugués y francés: `docs/0A_SIGUIENTE_X100_MASTERS_IDIOMAS_PT_FR.md`.
