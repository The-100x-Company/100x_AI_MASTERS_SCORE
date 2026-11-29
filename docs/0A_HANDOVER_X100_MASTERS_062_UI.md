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
| `claude plugin test .` | 56 pasan, 0 fallan (54 antes; nuevas: 3.ª persona en la hoja y renombre de áreas; actualizada `areas.test.ts:248`) |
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

## Pendiente

- Las dos decisiones de arriba.
- `tablero/index.html` agrupa por `nivel` guardado (viene de 0.6.1, fuera de alcance).
- La sesión integradora: fusionar `refs/heads/x100-masters-062-ui`, subir a 0.6.2, publicar y abrir el portal real de ISMO como admin y como miembro.
