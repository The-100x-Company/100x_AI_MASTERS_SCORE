# Handover · x100-masters 0.6.2 · cálculo de áreas (r3 · b3)

- **Rama:** `x100-masters-062-calc`, desde `main` d2992fb.
- **Worktree:** `C:\100x\01_APPS\ISM_APP_CLAUDEMODS_wt062calc`.
- **Commits:**
  - `96c5e8f`: solo fin de línea LF en 6 archivos.
  - `9d92bee`: cálculo.
  - el commit de este documento.
- **Fuente:** `docs/0B_REVISION_CRITERIOS_X100_MASTERS.md` §2, §4 y §6.
- **Sin tocar:** versión, `deploy/`, `scripts/`, SQL, `areas-view.ts`, `visuals.ts`, `rubric.ts`, `score.ts` y `register.tsx`.
- **Estado al 2026-11-28 19:16 (hora de México):** sin publicar y sin fusionar.

## Qué cambió

| Archivo:línea | Cambio |
|---|---|
| `hooks/areas-rubric.ts:8` | `AREAS_RUBRIC_VERSION = 'r3'` |
| `hooks/areas-rubric.ts:11` | `EXPERTISE_VALUES = [0, 10, 25, 45, 70, 90, 100]` y `EXPERTISE_NAMES` |
| `hooks/areas-rubric.ts:602` | `INSTRUCTIONS`: <br>- lectura `o`; <br>- anclas `e` 0–6 y reglas con el texto exacto de §2.1; <br>- salida `[id, o, e, evidencia]`; <br>- se borró «p = h». |
| `hooks/areas-rubric.ts:575` | `rubricLines`: <br>- sin «Anclas de "hace"»; <br>- ejemplos sin número; <br>- el par de ancla 0 sale como «No es de esta subárea». |
| `hooks/areas.ts:83` | `Depth` 0–6 y `Hist` = 6 conteos crudos por subárea |
| `hooks/areas.ts:106` | `AREA_BASELINE` b3: <br>- bandas 5 · 35 · 57,5 · 80; <br>- `strong 20`, `relative 0.5`, `generalistFrom 3`; <br>- `doctoral 95`. <br>`isDoctoral` en `:131`. |
| `hooks/areas.ts:141` | `expertiseOf(hist)`: <br>- promedio de las K mejores, `K = max(3, ceil(0,10·n))`; <br>- con menos de 3 frases, tope 45. |
| `hooks/areas.ts:169` | `occupationOf(store, now)`: <br>- proporción en 90 días con reparto 1/k; <br>- piso `OCC_MIN = 30` (`:162`); <br>- el área se redondea después de sumar sus subáreas. |
| `hooks/areas.ts:200` | `areaScores`: Expertise del área = su mejor subárea (sin mezcla); Ocupación del área = suma de sus subáreas |
| `hooks/areas.ts:214` | `perfilOf` por Ocupación. Sin Ocupación lista: `'en formación'`. |
| `hooks/areas.ts:226` | `phraseOf(text, max = PHRASE_MAX)`: `PHRASE_MAX` sigue en 220 |
| `hooks/areas.ts:251` | `AreasStore`: <br>- `x` crudo; <br>- `occ` por día, podado a 90 días; <br>- `pending: {t, at}[]`; <br>- `ref` = hora de corte del cálculo profundo. |
| `hooks/areas.ts:292` | `parseReadings`: <br>- `o ≥ 1` cuenta como 1; <br>- `e` fuera de 0–6 cuenta como 0; <br>- se descarta solo `o = 0` con `e = 0`; <br>- subárea repetida en la misma frase: una vez. |
| `hooks/areas.ts:317` | `addReadings`: <br>- `x` suma 1 por frase, nunca ponderado; <br>- `occ` suma `peso/k` en el día de la frase; <br>- evidencia solo con `e ≥ 3` (`:280`); <br>- `phrases` es conteo crudo. |
| `hooks/areas.ts:357` | `deepPick`: <br>- últimos 90 días completos, tope `DEEP_RECENT = 1 000` (`:278`); <br>- el resto, muestreo parejo hasta `DEEP_CAP = 1 500`. |
| `hooks/areas.ts:371` | `areasPayload(store, now = Date.now())`: <br>- mismas llaves; <br>- `a`/`s` = `[Ocupación, Expertise]`; <br>- `v = 'r3.b3'`. |
| `hooks/areas.ts:426` | `pendingOf`: la cola r2 (texto suelto) pasa a r3 con `at = ahora` |
| `hooks/areas.ts:522` | `areasDeep`: <br>- guarda `ref` y corta la ventana con él, así un cálculo reanudado otro día lee la misma lista; <br>- lo escrito después de `ref` queda en cola. |
| `hooks/areas.ts:564` | `areasObserve`: encola `{t, at}` |
| `hooks/baseline-table.ts:90` y `:135` | `SUB_CUTS` y `AREA_CUTS` uniformes 5 · 35 · 57,5 · 80. **Editados a mano**: el archivo dice GENERATED y su generador no se tocó. |
| `hooks/baseline-table.ts:147` | `DOCTORAL_CUT = 95` |
| `hooks/areas-baseline.ts:10` | `AREA_BASELINE_ID = 'b3'`; pasa `strong`, `relative`, `generalistFrom` y `doctoral` |
| `hooks/baseline-areas-fixtures.ts:112` | Fuera `R1`, `scoreR1` y `blendR1`. Ahora tiene: <br>- `LEVEL_HISTS`; <br>- `SUB_CASES` y `AREA_CASES` generados con `expertiseOf`; <br>- `PERSON_CASES` (`:143`), los 6 casos de §4; <br>- `EDGE_CASES` (`:189`); <br>- `AREA_PROFILE` 20 % (`:200`); <br>- `shapeOf` sobre el `perfilOf` real. |
| `hooks/areas-golden.ts:15` | Set r3 con pares `[o, e]`, 53 frases: <br>- 8 frases de `e` 3–6, 7 de ellas largas; <br>- 2 con `o = 0` y `e > 0`; <br>- talleres y manuales esperan `e ≤ 2`. |
| `hooks/areas-golden.ts:90` | `goldenDeviation`: <br>- `o` exacto; <br>- `e` con tolerancia ±1; <br>- reporta `o`, `e` y `deep` (`e ≥ 4`) por separado. |
| `hooks/talent-score.ts:20` | M10: `offHours: 1` |

## Contrato para la vista (otra sesión)

También está en la carpeta de notas: `hilo-062-calc-contrato.md`.

- **Ocupación «–»:** con menos de 30 frases ocupadas en 90 días, toda la Ocupación sale 0 y `perfil = 'en formación'`. La vista muestra «–» si la suma de `a[*][0]` es 0.
- **Doctoral:** es una marca y no una banda: `isDoctoral(expertise)` o `DOCTORAL_FROM = 95`. `ANCHOR_NAMES` sigue con 5 nombres y `cutsFor(...).bands` con 5 bandas.
- **Ocupación:** no lleva etiqueta de seniority.

## Pruebas

| Prueba | Resultado |
|---|---|
| Línea base antes de tocar | 54 pasan · tsc 0 |
| `claude plugin test .` | **59 pasan, 0 fallan** |
| `npx -y -p typescript@5.6.3 tsc -p . --noEmit` | **0 errores** |
| `claude plugin validate .` | **Pasa**, con el aviso previo del README |

Pruebas reescritas:
- `areas.test.ts`: cálculo nuevo. Las 4 pruebas de la vista quedan iguales; solo se adaptó `synthetic()`.
- `integra.test.ts:69-…`: b3 y `expertiseOf`.
- `baseline.test.ts`: fórmula real, más `:199` (6 casos) y `:222` (casos de borde).

Prueba nueva en `areas.test.ts:118`: el caso de 6 000 frases recorre `deepPick` y `addReadings` reales.

### Los 6 casos de §4, valores reales (`expertiseOf`, `occupationOf`, `perfilOf`)

| Persona | Subárea: Ocupación / Expertise (nivel) | Perfil |
|---|---|---|
| Analista básico de tiempo completo | `mercado` 80 / 28 (Junior) · `bi` 10 / 25 (Junior) | Especialista |
| Director experto | `estrategia` 23 / 90 (Referente) · `fpa` 15 / 70 (Senior) | Especialista |
| Generalista | `software`, `fpa`, `cierre`, `bizops`: 25 / 50 (Semi-senior) cada una | Generalista |
| Junior recién egresado | `prospeccion` 86 / 18 (Junior) | Especialista |
| Doctoral | `datos_ia` 60 / 95 (Referente + marca Doctoral) | Especialista |
| Sin evidencia | todas – / 0 | En formación (la vista: «Sin evidencia») |

| Caso de borde | Expertise |
|---|---|
| 1 frase doctoral sola | 33 |
| 3 frases «arma el taller de…» | 25 |
| 6 000 frases con 1 profunda muestreada | 25 (≤ 45) |
| 500 básicas con 2 % de falsas lecturas en 70 | 34 |

## Corrida golden r3

**Ruta.** `claude -p --model haiku` falló con «OAuth session expired»: la CLI hija no tiene sesión, el mismo bloqueo que tuvo el hilo D. Se usó la vía del hilo D:
- **Modelo:** OpenRouter `anthropic/claude-haiku-5.5`, llave `OPENROUTER_API_KEY` de Bitwarden.
- **Código real:** `AREAS_PREFIX` con marca de caché, lotes de 30, `maxTokens` y `effort: low` como `classify()`, y `parseAnswer` y `goldenDeviation` reales.
- **Valores esperados:** se escribieron antes de correr.
- **Corredor:** `D_golden_r3_runner.ts`, en la carpeta de notas compartida, fuera del repo.
- **Resultados:** `D_golden_r3_haiku55_*.json`, en la misma carpeta.

| Corrida | Total (umbral 10 %) | `o` | `e` | `e ≥ 4` desviadas | `e ≥ 4` exactas · sesgo |
|---|---|---|---|---|---|
| `PHRASE_MAX` 220 (1.ª) | **8,5 %** ✅ | 7,7 % | 9,3 % | 0 / 7 | 4 / 7 · −0,43 |
| `PHRASE_MAX` 220 (2.ª, varianza) | **9,9 %** ✅ al borde | 12,7 % | 7,1 % | 1 / 7 | 4 / 7 · −1,0 |
| 600 (solo comparación) | **4,7 %** ✅ | 5,7 % | 3,7 % | 0 / 7 | 4 / 7 · +0,14 |

- **A 220 pasa, pero comprime lo alto.** Las frases de Referente y Doctoral pierden la cola que las sube: la cuantificación o «cómo se probaría que está mal». El 6 se lee 5 en las dos corridas a 220 y 6 a 600. Con 220 la marca Doctoral es casi inalcanzable.
- **Desviaciones repetidas:** son de subárea o de `o`, no de profundidad.
  - La 40 (`o = 0`, `e > 0`, cruce software/growth) a veces sale vacía y a veces con growth `o = 1`.
  - La 41 cae en `cs` en vez de `cierre`.
  - La 49 suma `software`.
  - La 52 cae a veces en `demanda`.
- **`PHRASE_MAX` sigue en 220**, como pide la regla: la corrida no falló. 600 solo se probó con el parámetro `max`.

## Costo del recálculo por instalación

- **Prefijo r3:** ≈ 17 200 tokens (el r2 tenía ≈ 24 000).
- **Llamadas medidas:**
  - la primera, que escribe la caché: USD 0,0037;
  - con caché: USD 0,0018–0,0022 por lote de 23 a 30 frases.
- **Cálculo profundo completo** (1 500 frases = 50 llamadas): ≈ **USD 0,10 por instalación**.
- **ISMO** (18 personas): ≈ **USD 1,9**, una sola vez.
- **Cada 50 prompts:** 2 llamadas, ≈ USD 0,004.
- **Con `PHRASE_MAX` 600:** solo crecen las frases largas. Estimado `[inferido]`: + 20–40 % de entrada, ≤ USD 0,14 por instalación.

## Decisiones para Tomás

- **`PHRASE_MAX` 220 → 600.** La regla dice «solo si falla»: no falló, pero quedó al borde (9,9 %) y el Doctoral no se lee a 220.
  - **Recomendado:** subir a 600 en esta misma 0.6.2. El recálculo r3 ya obliga a releer todo, así que hacerlo después costaría otro recálculo. Es una línea en `areas.ts:224`.
  - Dejar 220 y aceptar que la marca Doctoral casi no aparezca.

## Para la sesión integradora

- **Archivos con CRLF:** `96c5e8f` pasa a LF solo los 6 archivos que tocó esta rama. `backfill.ts`, `baseline.ts` e `icons.ts` siguen en CRLF.
- **Pruebas de la vista:** al fusionar con la rama visual, las 4 pruebas de la vista en `areas.test.ts` (`:262-…`) son de esa rama. Se resuelven con su versión, conservando el `synthetic()` de esta.
- **Filtro de `teamAreas` por `v` que empiece con `r3.`:** queda en la rama visual.
- **Sin verificar:** el recálculo real en una instalación con historial. Las pruebas usan el motor de referencia, no el producto en vivo.
