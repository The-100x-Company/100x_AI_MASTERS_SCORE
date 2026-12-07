# x100-masters 0.8.0 · Traspaso (2026-11-30, hora de México)

> Vigente: `docs/0A_HANDOVER_X100_MASTERS_090.md` (0.8.1 y 0.9.0). Este documento sigue valiendo para «dónde está todo» y «cómo se trabaja».

Para el agente que continúa sin contexto. Léelo completo antes de tocar nada. Lo que no esté verificado dice
«sin verificar». Este repo es PÚBLICO: nunca escribas aquí llaves, verificadores, correos ni hashes de personas.

## 0. Siguiente paso (en este orden)

1. Publicar el arreglo de dos organizaciones en un mismo equipo (§4.1) como 0.8.1: hoy bloquea a la cuenta de ISMO de Tomás.
2. Construir la 0.8.1 «abierta» (§5), si Tomás la confirma: es la decisión de producto pendiente más importante.
3. Portugués y francés: `docs/0A_SIGUIENTE_X100_MASTERS_IDIOMAS_PT_FR.md`.
4. Lo demás de §4, de arriba abajo.

## 1. Dónde está todo

| Qué | Dónde |
|---|---|
| Repo | `The-100x-Company/100x_AI_MASTERS_SCORE` (antes `ISM_APP_CLAUDEMODS`; la URL vieja redirige). Público |
| Clon local en BST | `C:\100x\01_APPS\ISM_APP_CLAUDEMODS` (la carpeta conserva el nombre viejo) |
| Código del mod | `plugins/x100-masters/hooks/` (`register.tsx`, `visuals.ts`, `score.ts`, `cripto.ts`, `sobres.ts`, `llaves.ts`, `i18n/`) |
| Catálogo | id `ism-mods` (no cambió). Los equipos siguen `release` |
| Publicado | `release` = `662dfde`, etiqueta `x100-masters-v0.8.0`. `main` va un commit adelante (solo docs y scripts) |
| Base | Supabase `oqhqazffrdeegqesukia`, schema `x100_masters`. ES PRODUCCIÓN. Migraciones aplicadas: 0001–0010 y 0012. `0011` NO |
| Contrato de cifrado | `docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md` (§9 = seguridad 0.8) |
| Plan de la 0.8.0 | `docs/0A_PLAN_X100_MASTERS_080.md` |
| Comentarios de Tomás | `docs/0A_CHECKLIST_X100_MASTERS.md`: pásala a CADA subagente de interfaz o un hook lo bloquea |
| Instalación | `docs/0C_…` (humano), `docs/0D_…` (agente), `J:\My Drive\0A_100X\01_CLIENTES\10 Score Prompts Instalacion\ (fuera del repo) ` (prompts por cliente), `deploy/managed-settings.*.json` |
| Secretos | Bitwarden Secrets Manager, proyecto `100x Integrations`: `X100_SCORE_KEY`, `X100_SCORE_PRIVATE`, `ISM_SCORE_KEY` |

## 2. Qué trae la 0.8.0 (publicado)

- Escala un nivel más dura; mencionar un tema no puntúa. 41 métricas, 8 áreas, 44 subáreas.
- Nivel real: 10 días en los últimos 60, 3 dentro de 15 días de calendario, se queda 180. Ventana de datos: 60 días.
- Móvil y nube por rastro local (`bridge-session`, tareas programadas, sesiones cloud lanzadas desde el equipo).
- Rankings: filtro por nivel en la URL; columnas Persona · Nivel real · Nivel momentáneo · ADN · Perfil; solo el nombre
  del rango. Perfil por expertise (`perfil.ts`): I / T / Pi / Peine / Generalista; pilar = nivel de área ≥ 3.
- Copia anónima para 100x, esquema `x100-masters/6`: nivel real, ADN y expertise por área. Sin nombre, correo, resumen,
  recomendaciones ni consumo.
- Idiomas: español e inglés (`hooks/i18n/`), detección por `language` de `~/.claude/settings.json`, luego
  `LC_ALL`/`LANG`, luego `Intl`, y español de respaldo. El portal acepta `?lang=`.
- Microinteracciones solo con `prefers-reduced-motion: no-preference`. El portal es solo oscuro, por diseño.
- Seguridad (migración 0012):
  - El alta (`registro2`) exige una prueba de la llave de empresa contra `empresas.verificadores`.
  - `global`, `aportes`, `combina` exigen además un secreto derivado de la privada de 100x (`empresas.interna_hash`).
  - Perfil combinado autenticado (sobre `c1.`); el nombre de empresa del tab 100x sale del servidor.
  - La base guarda a la persona como HMAC con la llave de empresa (`persona_k`); el sha256 del correo solo se usa
    dentro de `registro2` para `aceptados`, `admins` y `perfiles`, y no se guarda.
  - `enviado` y `recibido` se guardan al día. `herramienta` solo `claude-code`. Campos ≤ 120 kB.
  - La privada de 100x se copia de `env` a `~/.claude/x100-score-keys.json`.

## 3. Evidencia al cierre

| Punto | Resultado | Cómo repetirlo |
|---|---|---|
| Pruebas del mod | 214 pasan, 0 fallan | `<claude.exe> plugin test plugins/x100-masters` |
| Validación y catálogo | en verde | `<claude.exe> plugin validate .` y `python -I scripts/build.py --check` |
| Contrato cliente–servidor | 85 pasos OK | `node scripts/x100_e2e_local.mts` (pglite en `C:\100x\zScratch\x100-pg-prueba`; `X100_PGLITE_DIR` cambia la ruta) |
| Migración 0012 | «0012_PRUEBA: todo bien» en Postgres local | `C:\100x\zScratch\x100-pg-prueba\run.mjs` |
| Producción | alta con prueba falsa → «llave de empresa no coincide»; firmas viejas → 404 | llamadas RPC con la llave publicable, sin escribir |
| BST en 0.8.0 | 1 alta verificada y 15 sobres `/6` de 100x, todo `s1.`/`p1.` | consulta de solo lectura a `x100_masters.sobres` |
| Portal | 28 capturas es/en a 375 y 1440 px, sin errores de consola | `node scripts/x100_portal_muestra.mts --lang en --out <dir> --base <nombre>` |

`claude.exe`: el más reciente bajo `C:\Users\TomasMorenoPlese\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\claude-code\`.

Sin verificar: `/masters-llave` y el tab «100x» en el app real; la detección de idioma en el app real; TMGRAM;
los casos dorados de áreas contra Haiku real (solo deterministas); uso táctil real del portal.

## 4. Pendientes

### 4.1 Dos organizaciones en un mismo equipo (corregido en código, sin publicar: va en la 0.8.1)

Síntoma (Tomás, 2026-11-30): en la cuenta de ISMO ve su score pero no el ranking; el mod dice que la llave no es la de
su empresa. En la base no hay ninguna alta verificada de ISMO.

Causa probable, sin verificar en ese equipo: `llaves.ts` da prioridad a `~/.claude/remote-settings.json` sin comprobar
de qué organización es. Si ese archivo quedó de la cuenta de 100x, la cuenta de ISMO cifra y se registra con la llave
de 100x, y el servidor la rechaza (correcto). Hallazgo M5 de la revisión; no se corrigió.

Arreglo (reproducido con prueba en `llaves.test.tsx`, dos organizaciones, misma máquina, ambas con llave `k1`):
el servidor es quien dice si una llave no es de la empresa. Cuando `registro2` rechaza la llave que viene de Managed settings
o de `settings.json`, el mod anota su huella (`huellaDe`, nunca la llave) en la entrada de esa organización de
`x100-score-keys.json` (`ajenas`, 3 días) y la salta: la cuenta pasa a la llave de `/masters-llave`. Una llave administrada
que sí es de la empresa no se toca (sigue ganando sobre la del equipo, como antes). Se descartó anotar «de qué organización
es» la llave administrada: nadie sabe de quién es el archivo y rompería a quien usa un plan personal con dominio de la empresa.
También: el registro único y la espera de 2 minutos ahora van por persona **y bytes de la llave**, no por su id (dos empresas
tienen ambas `k1`), y `/masters-llave` compara por huella, no por id.

Mientras tanto: en la cuenta de ISMO, sesión nueva, `/masters-llave <valor de ISM_SCORE_KEY>`, luego `/clear`.
Resultado sin verificar.

### 4.2 Producto: la llave es obligatoria (decisión pendiente de Tomás)

Hoy ninguna organización ni persona entra sin que 100x cargue su verificador. Tomás quiere adopción orgánica: ver §5.

### 4.3 Operación

- ISMO: pegar `deploy/managed-settings.ismo.json` en claude.ai de ISMO con la llave de `ISM_SCORE_KEY`. Su verificador
  ya está cargado. Quedan 4 filas `/5` de ISMO que ya no se muestran.
- dos empresas cliente: no existen en `x100_masters.empresas`. Se dan de alta cuando llegue su mensaje de alta con
  dominio y verificador (`insert` en `empresas` con `dominios` y `verificadores`).
- una persona de ISMO y una persona de 100x: prompts en `J:\My Drive\0A_100X\01_CLIENTES\10 Score Prompts Instalacion\ (fuera del repo) 04_…` y `05_…`. Si su correo no es del
  dominio, van a `aceptados` por sha256 y repiten `/masters-llave`.
- Quitar `X100_SCORE_PRIVATE` del `env` de Managed settings y de `settings.json` de 100x (ya vive en
  `x100-score-keys.json`).
- TMGRAM: reiniciar el app para que tome la 0.8.0.
- Copiar `J:\My Drive\0A_100X\01_CLIENTES\10 Score Prompts Instalacion\ (fuera del repo) ` y los JSON a Drive (`J:\My Drive`): `J:` no estaba montada en BST.
- Borrados que solo corre Tomás, con confirmación: limpieza comentada al final de `deploy/sql/0012_…` (filas con persona
  en claro) y `0011` (histórico en claro de ISMO, 1 324 envíos).
- Tarea programada `x100-masters-080-corrida`: quedó pausada; ya no hace falta.
- Worktrees de agentes en `.claude/worktrees/`: ya fusionados; se pueden quitar.

### 4.4 Hallazgos de la revisión que quedaron abiertos

- `X100_SCORE_KEY` sigue viajando en `env` (decisión de diseño: Managed settings). Cualquier subproceso del equipo la lee.
- Un empleado obtiene `cifrado_admin` declarando `p_rol='owner'`: es higiene, no barrera (todos tienen la misma llave).
- Un `c1.` sellado por un tercero pasa `combina` en el servidor; solo la instalación lo ignora.
- Rotar la llave cambia `persona_k`: cada persona sale duplicada hasta que las filas viejas envejecen (60 días).
- La línea `/masters-llave k1…` queda en claro en `~/.claude/projects/*.jsonl`.
- El tab 100x escribe a disco los `.g*.js` con las copias abiertas.
- `construyeGlobal` descifra en el render del Pane: con muchas filas puede frenar.
- `admins`, `aceptados` y `perfiles` siguen por sha256 del correo sin llave, y su efecto se fija en el alta.

### 4.5 Interfaz (0.8.1, rama `worktree-agent-a3b633af62994ebc3`, sin publicar)

- Hecho: a 1440 px (y desde 1280) las 5 columnas por defecto caben sin desplazar: `#` 48 px, Persona 240 px, y el texto de Perfil
  envuelve en su celda (máx. 195 px). Medido con Playwright: holgura de 27 a 51 px con el nombre de rango más largo. Con más columnas
  elegidas la tabla sigue sin barra: íconos en los bordes que al hover desplazan, `#` y Persona fijas (ítem 9 de la checklist).
- Hecho: a 375 px las celdas de nivel envuelven (`white-space:normal`, ancho 120–123 px: lo que queda sin tapar por el ícono del borde),
  así «Elon Musk viene por ti» / «John Connor is coming for you» se leen completos en 2 líneas; la etiqueta («crack», «Tú») pasa
  a su propia línea. Probado también con el nombre más largo inyectado en es y en.
- Hecho a medias: el resumen y las recomendaciones **siguen en el idioma en que se generaron**, pero el portal ya lo dice. Cada
  persona (solo admins) trae `lg` (`['es']`, `['en']`: el idioma detectado, nunca el texto) y la hoja, propia o ajena, y la lista
  «Cómo subir» de «Mi nivel» muestran «Escrito en español, el idioma en que se generó» (y, en la propia, que la próxima revisión
  diaria lo escribe en el idioma vigente: `instruccionDiaria()` ya pide el idioma). La detección es una cuenta de palabras vacías
  por idioma (`hooks/i18n/texto.ts`, una lista por idioma registrado; con menos de 2 aciertos o sin ventaja clara no avisa).
  **No resuelto, con razón:** regenerar al cambiar de idioma. Exige guardar el idioma junto a `summary` y `recs` en el store y
  disparar `evaluateDaily` al cambiar el ajuste, y eso vive en `register.tsx` y `score.ts` (sin tocar en este trabajo). Mientras
  tanto el texto se renueva solo con la revisión diaria (Sonnet, una vez al día) o con la siguiente ventana de Haiku. Con un `lang`
  guardado desde el origen se puede quitar la heurística: `idiomaDeTexto` queda como respaldo para lo ya guardado.
- Hecho: el fixture (`portal.fixture.ts`) trae el resumen y las recomendaciones en español e inglés (`syntheticTeam(size, admin, me, lang)`,
  por defecto el idioma vigente); el script `x100_portal_muestra.mts` pasa `--lang` y ahora acepta `--admin 0` (vista de miembro)
  y `--summary-lang <id>` (texto generado en otro idioma, para ver el aviso).
- Sin verificar: uso táctil real y navegadores distintos de Chromium (`text-wrap:balance` cae a envoltura normal si no se soporta).

### 4.6 Calibración

- Los cortes de texto (×1,3) y los de las 3 subáreas nuevas no pasaron por la mesa de asesores
  (`docs/0B_LINEA_BASE_X100_MASTERS.md` §9).
- Al actualizar, cada equipo relee sus 60 días con Haiku una vez (barrido `v4-0.8`).

## 5. Propuesta 0.8.1 «abierta» (sin aprobar)

Objetivo de Tomás: que cualquiera se sume sin código y sin pasar por 100x, para medir adopción orgánica.

- Persona sola: instala y funciona. El mod genera su llave en el equipo, ve su propio score y 100x recibe la copia
  anónima. Sin ranking de equipo.
- Organización: alta de autoservicio. El primer admin genera la llave, el mod registra dominio y verificador, y reparte
  la llave. La llave solo hace falta para el ranking del equipo.
- Riesgo a decidir: registrar el dominio de una empresa ajena. Propuesta: esas altas quedan «por confirmar» hasta que
  100x las aprueba; mientras tanto la persona usa su score.
- Toca: `registro2` (alta sin empresa previa), una empresa «comunidad» o empresas autocreadas, `llaves.ts` (llave
  generada sin RNG seguro: el motor no tiene; hoy la genera el admin fuera del motor), docs 0C/0D y README.
- Estimación: ~3 h agente. Requiere migración nueva y aprobación de Tomás para aplicarla.

## 6. Cómo se trabaja aquí

- Publicar: subir `version` en `plugins/x100-masters/.claude-plugin/plugin.json` y `VERSION` en `register.tsx`,
  commit en `main`, `scripts\0A_PUBLICAR.ps1 -Mod x100-masters`. Sin versión nueva nadie se actualiza.
- Migraciones: solo aditivas. El conector de Supabase rechaza `apply_migration` y los `DELETE`: el SQL se le deja a
  Tomás en un archivo y él lo corre en el SQL Editor. Las consultas de solo lectura sí pasan.
- Orden al cambiar el contrato: migración primero, publicación inmediatamente después. Entre una y otra los equipos
  viejos dejan de enviar.
- Verificadores: `node scripts/x100_verificadores.mjs` con `K` (y `PRIV`) en variables de entorno; imprime solo los
  derivados. Nunca al repo.
- El motor del mod no tiene Node, Web Crypto ni RNG seguro; `$` solo llega a `function` declaradas.
- Los archivos usan CRLF. Un agente que los reescribe a LF rompe el merge: `git merge -Xrenormalize
  -Xignore-space-at-eol`.
- Las pruebas fijan el idioma con `mock.env(on, { LC_ALL: 'es_MX.UTF-8' })`; sin eso fallan en un equipo en inglés.
- Subagentes en paralelo solo si no tocan los mismos archivos: `register.tsx`, `visuals.ts` y `score.ts` son cuellos
  de botella.
- Interfaz: nada está «listo» sin capturas a 375 y 1440 px miradas una por una.
