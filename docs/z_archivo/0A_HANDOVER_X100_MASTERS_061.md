# Handover x100-masters 0.6.1 · ronda de Tomás tras ver la 0.6.0 · 2026-11-28

- Repo `C:\100x\01_APPS\ISM_APP_CLAUDEMODS` · worktree `C:\100x\01_APPS\ISM_APP_CLAUDEMODS_wt061` · rama `x100-masters-061` (sale de `main` 96ace4d).
- Sin cambio de versión, sin publicar, sin tocar `deploy/`, `scripts/`, SQL ni Managed settings. La sesión integradora sube a 0.6.1 y publica.
- Commits, en orden: 19d1b97 (5) · d11c001 (solo fin de línea CRLF → LF de `score.ts`, `rubric.ts`, `areas-view.ts`; si choca al fusionar, tomar el contenido de `main` y pasarlo a LF) · 121f2a0 (1) · 2a01b7f (3) · 9aa1c15 (2) · 5f99e40 (4) · este documento.

## Decisión para Tomás

- **Regla de «Fuerte en» (filtro de categoría y dimensión).** Hoy: nivel real ≥ anillo Senior. Recomendado mantenerla: es absoluta como los segmentos Top/Mid/Low y no cambia con el equipo. Alternativa: «su categoría / dimensión más fuerte» (cada persona cae en una sola). Se cambia solo `STRONG_FILTER.values` (`hooks/visuals.ts:398`).

## Qué cambió

| Punto | Qué | Dónde |
|---|---|---|
| 1 Escala de 10 niveles | `LEVELS`, `levelNumber`, `levelName`, `levelLabel` (nivel = min(10, floor(puntaje/10)+1)) | `hooks/rubric.ts:32-40` |
| 1 | `tierOf` / `realTierOf` mandan el nombre nuevo; la seniority (`TIERS`, `seniorityOf`, anillos, `ANCHOR_NAMES`) se queda | `hooks/score.ts:161-164` |
| 1 | Se borra `tierName` / `OLD_TIERS`. `slim` ya no transporta `nivel` ni `potencial.nivel` | `hooks/visuals.ts:420-432` |
| 1 | Héroe: «Nivel N · nombre» desde `profile.score` y `real.score` | `hooks/visuals.ts:1344-1346` |
| 1 | Página: `<script id="levels">`; JS `levelLabel` desde el número en celdas Nivel real / momentáneo y subtítulo de la hoja | `hooks/visuals.ts:565-567`, `:1574` |
| 2 Hoja completa para todos | `hasMember` sin `team.admin` | `hooks/visuals.ts:569` |
| 2 | Fila → hoja (se va la fila de detalle en línea y su CSS) | `hooks/visuals.ts:720` (`drawBody`) |
| 2 | `buddiesOf(sujeto)`: compañero y maestro ideales de MINE o de la persona; el sujeto nunca es su candidato; textos en 2.ª o 3.ª persona | `hooks/visuals.ts:1080` |
| 2 | `talentHtml` + `talentWebOf`: ADN desde `TeamTalent` {listo, par, top, puntajes} y los textos fijos de `ARCH` (ahora 10 campos, una sola vez en la página) | `hooks/visuals.ts:1164`, `:1331` (`archJson`) |
| 2 | `memberBuddies`, `memberAreas` (usa `X100_AREAS.person`, sin evidencia). Resumen y recomendaciones siguen solo para admins; «Cómo subir» cae a GUIDE | `hooks/visuals.ts:1260-1266` |
| 3 Áreas expandidas | `<details open>` y `AREAS_TOOLS` («Expandir todo», «Colapsar todo») en la sección personal, la del equipo y la hoja | `hooks/areas-view.ts:38-41` |
| 3 | `AREAS_JS` reemplaza el puente `X100_FILTERS` (sin uso): define `X100_AREAS.person/team`, un listener delegado en `document` para los botones y el observador que pone `.in` | `hooks/areas-view.ts:205` |
| 3 | `areasMeta()` (nombres, colores, bandas de seniority por subárea con los cortes vigentes) en `<script id="areas-meta">` | `hooks/areas-view.ts:278` |
| 4 Todo filtrable | Filtro «Fuerte en» categoría › dimensión (`STRONG_FILTER`, regla abajo) | `hooks/visuals.ts:398` |
| 4 | `measureValues` en el registro → `mx`: el arquetipo mide con sus 11 intensidades, no solo con sus 2 de arriba | `hooks/visuals.ts:367`, `:390`, `:430`, `:598` |
| 4 | Spiderweb del equipo: ejes Categorías / Dimensiones / Arquetipos / Áreas; clic en un eje fija esa medida (otra vez: vuelve al total) | `hooks/visuals.ts:889`, `:959` |
| 4 | Color/agrupación (`groupOf`, `groupsIn`, `paintCtl`): persona, desempeño, arquetipo, área, subárea, categoría, dimensión. Botones «Por persona / Por arquetipo / Por área» y «Por desempeño / Por arquetipo / Por área» + lista «Más colores». La leyenda del Spiderweb enciende el grupo | `hooks/visuals.ts:856`, `:1351` |
| 4 | «Las áreas de negocio del equipo» se redibuja con el alcance filtrado y recuerda qué áreas estaban cerradas | `hooks/visuals.ts:811` |
| 5 Flecha y botones | Sin `<a class="dcue" href="#team-web">`. `STEP = 10`; «Mostrar más» (+10, con el chevron animado), «Mostrar todo», «Mostrar menos» | `hooks/visuals.ts:586`, `:752` |
| Pruebas | Equipo sintético con áreas y con la forma que el servidor da a miembros (sin resumen, recomendaciones ni consumo) | `hooks/portal.fixture.ts:23`, `:88` |
| LF | `score.ts`, `rubric.ts`, `areas-view.ts` estaban en CRLF: commit aparte solo de fin de línea (d11c001) | — |

### Regla de «Fuerte en» (decisión de este hilo)

Todos tienen valor en cada categoría y dimensión, así que pertenecer necesita una regla: **nivel real ≥ anillo Senior de la línea base** (el anillo punteado de cada Spiderweb). Una categoría incluye a quien es Senior o más en ella o en alguna de sus dimensiones; una dimensión, solo en ella. No es medida (ya están en «Medir por»). Está en su ⓘ. Si Tomás prefiere otra regla (por ejemplo «su categoría más fuerte»), se cambia solo `STRONG_FILTER.values`.

## Pruebas

| Prueba | Resultado |
|---|---|
| `claude plugin test .` | 52 pasan, 0 fallan (47 antes; nuevas: niveles 10, héroe, hoja para miembros, ranking 10 en 10, familias de filtro/medida/color, «Fuerte en»; actualizadas: `integra.test.ts`, `baseline.test.ts:76/78`, `areas.test.ts`) |
| `npx -y -p typescript@5.6.3 tsc -p . --noEmit` | 0 errores |
| `claude plugin validate .` | Pasa (aviso previo del README sin línea de instalación) |
| 300 personas (`portal.test.ts`) | Todos los archivos < 3,5 MB. Generado: página 0,58 MB, datos 1,32 MB (antes 1,15 MB: `fx.fuerte` y `mx`) |
| «Medir por» en el navegador | 106 opciones = 1 + 4 + 41 + 11 + 8 + 41; 41 dimensiones = 100 % de `ALL_METRICS` |
| Filtros en el navegador (admin, 18) | Área Ingeniería 18 → 13; subárea Desarrollo de Software → 10; arquetipo Builder → 4; dimensión Criterios (Fuerte en) → 4; categoría Valor → 11. Cada uno cambia tabla, Spiderweb, campana y áreas del equipo |
| Áreas del equipo sin filtro | Texto del render JS = texto del render del servidor (1 631 caracteres, idénticos) |
| Ranking | 10 filas → «Mostrar más» 18 → «Mostrar menos» 10; el hash queda en `#ranking` |
| Sin scroll horizontal a 375 px | `scrollWidth = 375` en ranking, hoja y «Mi nivel», admin y miembro |
| 300 personas en el navegador | Medida + filtro en 158 ms; hoja de otra persona con ADN, compañeros y áreas; consola sin errores |
| Instalación personal | Sin pestañas; Expandir/Colapsar funcionan; héroe con nivel nuevo |
| Personas con datos incompletos | En la página se quitaron `metricas`, `talento`, `areas`, `fx` y `potencial` a una persona y `talento`/`areas` a otra; se recorrieron los 4 ejes, las 7 agrupaciones, 5 medidas y sus hojas: sin errores. La hoja muestra «En formación» y «Calculando», sin compañeros |
| Observador de áreas (`.in`) | Verificado **fuera del navegador integrado** (Chrome con chrome-devtools, ventana visible): la sección recibe `.in` al entrar en vista y las barras crecen (675 px). En el navegador integrado el panel estaba oculto |

## Capturas (carpeta de notas compartida, datos sintéticos)

| Vista | Archivo |
|---|---|
| Héroe de «Mi nivel» con «Nivel N · nombre» | `061_heroe_mi_nivel_niveles_nuevos.jpg` |
| Ranking con niveles nuevos y «Mostrar más / todo» (1440) | `061_admin_ranking_niveles_10_mostrar_mas.jpg` |
| Ranking tras «Mostrar todo»: 18 filas, «Mostrar menos», sigue en la pestaña | `061_admin_ranking_mostrar_todo_menos.jpg` |
| Ranking a 375 px con los botones | `061_375_admin_mostrar_mas_todo.jpg` |
| Hoja de otra persona vista por un miembro: ADN | `061_hoja_otra_persona_no_admin_adn.jpg` |
| Hoja de otra persona vista por un miembro: compañero, maestro y áreas | `061_hoja_otra_persona_no_admin_companeros_areas.jpg` |
| Hoja a 375 px con áreas expandidas y botones | `061_375_no_admin_hoja_areas_expandidas.jpg` |
| Filtro subárea Desarrollo de Software: tabla, Spiderweb y campana (10 personas) | `061_admin_filtro_subarea_software_tabla_web_campana.jpg` |
| Filtro arquetipo Builder, color por arquetipo: tabla, Spiderweb, campana y áreas (4) | `061_admin_filtro_arquetipo_builder_color_arquetipo.jpg` |
| «Fuerte en» Valor + medida ROI (dimensión), color por área en Spiderweb y campana (11) | `061_admin_fuerte_en_valor_medida_roi_campana_por_area.jpg` |
| Spiderweb del equipo con ejes de áreas y medida Ingeniería | `061_admin_spiderweb_ejes_area_medida_ingenieria.jpg` |
| Spiderweb coloreado por área (leyenda + chips) | `061_admin_spiderweb_color_por_area_chips.jpg` |
| Áreas del equipo con filtro Ingeniería (13 personas) | `061_admin_areas_equipo_filtro_ingenieria.jpg` |

El panel del navegador integrado estuvo oculto toda la sesión (la sesión no estaba abierta en ninguna ventana): ahí no corren `IntersectionObserver` ni las animaciones. Para las capturas se inyectó un estilo que pone las animaciones en 0 s y la clase `.in`; el código no cambia. El observador se verificó aparte en Chrome visible (ver Pruebas).

## Hallazgo de 0.6.0 corregido

`.areas:not(.in)` pausa las barras de área, y en 0.6.0 nadie ponía `.in` (el observador venía en el `AREAS_JS` de hilo D, que no se integró). Las barras de nivel área quedaban en ancho 0. En la segunda ronda (abajo) se quitó la regla de pausa y el observador: las barras ya no dependen de él.

## Segunda ronda: barras de áreas, «piensa como» y hovers en viñetas (commit 5f421c5)

**A. Barras de áreas** (`areas-view.ts`)
- Barra principal y subbarras dibujan siempre: sin regla `animation-play-state:paused`, sin `IntersectionObserver`. La animación de entrada corre al pintar.
- «Piensa como esta área»:
  - marcador alto en tinta con un rombo ◆ donde termina la barra clara (opacidad .42);
  - valor visible `◆ NN` junto a «hace» (columna 104 px; 92 px en móvil);
  - leyenda con muestra de barra, muestra del marcador y su ⓘ.
- Hover de cada fila: «Hace este trabajo: nivel (NN)» y «Piensa como esta área: nivel (NN)», más hasta 2 frases de evidencia recortadas a 96 caracteres.
- Verificado en Chrome visible, sin estilo de captura: personal 8/8 barras con ancho, equipo 8/8, hoja de persona 8/8; 48 marcadores; consola limpia; 375 px sin scroll horizontal.

**B. Hovers en viñetas** (`visuals.ts`, `areas-view.ts`, textos fuente)
- `#gtip`: cada línea de `data-tip` es un `<li>`; una sola línea queda como etiqueta.
- Burbujas ⓘ: `infoT()` / `bubbleOf()` / `tipList()` las pintan como `<ul class="tb">`; mismo estilo en todo el portal.
- Textos reescritos en 2–5 viñetas:
  - áreas, ranking (segmentos), filtros, «Fuerte en», arquetipo;
  - columnas (real, momento, ADN, días, consumo), «Medir por», campana y Spiderweb del equipo;
  - ADN (radiografía, superpoder, kriptonita, compañeros, roles) y guías por eje (qué mide, 2 pasos, 1 ejemplo).
- Tarjetas flotantes SVG (ejes del Spiderweb, categoría, talento): cada texto es una viñeta; ejes con 2 pasos y 1 ejemplo; categoría con más alta y siguiente salto en vez del listado completo.
- `CATEGORY_ABOUT` en 2 líneas. Se acortaron 4 textos fuente de más de 110 caracteres: 2 en `guide.ts` y 2 `xray` en `talent.ts`.
- Prueba nueva: ninguna línea de hover pasa de 110 caracteres y toda burbuja ⓘ es lista. Recorre `data-tip`, burbujas, `infoT`, GUIDE, ARCHETYPES, CATEGORY_ABOUT y los filtros. Los tooltips que arma el script de la página se revisan por sus textos fuente.

| Captura | Archivo |
|---|---|
| Áreas del equipo con ◆ y valores | `061_areas_equipo_apto.jpg` |
| Áreas personales, leyenda y hover en viñetas | `061_areas_personal_leyenda.jpg` |
| Áreas en la hoja de otra persona (miembro) | `061_areas_hoja_persona.jpg` |
| Hoja de persona a 375 px | `061_areas_375.jpg` |
| ⓘ del Spiderweb del equipo en viñetas | `061_vinetas_spiderweb.jpg` |

## Pendiente

- **Textos del ADN en otra hoja.** Los textos fijos de los arquetipos (`genius`, `kryptonite`, `talent`) están en 2.ª persona («tú ya encontraste…»). En la hoja de otra persona se leen bajo «Su superpoder» / «Su kriptonita». Para 3.ª persona hay que escribir una variante por arquetipo en `talent.ts`.
- **Datos de miembros.** El RPC `equipo` (0008) ya da `metricas`, `talento` y `areas` a todos; `consumo`, `resumen` y `recomendaciones` solo a admins. No hace falta SQL para el punto 2.
- **`nivel` en la base.** `envios.nivel` es `text` sin restricción: los nombres nuevos (hasta 24 caracteres) entran. Los envíos viejos conservan su nombre; el portal ya no lo lee.
- **Cortes de áreas en las capturas.** El generador de capturas no carga `register.tsx`, así que las bandas por subárea salieron con `b1`; en el mod real `areasMeta()` toma los cortes vigentes (`b2`).
- **Fila de detalle.** Se quitó (la fila abre la hoja). Si alguien la extraña, la hoja ya tiene el mismo detalle por dimensión en los Spiderweb.
- **Otros lectores del texto `nivel`.** `tablero/index.html:127-161` agrupa y filtra por `p.nivel` guardado: con envíos viejos y nuevos mezclará tres generaciones de nombres. Solo leído, no tocado (fuera del alcance). Arreglo sugerido: calcular el nivel desde `p.puntaje` igual que el portal.
- La sesión integradora: subir a 0.6.1, publicar y abrir el portal real de ISMO como admin y como miembro.
