# Handover hilo D · Áreas de negocio (x100-masters)

- Repo `C:\100x\01_APPS\ISM_APP_CLAUDEMODS` · worktree `.claude/worktrees/masters-areas-d36406` · rama `claude/masters-areas-d36406`.
- 2026-11-28. Sin publicar, sin release, sin merge a `main`. **0008 sin aplicar** (la base es producción).
- Fuente: `docs/0A_CHECKLIST_X100_MASTERS.md`, D1–D4, y la escala única E1 del hilo E (`main` 2e7351c): 0 Sin evidencia · 1 Junior · 2 Semi-senior · 3 Senior · 4 Referente.

## Hecho

| Ítem | Archivo | Estado |
|---|---|---|
| D3 taxonomía: 8 áreas, 41 subáreas, un color mate por área | `hooks/areas.ts` (`AREAS`, `SUBAREAS`) | Hecho |
| D4 + E1 rúbrica: hace / piensa, 5 anclas de seniority (0–4), 2 ejemplos anonimizados por ancla | `hooks/areas-rubric.ts` (`AREAS_RUBRIC`, `ANCHOR_NAMES`, versión `r2`) | Hecho |
| D4 prompt: prefijo estable con `cache: true`, sin fechas; frases al final | `areas-rubric.ts` (`AREAS_PREFIX`, `areasPrompt`) | Hecho |
| D4 set de referencia: 44 frases sintéticas (4 de Referente) y regla de desviación | `hooks/areas-golden.ts` | Hecho, pasa (ver Pruebas) |
| Cortes de seniority en un objeto reemplazable | `areas.ts` (`AREA_BASELINE`, `applyAreaBaseline`, `cutsFor`, `levelOf`) | Hecho, esperando los números del hilo E |
| D4 el modelo clasifica, el código calcula | `areas.ts` (`parseReadings`, `scoreOf`, `areaScores`) | Hecho |
| D1 cálculo profundo con todo el historial, luego cada 50 prompts | `areas.ts` (`areasDeep`, `areasObserve`) | Hecho |
| D1 dos lecturas (hace / apto) y perfil especialista / generalista | `areas.ts` (`perfilOf`) | Hecho |
| D2 barras individuales al final de «Mi nivel» | `hooks/areas-view.ts` (`areasSection`) | Hecho |
| D2 vista consolidada del equipo (admins) | `areas-view.ts` (`areasTeamSection`) | Hecho |
| D2 columna «Área» y filtro jerárquico «Área › subárea» | `areas-view.ts` (`areasPortalFilter` para el hilo A; `AREAS_JS` para el `visuals.ts` actual) | Hecho |
| SQL: `envios.areas`, `ingest` /4 (y /2, /3), `equipo` devuelve `areas` | `deploy/sql/0008_x100_masters_areas.sql` | Escrito, sin aplicar |
| Tipos | `types/index.d.ts` (`AreasPayload`, `TeamPerson.areas`) | Hecho |

## Cómo calcula

- **Frases.** Cada prompt humano se reduce a una frase ≤ 220 caracteres, sin código, rutas, enlaces, correos, números largos ni nombres (`phraseOf`). Nunca viaja el historial crudo.
- **Modelo.** Haiku, `effort: 'low'`, lotes de 30. Devuelve por frase `[subárea, h, p, evidencia]` (anclas 0–4). Si la respuesta llega cortada, `parseAnswer` rescata las filas completas.
- **Puntaje (código), cortes en `AREA_BASELINE` (`b1`).** Por subárea y lectura: puntos 1 · 3 · 6 · 10 por ancla 1 · 2 · 3 · 4. Nivel alcanzado = ancla más alta con ≥ 2 · 2 · 3 · 3 frases en ella o arriba. El puntaje se mueve dentro de la banda de ese nivel (Junior 12,5–35 · Semi-senior 35–57,5 · Senior 57,5–80 · Referente 80–100, las de `baseline.ts`) según el volumen log(1+E) / log(1+600): una persona típica de cada nivel cae cerca de 25 · 45 · 70 · 90. Área = mejor subárea + mitad de la segunda sobre lo que falta a 100.
- **Perfil.** Fuerte = ≥ 35 (Semi-senior) y ≥ mitad del área top. 1–2 fuertes: especialista. 3+: generalista. Top < 35: en formación.
- **Calendario.** Profundo una vez por versión de rúbrica (todo `~/.claude/projects`, muestra pareja hasta 1 500 frases, cada una con su peso). Luego cada 50 prompts. Candado `areasEnCurso`; reanuda por lote (`cursor`); si el modelo no responde, reintenta a las 6 h (`areasFallo`).
- **Privacidad.** A la base solo va `areas` = `{v, listo, perfil, fuertes, a, s, frases}`. La evidencia vive en `store.areas.evidence` y solo se ve en el portal propio, al pasar el cursor.

## Pruebas

| Prueba | Resultado |
|---|---|
| `claude plugin test plugins/x100-masters` | 22 pasan, 0 fallan (14 nuevas en `hooks/areas.test.ts`) |
| `claude plugin validate plugins/x100-masters` | Pasa. Aviso previo de LICENSE e ícono (no es de este hilo) |
| `tsc` con los tipos del motor de referencia | 0 errores |
| Set de referencia r2 (0–4), Haiku 5.5, `effort: low` | 110 lecturas, 4 desviadas: **3,6 %** (umbral 10 %) ✅ |
| Set de referencia r2 (0–4), Haiku 4.5 | 112 lecturas, 9 desviadas: **8,0 %** ✅ (cerca del umbral) |
| Set de referencia r1 (0–3), histórico | Haiku 5.5 2,2 % · Haiku 4.5 3,3 % |
| SQL 0008 | Sin verificar en base: no se ejecutó en producción |

- El set corrió vía OpenRouter (`OPENROUTER_API_KEY` de Bitwarden) con el mismo prefijo y la misma marca de caché, porque la CLI hija no tenía sesión. Resultados: `D_golden_r2_haiku55.json` y `D_golden_r2_haiku45.json` (y los r1) en la carpeta de notas compartida. Los 4 casos de Referente salen bien en los dos modelos; las desviaciones son «piensa» en 0 donde se esperaba 2.
- Primera corrida: 19,8 % (el modelo ponía «piensa» en 0 dentro de la misma subárea). Se aclaró la regla en `INSTRUCTIONS` y bajó a 2–3 %.
- Haiku 5.5 piensa aunque el esfuerzo sea bajo (~55 tokens por frase): `maxTokens` = 1 800 + 90 por frase.

## Capturas (datos sintéticos, carpeta de notas compartida)

Tomadas con la escala r1; la r2 solo cambia las cifras y agrega el nivel de seniority al hover de cada subárea. El diseño es el mismo.

| Vista | Archivo |
|---|---|
| Barras individuales, 1440 px, Ingeniería abierta | `D_areas_individual_1440.png` |
| Barras individuales, 390 px | `D_areas_individual_390.png` |
| Equipo consolidado (admins), Finanzas abierta | `D_areas_equipo_1440.png` |
| Ranking con «Medir por» = Desarrollo de Software | `D_areas_ranking_filtro_1440.png` |
| Columna «Área» en la tabla | `D_areas_ranking_columna_1440.png` |
| Campana filtrada por la subárea | `D_areas_campana_filtro_1440.png` |

Reduced-motion verificado: `animation: none` y la barra se dibuja completa al instante.

## Costo del primer cálculo profundo

Medido con la rúbrica r2 (Haiku 5.5: prefijo 23 926 tokens en caché; ~55 tokens de entrada y ~110 de salida por frase real, razonamiento incluido). Precios de lista por millón: entrada USD 0.10, salida USD 0.50, lectura de caché USD 0.01, escritura USD 0.125.

| Caso | Lotes | Tokens | Costo |
|---|---|---|---|
| Persona con 3 000 prompts (tope 1 500 frases) | 50 | 1,17 M caché + 83 k entrada + 165 k salida | **≈ USD 0.11** (Haiku 5.5) · USD 0.6–1.0 si `haiku` resuelve a Haiku 4.5 (según piense o no) |
| Esta computadora: 7 341 prompts → 1 446 frases únicas | 49 | casi igual | ≈ USD 0.11 |
| Cada actualización de 50 prompts | 2 | 24 k escritura + 2,8 k entrada + 5,5 k salida | ≈ USD 0.006 |

En Team el costo sale del plan de la persona, no de una tarjeta; la columna «Consumo» lo muestra porque `classify` suma en la misma cubeta `consumo` que `ask()`.

## Dónde se enchufa cada vista y cada filtro

### A. `visuals.ts` y `register.tsx` de esta rama (base `main`)

Todo va marcado `// areas:`.

| Archivo:línea | Qué |
|---|---|
| `register.tsx:15-16` | import de `areasDeep`, `areasObserve`, `areasPayload`, `readAreas` |
| `register.tsx:228` | `esquema: 'x100-masters/4'` |
| `register.tsx:250` | `areas: areasPayload(await readAreas($))` en el paquete |
| `register.tsx:253` | la cola acepta /3 y /4 |
| `register.tsx:440` | `areasObserve($, text)` en cada prompt |
| `register.tsx:465-466` | `openReport` pasa `{ view, evidence }` a `report` |
| `register.tsx:502-503` | `areasDeep` después del barrido de 45 días |
| `visuals.ts:11-13` | import de `areas-view` |
| `visuals.ts:856-858` | 4.º parámetro `areas` de `report` y `areasAssets()` |
| `visuals.ts:1042` | CSS de áreas dentro de `<style>` |
| `visuals.ts:1057` | `areasSection(...)` antes del `<footer>` de «Mi nivel» |
| `visuals.ts:1078` | `areasTeamSection(team)` debajo de la campana (sale vacío si no es admin) |
| `visuals.ts:1089` | `areas-names` + `AREAS_JS` antes de `PORTAL_JS` |
| `visuals.ts:456-458, 502, 623, 627, 711` | puente al registro de navegador `window.X100_FILTERS` (medida, columna, opciones, ⓘ, título de la campana) |

### Cortes de seniority (hilo E)

- Todos los cortes viven en `AREA_BASELINE` (`hooks/areas.ts`): `points`, `repeat`, `saturation`, `bands`, `strong`, `id` y `subareas` (cortes propios por subárea).
- Para enchufar los del hilo E (`docs/0B_LINEA_BASE_X100_MASTERS.md`, sección áreas): en `register.tsx`, bloque `// areas:` a nivel de módulo, `applyAreaBaseline({ id: 'b2', bands: …, subareas: { fpa: { repeat: […] }, … } })`. Subir `id` en cada cambio.
- No hace falta que el modelo vuelva a leer: el siguiente envío recalcula con los conteos locales. El paquete lleva `areas.v = '<rúbrica>.<cortes>'` (hoy `r2.b1`).
- `hooks/baseline-areas-fixtures.ts` (hilo E) no está en esta rama. Al integrar, sus `AREA_PERSONAS` pueden alimentar un segundo set de referencia: sus subáreas vienen por nombre («Área › Subárea»); el id sale de `SUBAREAS` por `name`.

### B. Al integrar con el hilo A (`portalFiles`, `registerPortalFilter`)

El hilo A reemplazó `report()` por `portalFiles()` y expone `registerPortalFilter`. Al fusionar:

- **Quitar** de esta rama: el puente `X100_FILTERS` (`visuals.ts:456-458, 502, 623, 627, 711`) y `areasKit.head` (`visuals.ts:1089`). Su registro lo reemplaza.
- **`register.tsx`, bloque `// areas:` (nivel de módulo):** `import { registerPortalFilter } from './visuals'` · `import { areasPortalFilter } from './areas-view'` · `registerPortalFilter(areasPortalFilter)`. Opciones `growth` y `growth/demanda`; valores = «hace» 0–100 solo de personas con `listo`. Su `slim()` ya lleva `areas` en `rest`.
- **`portalFiles`:** 6.º parámetro `areas: { view: AreasPayload | null; evidence: Record<string, string[]> } | null = null`. En la página: `${areasAssets().css}` dentro de `<style>`; `${areasSection(areas?.view ?? null, areas?.evidence ?? {})}` justo antes del `<footer>` de «Mi nivel» (después de `<section class="buddies" …>`); `${areasTeamSection(team)}` justo después de `<section id="gauss" …></section>`, dentro del bloque de admins.
- **`openReport`:** `const areas = await readAreas($)` y pasar `{ view: areasPayload(areas), evidence: areas.evidence }` a `portalFiles`.
- **Columna «Área» por defecto:** el registro de A crea una columna oculta por opción (49). Si se quiere además la columna visible «Área» (área top + puntaje), copiar a su `cols` la columna de `AREAS_JS` (`columns[0]`) y la regla `AREAS_TABLE_CSS`.
- Probar que el registro a nivel de módulo pase el chequeo estático del motor (`claude plugin test`).

## Pendiente y decisiones

- **Aplicar 0008 antes de publicar** el mod. Un /4 rechazado es un 4xx y el mod lo da por entregado: se perdería. Si 0007 (hilo C) cambia `ingest` o `equipo`, fusionar las líneas marcadas `-- 0008`.
- **43 vs 41.** El encargo dice 43 subáreas; el checklist D3 lista 41. Se implementaron las 41 del checklist. Si faltan dos, agregarlas en `SUBAREAS`, `SUB_INDEX` y `AREAS_RUBRIC`, y subir `AREAS_RUBRIC_VERSION`.
- **Escala.** Cambió de 4 anclas (0–3) a la escala única E1 de 5 (0–4) por pedido de la sesión integradora (checklist en `main` 2e7351c). Rúbrica `r2`: cada instalación rehace su cálculo profundo.
- **Haiku 4.5 queda en 8 %**, cerca del umbral. Si el alias `haiku` del motor resuelve a 4.5, vigilar el set en cada cambio de rúbrica.
- **`haiku` en el motor.** Se probaron Haiku 5.5 y 4.5. Si el alias cambia, volver a correr el set (`areas-golden.ts`).
- **Cubeta de consumo duplicada.** `addSpend` en `areas.ts` repite la lógica de `ask()` porque el motor no deja pasar `$` a una función recibida de otro archivo. Al integrar, `ask()` puede usar `addSpend`.
- **Deduplicación.** 7 341 prompts dieron 1 446 frases únicas en esta máquina (sesiones reanudadas repiten mensajes). Revisar con datos de otra persona.
- La media del equipo cuenta a todas las personas listas; las áreas que pocos trabajan salen bajas. La cifra «fuertes» y el master dan el contraste.
