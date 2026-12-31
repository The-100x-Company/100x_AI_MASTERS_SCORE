# Handover x100-masters 0.6.2 · interfaz · 2026-11-28

- Repo `C:\100x\01_APPS\ISM_APP_CLAUDEMODS` · worktree `C:\100x\01_APPS\ISM_APP_CLAUDEMODS_wt062ui` · rama `x100-masters-062-ui` (sale de `main` 72c917b).
- Sin cambio de versión, sin publicar, sin tocar `deploy/`, `scripts/`, SQL, `areas-rubric.ts`, `areas.ts`, `rubric.ts`, `baseline*.ts` ni `score.ts`. La sesión integradora fusiona, sube a 0.6.2 y publica.
- Fusión con la sesión de rúbrica: esta rama solo toca textos en `talent.ts`, `guide.ts` (bloque nuevo al final), `visuals.ts`, `areas-view.ts`, pruebas y docs. Si la rúbrica agrega una dimensión, debe sumar su línea a `MEASURE_THEM` (`guide.ts:634`); la prueba de 3.ª persona falla si falta.

## Decisiones para Tomás

- **Definiciones de Ocupación / Expertise: solo en el ⓘ de la leyenda.** Se sacaron del ⓘ del título (`AREAS_ABOUT` y el de la hoja) para no repetirlas. El ⓘ de la leyenda queda junto a las dos etiquetas.
  - Recomendado: dejarlas solo en la leyenda (un dato, un lugar).
  - Alternativa: repetirlas también en el ⓘ del título.
- **Pasos de «Cómo subir» y tarjeta de cada eje en la hoja de otra persona.** Son `GUIDE.how` (y en la tarjeta del eje, `gxHtml`, 2 pasos + 1 prompt de ejemplo) en imperativo con «tu/te» («Abre la app de Claude al empezar tu día»). Se dejaron así: son consejo al lector, no frases sobre la persona. El «qué mide» de la tarjeta sí va en 3.ª.
  - Recomendado: dejarlos (consejo que se le puede pasar tal cual a esa persona).
  - Alternativa: escribir `HOW_THEM` en 3.ª persona (41 × 4 líneas, ~1 h agente).
- **Nombre del nivel 10 «Elon Musk viene por ti».** Sale en la hoja de otra persona y en el ranking. Vive en `LEVELS` de `rubric.ts` (de la sesión de rúbrica).
  - Recomendado: que la sesión de rúbrica lo cambie por un nombre sin persona gramatical.
  - Alternativa: dejarlo como nombre propio del nivel.

## Qué cambió

| Punto | Qué | Dónde |
|---|---|---|
| 1 ADN en 3.ª persona | Tipo `ArchetypeVoice` y campo `them` {talent, genius, kryptonite, xray} en los 11 arquetipos | `hooks/talent.ts:7`, `:20`, `:44` (y uno por arquetipo) |
| 1 | `archJson` manda `them` en los índices 4, 5, 6 y 9 de `ARCH`. El script de la página solo dibuja hojas de otras personas; «Mi nivel» se arma en el servidor con los textos en 2.ª | `hooks/visuals.ts:1361` |
| 1 | «Su kriptonita» ⓘ: «Se nota más cuando va con prisa» (antes «Vigílalo cuando vaya…») | `hooks/visuals.ts:1204` |
| 1 Spiderweb de la hoja | `HEADLINES_THEM` y `SPIDER_TITLES_THEM` («Claude es su herramienta de trabajo», «CUÁNTO Y CÓMO USA CLAUDE») van en `<script id="heads">` / `id="titles"`. «Mi nivel» sigue con `HEADLINES` / `SPIDER_TITLES` | `hooks/visuals.ts:72`, `:192`, `:1601-1602` |
| 1 | `MEASURE_THEM`: «qué mide» de las 41 dimensiones en 3.ª persona, para la tarjeta de cada eje de la hoja y el ⓘ de las columnas del ranking | `hooks/guide.ts:634`, `hooks/visuals.ts:1360` |
| 1 Compañeros y áreas de la hoja | Ya estaban en 3.ª (`buddiesOf` con `own:false`). Ⓘ de áreas de la hoja: «Dónde trabaja con Claude…» | `hooks/visuals.ts:1296` |
| 2 Ocupación / Expertise | `OCUPACION`, `EXPERTISE`; barras, valores, `aria-label` y hover de fila: «Ocupación: Senior (60)» · «Expertise: Referente (80)» | `hooks/areas-view.ts:24-25` |
| 2 | Leyenda: «Ocupación» · «◆ Expertise» + ⓘ con definiciones y escala. 2.ª persona en «Mi nivel» (`AREAS_LEGEND_TIP`), 3.ª en hoja y equipo (`AREAS_LEGEND_TIP_THEM`, por `areasMeta().legend`) | `hooks/areas-view.ts:31-32`, `:55-59`, `:140`, `:302-305` |
| 2 | `AREAS_ABOUT` sin definiciones repetidas (viven en el ⓘ de la leyenda) | `hooks/areas-view.ts:21` |
| 2 | Script de la página: etiquetas desde `areas-meta` (`M.ocup`, `M.expert`), sin `toLowerCase` | `hooks/areas-view.ts:234` |
| 2 Filtro y «Medir por» | `unit: 'Ocupación'` en el filtro de áreas; info «Como medida: Ocupación, de 0 a 100» | `hooks/areas-view.ts:151-154` |
| 2 | `PortalFilter.unit` (opcional, sin él: «Intensidad»). «Medir por» muestra el grupo «Áreas de negocio · Ocupación»; nombre de la medida «Áreas de negocio › Ingeniería… · Ocupación»; ⓘ de columnas ocultas «Ocupación de 0 a 100» | `hooks/visuals.ts:382`, `:624-628`, `:691`, `:818`, `:830`, `:1355` |
| 2 Columnas | Grupo del selector «Columnas»: «Áreas de negocio · Ocupación»; ⓘ de cada columna de área: «Ocupación de 0 a 100» (commit de cierre) | `hooks/visuals.ts:691` |
| 2 Spiderweb del equipo | Ejes de áreas: hover «Ocupación de 0 a 100» | `hooks/visuals.ts:948` |
| Docs | Checklist (D4 con el nombre en pantalla, sección 0.6.2) y línea base (apto = Expertise). Handovers viejos sin tocar (historia) | `docs/0A_CHECKLIST_X100_MASTERS.md:62`, `:94`, sección «0.6.2 · interfaz»; `docs/0B_LINEA_BASE_X100_MASTERS.md:233` |

Sin cambio: campos del paquete (`a`, `s`, `[hace, apto]`), cálculos, rúbrica de áreas (su prompt sigue diciendo «hace» / «piensa como»: es texto para el modelo, no para la pantalla).

## Pruebas

| Prueba | Resultado |
|---|---|
| `claude plugin test .` | 59 pasan, 0 fallan (54 antes; nuevas: 3.ª persona en la hoja, renombre de áreas y 3 de la población del equipo; actualizada `areas.test.ts:248`) |
| `npx -y -p typescript@5.6.3 tsc -p . --noEmit` | 0 errores (el `tsconfig.json` está en `.gitignore`: se copió de la carpeta principal al worktree) |
| `claude plugin validate .` | Pasa (aviso previo del README sin línea de instalación) |
| Prueba nueva 3.ª persona | Los 4 textos `them` de cada arquetipo ≤ 110 caracteres y sin «tú/tu/tus/te/ti/contigo/usted»; `MEASURE_THEM` cubre las 41 dimensiones; `arch`, `heads`, `titles` y `guide` de la página sin 2.ª persona; todas las cadenas fijas del bloque de la hoja (`talentHtml` … `memberAreas`) sin 2.ª persona; «Mi nivel» conserva «Tu superpoder» (`hooks/portal.test.ts:190-221`) |
| Prueba nueva renombre | Ni «hace este trabajo» ni «piensa como esta área» en el portal admin y miembro; definiciones y escala exactas; filtro con `unit` (`hooks/portal.test.ts:223`) |
| Viñetas ≤ 110 | La prueba existente ahora también recorre `them`, `MEASURE_THEM` y los tips de áreas |
| Navegador integrado, 18 hojas | Regex de 2.ª persona sobre texto visible, `data-tip` y ⓘ de cada hoja, sin tope de resultados y sin «Cómo subir»: solo quedan «Nivel 10 · Elon Musk viene por ti» (2 hojas, ver Decisiones) y el nombre sintético «Persona Tú». La tarjeta del eje se arma al pasar el cursor: cubierta por la prueba de `guide` |
| Selector «Columnas» (admin) | Grupo «Áreas de negocio · Ocupación»; columna Ingeniería con ⓘ «Ocupación de 0 a 100» |
| Navegador integrado, admin | Sin «hace este trabajo» ni «piensa como esta área» en el DOM; grupo «Áreas de negocio · Ocupación»; título de campana «… · Ocupación · nivel real»; ejes de áreas con «Ocupación de 0 a 100» |
| 375 px | `scrollWidth = 375` en ranking, hoja y «Mi nivel» |
| LF | `git ls-files --eol`: todo `lf`; `0B_LINEA_BASE` ya era mixto en `main` y se editó a nivel de bytes (solo una línea en el diff) |

Servidor local: `portalFiles` con `hooks/portal.fixture.ts` (18 personas, admin y miembro) generado con `npx tsx` desde la carpeta temporal y servido en `127.0.0.1:8762`.

## Capturas (carpeta de notas compartida, datos sintéticos)

Tomadas en el navegador integrado con viewport emulado de 820 px (el panel recorta 1440 px) y 375 px.

| Vista | Archivo |
|---|---|
| Hoja de otra persona (miembro): ADN con «Su superpoder» / «Su kriptonita» en 3.ª | `062_hoja_otra_persona_adn_3a_persona.jpg` |
| Hover de un eje del ADN: radiografía en 3.ª («Donde hay desorden, ve piezas…») | `062_hoja_otra_persona_radiografia_hover.jpg` |
| Áreas de la hoja: leyenda «Ocupación / ◆ Expertise» y su ⓘ con definiciones y escala | `062_hoja_areas_ocupacion_expertise_info.jpg` |
| Hover de una subárea: «Ocupación: Senior (60)» · «Expertise: Referente (80)» | `062_hoja_areas_hover_fila.png` |
| «Mi nivel»: ⓘ de la leyenda en 2.ª persona | `062_mi_nivel_areas_info_2a_persona.png` |
| Admin: «Medir por» Ingeniería con su ⓘ «… · Ocupación» | `062_admin_medir_por_ocupacion.png` |
| Admin: áreas del equipo con «Ocupación / Expertise» | `062_admin_areas_equipo_ocupacion_expertise.jpg` |
| Hoja a 375 px | `062_375_hoja_areas.jpg` |

## Tercera parte: áreas del equipo con toda la población (pedido de Tomás vía la sesión integradora)

| Qué | Dónde |
|---|---|
| `areasDist(list, color, big, ocup, expert)`: una sola función, autocontenida, que dibuja una fila (SVG con x y anchos en %, sin `viewBox`) | `hooks/areas-view.ts:247-284` |
| Ocupación: una barra por persona desde 0, superpuestas, en el color del área. Se dibuja como ≤ 101 tramos con la opacidad exacta de n barras superpuestas, 1-(1-a)^c (c = personas que llegan ahí) | `hooks/areas-view.ts:253-260` |
| Expertise: una marca por persona en su valor (las de 0 no se dibujan). Las que caen juntas se apilan hasta 5 niveles y luego se corren 0,45 %. Hover: nombre, Expertise y Ocupación. Clic: su hoja | `hooks/areas-view.ts:262-276` |
| Promedio: línea fina sólida (Ocupación) y punteada (Expertise); funciona con 1 persona | `hooks/areas-view.ts:277-279` |
| El script de la página copia `areasDist` con `toString()` (una sola fuente; la prueba verifica que va idéntica y sin ayudantes del empaquetador). `team(all, keyOf)`: `keyOf` da el índice para el clic | `hooks/areas-view.ts:330-336` |
| Leyenda del equipo: degradado «Ocupación» + «Más intenso = más personas llegan hasta ahí» · marcas «Expertise» · «Promedio» · ⓘ con lectura y definiciones. «1 persona» en singular | `hooks/areas-view.ts:60-63`, `:143`, `:306`, `:373` |
| Estilos (`.ar-dist`, marcas, líneas, leyenda) y móvil (la fila baja a su propia línea) | `hooks/areas-view.ts:217-228` |
| Portal: `team(people.filter(inScope), p => people.indexOf(p))`; clic en una marca abre la hoja y no pliega el área | `hooks/visuals.ts:844`, `:847` |
| Pruebas: una marca por persona lista con Expertise > 0, un tramo por valor distinto, tramos de mayor a menor intensidad, promedio; alfa con 1, 3 y 300; fila vacía; el script lleva `areasDist` idéntica | `hooks/areas.test.ts:275`, `:298`, `:311` |

**Desviación del pedido: opacidad.** Con a = 1/√n la barra satura cuando se superponen ~2√n personas (37 de 300) y el degradado desaparece (verificado en el navegador). Se usa a = 1 − 0,08^(1/n): todo el equipo superpuesto llega a 0,92 y la intensidad queda proporcional a la parte del equipo que llega ahí. Techo 0,6 (1 persona) y piso 0,004. Con 3 personas: 0,57 por barra.

**Rendimiento, 300 personas (263 listas) en el navegador integrado:** 49 filas, 12 751 marcas, 3 328 tramos. Armar el HTML tarda 31 ms, pintar 92 ms y redibujar todo al cambiar la medida 91 ms. Se dibuja solo al cambiar filtros o medida, nunca al hacer scroll. Los archivos no crecen porque el dibujo se arma en el navegador: la prueba de 300 personas sigue por debajo de 3,5 MB (página 0,51 MB, datos 1,32 MB).

**El render del servidor** (`areasTeamSection`) sigue con las barras de promedio y la leyenda nueva como respaldo: el script lo reemplaza al abrir el ranking. Dibujar la población en el servidor sumaría ~2 MB a la página con 300 personas.

| Captura | Archivo |
|---|---|
| Equipo de 18: barras superpuestas, marcas y promedios | `062_equipo18_areas_distribucion.jpg` |
| Hover de una marca: «Iván Mora 010 · Expertise 25 · Ocupación 8» (clic → `#ranking/m-9`, el área no se pliega) | `062_equipo18_areas_hover_marca.png` |
| Filtro que deja 1 persona | `062_equipo_filtro_1_persona.jpg` |
| Equipo de 300 | `062_equipo300_areas_distribucion.jpg`, `062_equipo300_areas_detalle.png` |
| Equipo de 18 a 375 px (`scrollWidth = 375`) | `062_375_equipo18_areas.jpg` |

## Pendiente

- Las dos decisiones de arriba.
- `tablero/index.html` agrupa por `nivel` guardado (viene de 0.6.1, fuera de alcance).
- La sesión integradora: fusionar `refs/heads/x100-masters-062-ui`, subir a 0.6.2, publicar y abrir el portal real de ISMO como admin y como miembro.
