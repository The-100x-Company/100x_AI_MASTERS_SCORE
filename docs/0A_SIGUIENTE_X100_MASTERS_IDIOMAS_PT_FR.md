# Siguiente paso de x100-masters: idiomas PT y FR

## Siguiente paso

1. Lee este documento completo y los dos anti-slop (ver abajo); no toques código antes.
2. Crea la rama `feat/x100-masters-idiomas-pt-fr` desde la rama que ya lleve ES y EN (compruébalo: debe existir `plugins/x100-masters/hooks/i18n/en.ts`; si `main` aún no lo trae, parte de la rama de la 0.8.0).
3. Copia `hooks/i18n/en/`, `en.ts` y `contenido/*.en.ts` a `pt` y a `fr` y tradúcelos (sección 2, pasos 1 a 3), uno por lengua, con el glosario de la sección 5 llenado primero.
4. Registra cada lengua en `hooks/i18n/index.ts` (una línea en `LENGUAS` y otra en `CONTENIDOS`) y corre `plugin test`, `plugin validate` y `build.py --check`.
5. Cierra con el portal de muestra en `pt` y `fr` abierto en un navegador (criterio de la sección 3) y devuelve los README de la raíz a «cuatro idiomas» (sección 2, paso 9).

Documento de traspaso para un agente SIN contexto. La 0.8.0 sale en español e inglés (decisión de Tomás: PT y FR no entran). Este documento deja todo lo necesario para terminar portugués y francés después. Léelo completo antes de tocar código.

Sin contexto previo, esto es lo que necesitas saber: AI Score (plugin `x100-masters`) es un mod de Claude Code que mide qué tan bien usa Claude cada persona (41 métricas, 8 áreas de negocio con 44 subáreas, ADN de talento, nivel real y nivel momentáneo) y lo muestra en un panel y en un portal HTML. Toda cadena que la persona lee vive en un diccionario por idioma; el código no tiene español incrustado fuera de él. Hoy hay dos diccionarios completos (ES, fuente y respaldo; EN). Tu trabajo es agregar dos más.

Repo: `C:\100x\01_APPS\ISM_APP_CLAUDEMODS`, mod `plugins/x100-masters/`. Antes de escribir cualquier cosa lee `docs/0A_CHECKLIST_X100_MASTERS.md` (lo que Tomás pidió para la pantalla; no se rompe) y los anti-slop de `C:\100x\0C_BRAIN\01_GUSTO\` (ANTI_SLOP_TEXTO.md y ANTI_SLOP_VOZ.md). Estándar de nombres: `C:\100x\0A_ENV\06 Estandares\0A Estandar Nomenclatura Global.md`.

## 1. Estado: qué quedó hecho en ES y EN

### 1.1 Archivos de `plugins/x100-masters/hooks/i18n/`

| Archivo | Qué contiene | Tamaño |
|---|---|---|
| `tipos.ts` | `Idioma = 'es' \| 'en' \| 'pt' \| 'fr'`, `IDIOMAS`, el tipo `Textos` (= `typeof es`: la forma la fija el español, el compilador exige las mismas claves en cada idioma) y el tipo `Contenido` (contenido largo por id) | tipos |
| `index.ts` | Registro `LENGUAS` (`{ es, en }`) y `CONTENIDOS` (`{ es: contenidoEs, en: contenidoEn }`), `registrados()`, `esIdioma()`, `detectaIdioma(señales)` (puro), `idiomaDeSenal()`, el idioma vigente (`idiomaActual`, `fijaIdioma`, `conIdioma`), `t()`, `c()`, `fmt()` (marcadores `{x}`), `numero()`, `fecha()`, `localeDe()`, `nombreParaModelo()` | código |
| `deteccion.ts` | `leeIdioma($)`: lee las señales en el motor (el único sitio con efectos) y llama a `detectaIdioma` | código |
| `nivel.ts` | `nivelNombre()` y `nivelEtiqueta()`: el nombre de rango en el idioma vigente | código |
| `es.ts`, `en.ts` | Componen el diccionario de interfaz desde los módulos `es/*.ts` y `en/*.ts` | composición |
| `es/{comun,panel,nudge,portal,areas,global,perfil}.ts` | Diccionario de interfaz en español (fuente). 414 cadenas en total: panel 63, nudge 30, portal 266, areas 35, global 8, perfil 10, comun 2 | 414 cadenas |
| `en/*.ts` | Lo mismo en inglés, mismas claves | 414 cadenas |
| `contenido.es.ts` + `contenido/{metricas,areas,talento}.es.ts` | Contenido largo en español, DERIVADO por código de `rubric.ts`, `guide.ts`, `areas.ts`, `areas-rubric.ts`, `talent.ts`, `baseline.ts` (no se duplica ningún texto; esos archivos siguen siendo la fuente del español) | 1 314 cadenas |
| `contenido.en.ts` + `contenido/{metricas,guia,areas,talento}.en.ts` | Traducción completa al inglés del contenido largo | 1 314 cadenas |

Contenido (`Contenido`): `categorias` (4), `niveles` (10 rangos), `tiers` (5), `expertise` (7), `metricas` (41: nombre, about, unidad), `guia` (41 dimensiones: measure, how, examples), `guiaAjena` (41, tercera persona), `senioridad` (5), `areas` (8), `subareas` (44: nombre, hace, piensa, 4 anclas), `arquetipos` (11), `pares` (55).

Quién lee qué: `register.tsx` (panel Ink, banda, `/masters`, `/masters-llave`), `nudge.ts` (empujones), `visuals.ts` (portal HTML y su script, que recibe el diccionario embebido en una etiqueta `<script type="application/json" id="i18n">`), `areas-view.ts`, `global-view.ts`, `global-portal.ts`, `perfil.ts` (formas de perfil).

### 1.2 Cómo se detecta el idioma

`leeIdioma($)` (`i18n/deteccion.ts`) se llama al iniciar la sesión y fija el idioma con `fijaIdioma`. Orden de señales; la primera que dice algo decide, y un idioma sin registrar cae a español:

1. Ajuste `language` de `~/.claude/settings.json` (el idioma en que responde Claude Code: «spanish», «english», «português»…). Es la señal real más fuerte. Se lee con `$.fs.read` desde el home que deduce `homeOf($.plugin.root)`.
2. Variables de entorno `LC_ALL`, `LC_MESSAGES`, `LANG` (`$.env.get`, nombres literales). En Windows normalmente no existen. `C` y `POSIX` se ignoran.
3. `Intl.DateTimeFormat().resolvedOptions().locale` (si el motor trae `Intl`).
4. Nada de lo anterior: español.

`detectaIdioma` entiende códigos (`pt-BR`, `fr_CA.UTF-8`) y nombres (`português`, `Français`, `french`) de los cuatro idiomas aunque no estén registrados: `pt` y `fr` hoy se reconocen y caen a español hasta que se registren.

### 1.3 Cómo se fuerza en el portal (`?lang=`)

El portal HTML se genera en el idioma vigente: `<base>.html`. Por cada OTRO idioma registrado se escribe además una cáscara `<base>.<lang>.html` (generada con `conIdioma(lang, ...)`); los archivos de datos por persona son compartidos. Un script mínimo al inicio de cada página lee `?lang=xx` y, si es un idioma registrado distinto al de la página, hace `location.replace` al hermano conservando query y hash. Agregar `pt` y `fr` al registro hace que aparezcan solos sus hermanos. La prueba de 300 personas (`portal.test.ts`) garantiza que ningún archivo pase de 3,5 MB: los hermanos son solo la cáscara.

## 2. Pasos exactos para agregar `pt` y `fr`

Trabaja una lengua a la vez. Dos agentes en paralelo (uno por lengua) no chocan si respetan los archivos.

1. **Diccionario de interfaz.** Copia `hooks/i18n/en/` a `hooks/i18n/pt/` (y a `fr/`): 7 archivos (`comun, panel, nudge, portal, areas, global, perfil`). En cada uno la línea `export const <modulo>: Textos['<modulo>'] = {` ya sirve. Traduce los valores desde el INGLÉS Y el español (el español es la fuente del sentido; el inglés es la forma más simple). No cambies claves ni marcadores `{x}`.
2. **Compón.** Copia `hooks/i18n/en.ts` a `pt.ts` (`fr.ts`), cambia los imports a `./pt/...` y el nombre de la constante (`export const pt: Textos = {...}`).
3. **Contenido largo.** Copia `hooks/i18n/contenido/{metricas,guia,areas,talento}.en.ts` a `...pt.ts` (y `fr`) y `hooks/i18n/contenido.en.ts` a `contenido.pt.ts`; cambia `metricasEn`/`guiaEn`/`areasEn`/`talentoEn` por `metricasPt`… y `contenidoEn` por `contenidoPt`. Traduce (los cuatro archivos son los más largos: guía de dimensiones y arquetipos).
4. **Registra** en `hooks/i18n/index.ts`:
   - `import { pt } from './pt'` y `import { contenidoPt } from './contenido.pt'`;
   - `LENGUAS: { es, en, pt }` y `CONTENIDOS: { es: contenidoEs, en: contenidoEn, pt: contenidoPt }` (una línea por idioma en cada registro).
   `tipos.ts` ya trae `'pt' | 'fr'` en `Idioma`; no hay que tocarlo. `NOMBRE_IDIOMA`, `NOMBRE_PARA_MODELO` y `LOCALE` (`pt-BR`, `fr-FR`) ya existen.
5. **Prompts.** No se traducen los prompts a Haiku/Sonnet. Solo verifica que `nombreParaModelo()` devuelva «português» / «français» y que la instrucción final («escribe el resumen, las recomendaciones y los consejos en …») salga bien (`panel-i18n.test.tsx`, `nudge.ts`).
6. **Corre las pruebas.** `i18n.test.ts` recorre solo los idiomas registrados: al registrar `pt` ya prueba claves, marcadores, ausencia de español en el portal y existencia del hermano `tu-ai-score.pt.html`.
7. **Portal de muestra por idioma.** Desde la raíz del worktree:

   ```
   node scripts/x100_portal_muestra.mts --lang pt --out C:/100x/zScratch --base ai-score-portal-080-pt
   node scripts/x100_portal_muestra.mts --lang fr --out C:/100x/zScratch --base ai-score-portal-080-fr
   ```

   Escribe `ai-score-portal-080-<lang>.html` (más sus datos y las cáscaras hermanas). Argumentos: `--lang`, `--out` (carpeta), `--base` (nombre), `--team` (tamaño del equipo sintético, 17 por defecto). Requiere Node 24 (quita los tipos solo); el script registra un resolvedor para los imports sin extensión del mod.
8. **Las 3 verificaciones**, desde la raíz del worktree, con el `claude.exe` más reciente:

   ```
   CLAUDE=$(ls -d "C:/Users/TomasMorenoPlese/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/claude-code/"*/*/claude.exe | sort -V | tail -1)
   "$CLAUDE" plugin test plugins/x100-masters
   "$CLAUDE" plugin validate .
   python -I scripts/build.py --check
   ```

   (Hoy: `201 pass`, validate sin errores, build `--check` sin diferencias.) Ejecútalas con PowerShell oculto. Los tipos: `tsc` no viene instalado; se instala `typescript@5.9` en una carpeta de scratch y se corre contra los `.ts` del mod con `jsx: react`, `jsxFactory: h` y el `claude-code.d.ts` que escribe el skill `plugin-authoring` (la salida limpia de errores fuera de `vendor/` es la meta; hay 4 errores de tipos viejos en pruebas: `escala.test.ts(156)`, `portal100x.test.ts(19, 66)`, `ranking080.test.ts(24, 31)`).

9. **Documentos que dicen «solo español e inglés».** Al terminar, cámbialos a cuatro idiomas: la sección «Languages» / «Idiomas» / «Langues» de `README.md`, `README.es.md`, `README.pt.md` y `README.fr.md` (hoy dicen «solo español e inglés; portugués y francés próximamente»), la línea de idiomas de `plugins/x100-masters/README.md`, la primera frase de `plugins/x100-masters/hooks/i18n/0A_LEEME.md` («Hoy: español (fuente y respaldo) e inglés»), y este documento (conviértelo en historia o bórralo, con la conformidad de Tomás). Sube `version` en `plugins/x100-masters/.claude-plugin/plugin.json` y publica como dice la sección «Development» del README; sin versión nueva nadie se actualiza.
10. **Decisiones de Tomás que siguen abiertas.** El tratamiento propuesto en la sección 5 (você / vous) y el nombre de los controles de la app en PT y FR. Si no puedes preguntarle, aplica la propuesta y dilo en el informe.

## 3. Criterio de terminado (verificable)

- [ ] `i18n.test.ts` en verde con `pt` y `fr` registrados: mismas claves y mismos marcadores en `Textos` y en `Contenido`, arrays del mismo largo, ninguna cadena vacía.
- [ ] La prueba «el portal en cada otro idioma no trae español» en verde para `pt` y `fr` (compara cada cadena española del diccionario del portal contra la página de ese idioma).
- [ ] `plugin test`, `plugin validate` y `build.py --check` en verde (ver 2.8).
- [ ] El portal abierto en un navegador real en `pt` y en `fr`, sin errores de consola (se abre `ai-score-portal-080-pt.html` con el navegador de herramientas; revisar la consola y `?lang=` cambiando entre hermanos).
- [ ] Capturas a 375 px y a 1440 px, en claro y en oscuro, de «Mi nivel», «Ranking» y la pestaña «100x», en `pt` y `fr`. El portal es de tema oscuro por diseño (design system 100x); con `colorScheme` claro emulado debe verse igual de legible. Con el navegador de herramientas, `emulate` con `viewport: 375x812x2,mobile,touch` y `1440x900x1` y `colorScheme: light/dark`.
- [ ] Revisión de longitudes: ningún botón compacto, encabezado de columna ni nombre de rango se corta de forma fea (ver 4.6).
- [ ] `grep` sin acentos del español colados en `pt`/`fr` fuera de datos de ejemplo.
- [ ] El glosario de la sección 5 con las columnas PT y FR llenas y usadas igual en toda la interfaz y el contenido (un término, una traducción).
- [ ] Detección: con `language` = «português» (y «français») en `~/.claude/settings.json` el panel y el portal salen en ese idioma; con un idioma no registrado siguen cayendo a español (`i18n.test.ts` ya lo prueba con `detectaIdioma`).
- [ ] Los documentos de la sección 2, paso 9, actualizados, y la versión del plugin subida.

## 4. Aprendizajes del desarrollo ES/EN (concretos)

1. **Cadenas incrustadas en lógica y en JS dentro del HTML.** El portal es una página con un script grande dentro de `String.raw` (`PORTAL_JS` en `visuals.ts`) y otro en `areas-view.ts` (`AREAS_JS`). El navegador no puede llamar a `t()`: el servidor embebe el diccionario del idioma en el HTML (`id="i18n"`) y el script lee `T('clave')` y `fm(plantilla, {x})`. Toda cadena visible nueva va al diccionario, también las del script. Los comentarios de línea completa (`//`) de esos scripts NO viajan en el HTML (`noComments` en `visuals.ts`): si no, el español de los comentarios se colaba en la página de otro idioma.
2. **Constantes de módulo con texto.** `export const TITLE = '...'` se evalúa al importar y queda fijo en un idioma. Todas pasaron a funciones (`title()`, `realName()`, `spiderTitles()`, `areasTitle()`, `ranking100x()`…). `t()` y `c()` se llaman cuando se necesita el texto, nunca al importar.
3. **Plurales y género.** Dos claves por plural (`unaPersona`/`variasPersonas`, `unitPersonN`/…); un marcador `{n}` no resuelve «1 persona / 2 personas». Para PT/FR cuida la concordancia de género con los marcadores: `{name}`, `{areas}`, `{n}` son sustantivos o números sueltos, así que la frase completa debe leerse bien con cualquier valor. El caso más delicado es el par de talento: `portal.page.partnerLine` («Un {name} …») y `portal.page.partnerStrip` (la expresión que quita el artículo del nombre del par: en español `El|La|Los|Las`, en inglés `The`). En portugués (`O|A|Os|As`) y francés (`Le|La|Les|L'`) hay que adaptar ambas y el artículo indefinido (un/uma, un/une) según el género del nombre del par, o reformular la frase para que no dependa del género.
4. **Fechas y números con `Intl`.** Nada de `'es-MX'` escrito a mano: `numero()`, `fecha()`, `localeDe()` del módulo i18n; en el navegador, `Intl` con el locale embebido. Locales: `es-MX`, `en-US`, `pt-BR`, `fr-FR`. `<html lang>` sale del locale del idioma (por eso la prueba busca `lang="${id}` como prefijo y no `lang="en"` exacto).
5. **Lo que NO se traduce.** (a) Los prompts a Haiku/Sonnet (reglas del evaluador, `TALENT_RULES`, ejemplos dorados, prompt de áreas): siguen en español; solo se agrega al final la instrucción de escribir en el idioma de la persona (`nombreParaModelo()`). (b) Ids y claves de datos guardados o enviados, nombres de campos del sobre cifrado, parámetros de la URL (`#100x`, `orden`, `dir`, `nivel`, `persona`, `org`), clases CSS. (c) Marcas y términos propios: «AI Score», «The 100x Co», «Spiderweb Chart», «Master», «Junior», «Senior». (d) El nombre de rango guardado/enviado (`nivel` en el sobre y en la copia 100x) sigue en español (`levelLabel` de `rubric.ts`); lo que la persona lee pasa por `i18n/nivel.ts`. (e) Resumen, recomendaciones y empujones de una persona: los escribió el modelo en su idioma del momento; no se retraducen. (f) Identificadores que coinciden con una palabra española (`Generalista` como id de forma de perfil, `personas`, `organizaciones` como claves) no son texto: la prueba de fugas los exceptúa (`IDENTIFICADORES`, y descarta ocurrencias dentro de un identificador o como clave `"x":`).
6. **Longitudes.** El nombre de rango más largo («John Connor is coming for you») se corta con puntos suspensivos en la columna compacta del Ranking; los botones «Show more / Show all / Show less» caben, pero «Mostrar más»→«Afficher plus» o «Mostrar mais» pueden desbordar a 375 px: revisa 375 px con capturas. Los encabezados de columna usan la etiqueta de una sola línea; evita traducciones de dos líneas. El nombre de dimensión debe ser UNA palabra (decisión de Tomás, ronda 2026-11-27).
7. **Saltos de línea CRLF.** `register.tsx`, `visuals.ts`, `global*.ts`, `perfil.ts`, `sobres.ts`, `baseline.ts`, `icons.ts`, `prompt-text.ts`, `backfill.ts`, `portal.fixture.ts` y varios tests están en CRLF; el resto en LF. Los archivos nuevos de `i18n/` van en LF. Conserva el de cada archivo. Un script que reescribe un archivo entero puede dejarlo todo en LF (le pasó a `visuals.ts` en el desarrollo): al terminar, vuelve a CRLF los archivos que lo eran en `HEAD` (`git show HEAD:<ruta>` para comprobar) o el merge de la rama se rompe. Revisión rápida: `python -c "b=open(r'RUTA','rb').read();print(b.count(b'\r\n'),b.count(b'\n')-b.count(b'\r\n'))"`.
8. **Límites del motor del mod.** Sin DOM ni Node; `$` solo llega a funciones declaradas (`function`); sin `import()` dinámico; `$.env.get` exige nombre literal. Las cadenas con acentos escritas desde un heredoc de shell o `python -` en Windows salen con mojibake: escribe los archivos con la herramienta de archivos o con un script `.py` guardado en UTF-8 (`python -I script.py`). Cuidado con las barras invertidas en scripts de reemplazo (`\n`, `\w` dentro de una cadena Python no cruda se convierten en saltos reales: usa cadenas crudas).
9. **Trampas de las pruebas.** (a) Las pruebas existentes afirman textos en español, pero la detección toma el idioma de la máquina (`Intl`): sin fijarlo, una máquina con locale inglés rompía 8 pruebas. Se fija con `mock.env(on, { LC_ALL: 'es_MX.UTF-8' })` al inicio de la prueba (la variable gana al locale de `Intl`). Las pruebas que quieren otro idioma usan `conIdioma('en', ...)`. (b) La comparación de claves entre idiomas es sin orden (el orden de claves de un diccionario no es parte de su forma). (c) El portal ya no devuelve un solo archivo: devuelve `<base>.html`, los datos y las cáscaras hermanas; contar `files.length` ya no sirve.
10. **Bug heredado que quedó resuelto.** En `HEAD` (0.8.0 previa) cinco líneas de `visuals.ts` traían saltos de línea reales dentro de cadenas de comillas simples (`info: 'Su nivel más alto…60⏎3 de ellos…'`) dentro de `String.raw`: el script del portal daba `SyntaxError` en el navegador y el portal no arrancaba. Al llevar esas cadenas al diccionario (con `\n` escapado) desapareció. Comprobación sistemática: generar el portal y evaluar cada `<script>` con `new Function(código)` en Node.

## 5. Glosario ES → EN y notas de registro

Columnas PT y FR vacías: llénalas con consistencia (un término, una traducción, en toda la interfaz y el contenido).

### Términos del producto

| ES | EN | PT | FR |
|---|---|---|---|
| Tu AI Score / AI Score | Your AI Score / AI Score (marca: no se traduce) |  |  |
| Mi nivel | My level |  |  |
| Ranking {empresa} | Ranking {empresa} |  |  |
| Nivel real | Real level |  |  |
| Nivel momentáneo | Current level |  |  |
| ADN (ADN de talento) | DNA (talent DNA) |  |  |
| Tu superpoder | Your superpower |  |  |
| Tu kriptonita | Your kryptonite |  |  |
| compañero ideal / maestro ideal | ideal partner / ideal mentor |  |  |
| Perfil | Profile |  |  |
| Especialista en {áreas} (forma I) | Specialist in {areas} |  |  |
| T: {áreas} | T: {areas} |  |  |
| Pi: {áreas} | Pi: {areas} |  |  |
| Peine: {áreas} | Comb: {areas} |  |  |
| Generalista | Generalist |  |  |
| Áreas de negocio | Business areas |  |  |
| Ocupación | Occupation |  |  |
| Expertise | Expertise |  |  |
| Mostrar más / todo / menos | Show more / all / less |  |  |
| Master del grupo | Group Master |  |  |
| Cómo hacerlo / Ejemplo | How to do it / Example |  |  |
| Fortaleza / Siguiente salto | Strength / Next jump |  |  |

*(El inglés exacto de cada término está en `hooks/i18n/en/*.ts`; las celdas de esta tabla resumen el sentido. Cuando difieran, manda el archivo.)*

### Contenido por id (generado de los diccionarios)

### Los 10 rangos (niveles de pantalla)

| ES | EN | PT | FR |
|---|---|---|---|
| John Connor viene por ti | John Connor is coming for you |  |  |
| En prueba | On trial |  |  |
| Aprendiz | Apprentice |  |  |
| Aventurero | Adventurer |  |  |
| Talento en acción | Talent in action |  |  |
| Avanzado | Advanced |  |  |
| AI Master nivel 1 | AI Master level 1 |  |  |
| AI Architect | AI Architect |  |  |
| Transformador | Transformer |  |  |
| Elon Musk viene por ti | Elon Musk is coming for you |  |  |

### Escala de senioridad (tiers) y Expertise

| ES | EN | PT | FR |
|---|---|---|---|
| Sin evidencia | No evidence |  |  |
| Junior | Junior |  |  |
| Semi-senior | Mid-level |  |  |
| Senior | Senior |  |  |
| Referente | Reference |  |  |
| Sin evidencia | No evidence |  |  |
| Recién egresado | New graduate |  |  |
| Junior | Junior |  |  |
| Semi-senior | Mid-level |  |  |
| Senior | Senior |  |  |
| Referente | Reference |  |  |
| Doctoral | Doctoral |  |  |

### Las 4 categorías

| ES | EN | PT | FR |
|---|---|---|---|
| Uso de la herramienta | Tool usage |  |  |
| Estructuración y elaboración | Structure and elaboration |  |  |
| Sistematización y recursividad | Systematization and recursion |  |  |
| Enfoque en valor de negocio | Business value focus |  |  |

### Las 41 dimensiones (nombre de una palabra)

| ES | EN | PT | FR |
|---|---|---|---|
| Adopción (adopcion) | Adoption |  |  |
| Frecuencia (frecuencia) | Frequency |  |  |
| Jornada (jornada) | Workday |  |  |
| Profundidad (profundidad) | Depth |  |  |
| Consumo (consumo) | Consumption |  |  |
| Variedad (variedad) | Variety |  |  |
| Referencias (contexto) | References |  |  |
| Especificación (planificacion) | Specification |  |  |
| Skills (skills) | Skills |  |  |
| Conectores (conectores) | Connectors |  |  |
| Conducción (conduccion) | Steering |  |  |
| Escritorio (escritorio) | Desktop |  |  |
| Móvil (movil) | Mobile |  |  |
| Artefactos (artefactos) | Artifacts |  |  |
| Nube (nube) | Cloud |  |  |
| Delegación (delegacion) | Delegation |  |  |
| Automatización (automatizacion) | Automation |  |  |
| Comandos (comandos) | Commands |  |  |
| Sistematiza (construccion) | Systematizing |  |  |
| Memoria (memoria) | Memory |  |  |
| Objetivo (objetivo) | Goal |  |  |
| Contexto (contexto_negocio) | Context |  |  |
| Criterios (criterios) | Criteria |  |  |
| Excepciones (edge_cases) | Exceptions |  |  |
| Exploración (exploracion) | Exploration |  |  |
| Descubrimiento (descubrimiento) | Discovery |  |  |
| Verificación (verificacion) | Verification |  |  |
| Iteración (iteracion) | Iteration |  |  |
| Descomposición (descomposicion) | Breakdown |  |  |
| Precisión (precision) | Precision |  |  |
| Documentación (documentacion) | Documentation |  |  |
| SOPs (sops) | SOPs |  |  |
| Loops (loops) | Loops |  |  |
| Recursividad (recursividad) | Recursion |  |  |
| Generalización (generalizacion) | Generalization |  |  |
| KPIs (kpis) | KPIs |  |  |
| Meta (metrica_exito) | Target |  |  |
| Base (linea_base) | Baseline |  |  |
| Retorno (roi) | Return |  |  |
| Prioridad (prioridad) | Priority |  |  |
| Cierre (cierre) | Follow-through |  |  |

### Las 8 áreas madre

| ES | EN | PT | FR |
|---|---|---|---|
| Growth & Marketing | Growth & Marketing |  |  |
| Ventas y Revenue | Sales & Revenue |  |  |
| Producto y Diseño | Product & Design |  |  |
| Ingeniería, Tecnología y Data | Engineering, Technology & Data |  |  |
| Operaciones y Logística | Operations & Logistics |  |  |
| Talento y Cultura | Talent & Culture |  |  |
| Finanzas, Legal y Estrategia | Finance, Legal & Strategy |  |  |
| R&D | R&D |  |  |

### Las 44 subáreas

| ES | EN | PT | FR |
|---|---|---|---|
| Growth Hacking & Experimentación | Growth Hacking & Experimentation |  |  |
| Generación de Demanda | Demand Generation |  |  |
| Brand & Comms | Brand & Comms |  |  |
| Content & Community | Content & Community |  |  |
| Performance Marketing | Performance Marketing |  |  |
| RevOps | RevOps |  |  |
| Prospección | Prospecting |  |  |
| Closing / Cierre de Ventas | Closing / Sales Closing |  |  |
| Desarrollo de Negocios y Alianzas | Business Development & Partnerships |  |  |
| Customer Success | Customer Success |  |  |
| CX Experiencia del Cliente | CX Customer Experience |  |  |
| Gestión de Producto | Product Management |  |  |
| Product Ops | Product Ops |  |  |
| UX/UI Design | UX/UI Design |  |  |
| Diseño Gráfico y Audiovisual | Graphic & Audiovisual Design |  |  |
| Desarrollo de Software | Software Development |  |  |
| Infra Cloud & DevOps | Cloud Infrastructure & DevOps |  |  |
| Infra Física y Redes | Physical Infrastructure & Networking |  |  |
| Cyber & InfoSec | Cyber & InfoSec |  |  |
| Ciencia de Datos e IA | Data Science & AI |  |  |
| Business Intelligence & Analytics | Business Intelligence & Analytics |  |  |
| BizOps | BizOps |  |  |
| Suministro y Logística | Supply Chain & Logistics |  |  |
| Fulfillment | Fulfillment |  |  |
| Compras y Abastecimiento | Procurement & Sourcing |  |  |
| Gestión de Proyectos y PMO | Project Management & PMO |  |  |
| Calidad y Mejora Continua | Quality & Continuous Improvement |  |  |
| People Ops | People Ops |  |  |
| Adquisición de Talento | Talent Acquisition |  |  |
| Branding y Endomarketing | Employer Branding & Internal Marketing |  |  |
| Aprendizaje y Desarrollo | Learning & Development |  |  |
| Experiencia del Empleado | Employee Experience |  |  |
| FP&A | FP&A |  |  |
| Contabilidad e Impuestos | Accounting & Tax |  |  |
| Estrategia Corporativa | Corporate Strategy |  |  |
| Legal, Riesgo y Cumplimiento | Legal, Risk & Compliance |  |  |
| Relación con Inversionistas | Investor Relations |  |  |
| UXR Consumidor y Usuario | UXR Consumer & User Research |  |  |
| Mercado y Competencia | Market & Competition |  |  |
| Tecnológica y Prototipado | Technology & Prototyping |  |  |
| IA y Ciencia Aplicada | AI & Applied Science |  |  |
| Producto e Innovación | Product & Innovation |  |  |
| Nuevos Modelos de Negocio | New Business Models |  |  |
| Nuevas Fuentes de Ingresos | New Revenue Streams |  |  |

### Los 11 arquetipos (nombre y alias)

| ES | EN | PT | FR |
|---|---|---|---|
| Builder · Constructor | Builder · Maker |  |  |
| Data-Centric · Evidencia y Patrones | Data-Centric · Evidence and Patterns |  |  |
| Investigator · Explorador Profundo | Investigator · Deep Explorer |  |  |
| Governance · Guardián de Calidad | Governance · Quality Guardian |  |  |
| Architect · Sistémico | Architect · Systems Thinker |  |  |
| Planner · Orquestador | Planner · Orchestrator |  |  |
| Strategist · Visionario | Strategist · Visionary |  |  |
| Catalyst · Impulsor | Catalyst · Driver |  |  |
| Creative · Generador Divergente | Creative · Divergent Thinker |  |  |
| Connector · Empático / Traductor | Connector · Empath / Translator |  |  |
| Learner · Aprendiz Perpetuo | Learner · Perpetual Learner |  |  |

### Notas de registro para PT y FR

- **Portugués de Brasil** (`pt-BR`) y **francés de Francia** (`fr-FR`). Mismo tono que el español y el inglés: producto sobrio, frases cortas, sin relleno de IA ni muletillas; consulta `C:\100x\0C_BRAIN\01_GUSTO\ANTI_SLOP_TEXTO.md`.
- **Tratamiento.** Propuesta (a confirmar con Tomás si hay duda): portugués con «você» (el español usa tuteo y el inglés «you»: «você» es el equivalente neutro en Brasil; evita «tu» y la mezcla de ambos); francés con «vous» en toda la interfaz y el contenido (producto de trabajo, equipos de empresa). En el contenido de la guía («Cómo hacerlo»), imperativo en la misma persona de tratamiento. La tercera persona (`guiaAjena`, `them`, «Su superpoder») usa «sua/seu» y «son/sa/leur», cuidando el género; en francés evita el género gramatical de la persona cuando sea posible («la personne»).
- **Términos que se quedan:** AI Score, The 100x Co, Spiderweb Chart, Master, Junior, Senior, Skills, Loops, SOPs, KPIs. «ADN»: en portugués «DNA», en francés «ADN» (ambos existen de forma natural).
- Los nombres propios de personajes y personas reales del talento (`pares[*].fiction`, `real`) se conservan; los títulos de obras van con el título localizado oficial si existe, y si no, el original.

### Los controles reales del producto en la guía

La guía de dimensiones (`contenido/guia.*.ts`) nombra botones de la app de escritorio de Claude y comandos de Claude Code (Scheduled tasks, Remote Control, Artifacts, Connectors, Skills, `/clear`, `/compact`, Plan mode…). En inglés se usaron los nombres de la app en inglés, tomados de `hooks/guide.ts` (verificado contra la documentación oficial el 2026-11-27) SIN releer la documentación. En PT y FR usa el nombre del control EN LA APP en ese idioma si la app está localizada; si no lo puedes confirmar, deja el nombre en inglés entre comillas y anótalo.

## 6. Fuera de alcance y riesgos

Fuera de alcance de este traspaso: cambiar la lógica de puntaje, la escala 0.8, el cifrado, el servidor o las migraciones; traducir los prompts a los modelos; traducir resúmenes, recomendaciones y empujones ya generados; el README raíz y la página de GitHub (los ajusta Tomás).

Sin verificar (no pude comprobarlo en 0.8.0):

- **Qué expone de verdad el motor de Claude Code al mod.** La detección usa el ajuste `language` de `settings.json`, `LC_ALL`/`LC_MESSAGES`/`LANG` y `Intl`. En el arnés de pruebas y en esta máquina de desarrollo `Intl` devuelve `en-US` aunque la persona use Claude en español: si en el app real no hay ajuste `language` ni variables de entorno, una persona con Windows en inglés verá el mod en inglés. Falta comprobarlo con el app instalado (cambiar `language` y ver la banda y el portal).
- Que `$.env.get` no esté bloqueado por una política administrada de la organización (si lo está, el mod cae al locale de `Intl` o a español).
- El nombre del ranking de empresa llega del servidor ya armado («Ranking ISMO Motors», un dato guardado en `equipo.ts`): en una página en otro idioma sigue diciendo «Ranking». Para PT («Ranking») no cambia; para FR («Classement») requiere traducir el prefijo al mostrarlo (el diccionario ya trae `panel.ranking` = «Ranking {empresa}» para el caso sin servidor).
- El nombre de rango más largo y los botones compactos a 375 px en PT y FR (ver 4.6).
- La columna `version` de las filas del servidor (RPC del ranking 100x): `global.ts` ya la lee si existe para marcar «escala 0.8» en la evolución (`FilaGlobal.version`), pero no se comprobó que el RPC la devuelva; si no la devuelve, la evolución simplemente no marca la escala.
