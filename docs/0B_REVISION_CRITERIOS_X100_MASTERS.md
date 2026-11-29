# Revisión de criterios de «Tu Claude Score» · asesor Fable · 2026-11-28

Revisión de solo lectura sobre 0.6.1 (`72c917b`). Las cifras salen de las fórmulas reales con los cortes b2. Las anclas propuestas todavía no se probaron contra Haiku.

## Criterio del dueño (Tomás)

- **Escala.** 100 = senior doctoral laureado en el área. 10 = junior recién salido de la escuela. No se mide por tiempo ni años de experiencia.
- **Senior.** Demuestra conocimiento, experiencia, sabiduría y entendimiento, y genera resultados de negocio desde su rol.
- **Ocupación** (antes «Hace este trabajo»).
  - Es su día a día: se mide por frecuencia o proporción.
  - Puede estar llena con Expertise baja. Ejemplo: quien hace análisis de competencia todo el día con preguntas básicas.
- **Expertise** (antes «Piensa como esta área»).
  - Es el conocimiento real: nivel de lo que pregunta, lo que dice sin preguntar, profundidad, anticipación y puentes entre conocimiento y análisis.
  - Es independiente de la Ocupación.

## 1. Diagnóstico: dónde se mezcla frecuencia con profundidad

| # | Hallazgo | Dónde | Efecto medido |
|---|---|---|---|
| D1 | Las dos barras usan la misma fórmula: nivel por repetición, y la posición dentro de la banda depende del volumen logarítmico. | `areas.ts:scoreOf` | Analista básico de tiempo completo (300 «ejecuta», 100 «toca») → Hace 75 y Piensa 75, los dos Senior |
| D2 | El volumen solo cambia la etiqueta: en saturación se llega al borde superior, que es el inicio de la banda siguiente. | `areas.ts:scoreOf` + `levelOf` (`>=`) | 183 frases «ejecuta» → 75 = Senior |
| D3 | `repeat` se cuenta sobre conteos ponderados por el muestreo. | `areas.ts:reachedAnchor`, `sampleEven`, `addReadings` | Con historial de 4 500 frases o más, 1 frase en ancla 4 → Referente 96 |
| D4 | Referente sin profundidad: el ancla 4 premia el tipo de entregable (taller, guía, manual). | `areas-rubric.ts:INSTRUCTIONS`, `anclas[3]` | 3 frases «arma el taller de…» → 96 |
| D5 | Las anclas premian el verbo, no el saber: delegar una decisión estratégica puntúa como dirigirla. | `areas-rubric.ts:AREAS_RUBRIC[*].anclas/ejemplos` | — |
| D6 | «Piensa» no tiene anclas propias: el prompt la ata a «hace» (`p = h` o `p = h − 1`). | `areas-rubric.ts:INSTRUCTIONS` | Las dos barras no pueden separarse |
| D7 | «Hace» tiene techo por profundidad. | `areas.ts:scoreOf` | Con solo frases «toca» la barra no pasa de 40 |
| D8 | La mezcla de área sube de nivel sin evidencia nueva. | `areas.ts:areaScores.blend` | Dos subáreas en 70 → área 81 = Senior |
| D9 | Los cortes por subárea no discriminan: `SUB_CUTS` se calibró con la fórmula r1, que ya no existe. | `areas-baseline.ts:bandsOf`, `baseline-table.ts:SUB_CUTS` | — |
| D10 | Las pruebas de áreas validan un espejo de r1, no el código real. | `baseline-areas-fixtures.ts:R1`, `scoreR1`, `blendR1` | 196 casos pasan sin tocar `scoreOf` |
| D11 | El perfil usa «hace», que hoy lleva profundidad. | `areas.ts:perfilOf` (`strong: 41`) | — |
| D12 | No hay fechas: todo es historial completo, sin «día a día» posible. | `areas.ts:AreasStore`, `pending: string[]` | — |
| D13 | El 10 del dueño cae bajo el primer corte (12,5 o 20). | `baseline-table.ts:SUB_CUTS`, `SCORE_CUTS` | Un recién egresado lee «Sin evidencia» |
| D14 | La frase se corta a 220 caracteres y pierde cifras de 4 dígitos o más. | `areas.ts:phraseOf`, `PHRASE_MAX` | — |

## 2. Right-sizing de áreas

### 2.1 Anclas de Expertise (lectura `e`, 0 a 6) para `areas-rubric.ts:INSTRUCTIONS`

| e | Valor | Nombre | Señal en la frase |
|---|---|---|---|
| 0 | – | Sin evidencia | No muestra conocimiento de la subárea |
| 1 | 10 | Recién egresado | Nombra el tema con palabras comunes. Pregunta qué es, o pide el entregable sin criterio propio |
| 2 | 25 | Junior | Usa un término del área con precisión. Pide un entregable estándar; el criterio lo pone Claude |
| 3 | 45 | Semi-senior | Pone los criterios del área: qué comparar, contra qué medir, qué excluir. O corrige un error de fondo |
| 4 | 70 | Senior | Aporta sin preguntar un marco, regla o dato del área. Anticipa riesgo, excepción o efecto de segundo orden. Nombra la renuncia y la liga a un indicador de negocio |
| 5 | 90 | Referente | Cuestiona el supuesto o el marco estándar y dice cuándo no aplica. Cuantifica el impacto con supuestos explícitos. Une dos disciplinas o diagnostica la causa raíz desde la experiencia |
| 6 | 100 | Doctoral | Lo de 5, más un método o modelo propio contrastado con el estado del arte, y cómo se probaría que está mal |

Reglas, con el texto exacto para el prompt:
- «e mide lo que la persona demuestra saber, no lo que pide. Pedir una estrategia, un taller o un manual sin aportar criterio es 1 o 2.»
- «Una pregunta puede ser 4 o 5 si revela conocimiento: "¿el lift se sostiene si controlo estacionalidad y efecto novedad?".»
- «Vocabulario sin uso correcto es 1. Una frase larga no sube. El tipo de entregable no sube.»
- «El 6 es excepcional: menos de 1 frase entre 1 000.»
- «o (Ocupación): 1 si la frase ES trabajo de esa subárea, a cualquier nivel; 0 si no. o y e son independientes: e puede ser > 0 con o = 0.»
- Software: «Construir software es "software" solo si la frase trata del código mismo. Si el qué es de otra área, o = 1 va en esa área.»
- Se borra la frase «casi siempre van juntas… p = h; … p = h − 1».
- Salida: `[id, o, e, evidencia]`.
- `rubricLines`: se quitan las «Anclas de "hace"»; los ejemplos quedan sin número de ancla.

### 2.2 Ocupación

- Fórmula: `100 × Σ parte(sub) / Σ parte(todas)`, sobre las frases de los últimos 90 días que tienen al menos una subárea con `o = 1`.
- Cada frase reparte 1 entre sus k subáreas (1/k a cada una).
- Las frases de higiene quedan fuera del denominador.
- El área es la suma de sus subáreas.
- Con menos de 30 frases clasificadas en la ventana se muestra «–».
- Es una proporción: no lleva etiqueta de seniority.
- Perfil: `strong: 20` (% de Ocupación), `relative: 0.5`, `generalistFrom: 3`.

### 2.3 Expertise

- Fórmula: promedio de las K mejores frases, con `K = max(3, ceil(0,10 × n))` y `n` = frases crudas con `e ≥ 1` en todo el historial.
- Si hay menos de 3 frases, las que faltan cuentan 0, con tope 45. Una frase doctoral da 33; dos de Referente dan 45; tres dan 90.
- El volumen básico no sube el decil superior: 500 frases básicas con 2 % de falsas lecturas en 70 dan 34.
- Se usa el conteo crudo, nunca ponderado.
- El área es su mejor subárea, sin mezcla.

### 2.4 Cortes

| Elemento | Hoy | Propuesto |
|---|---|---|
| `SUB_CUTS` (Expertise) | 12,5 · 40 · 75 · 92 con variantes | 5 · 35 · 57,5 · 80, uniforme |
| `AREA_CUTS` (Expertise) | 15 · 45 · 80 · 95 | 5 · 35 · 57,5 · 80 |
| Marca Doctoral | — | Expertise ≥ 95 |
| `AREA_PROFILE.strong` | 41 (puntaje) | 20 (% de Ocupación) |
| `AREA_BASELINE_ID` | `b2` | `b3` |

### 2.5 Símbolos que cambian

| Archivo | Símbolo | Cambio |
|---|---|---|
| `areas-rubric.ts` | `AREAS_RUBRIC_VERSION` | `'r3'` |
| `areas-rubric.ts` | `INSTRUCTIONS`, `rubricLines` | según 2.1 |
| `areas-rubric.ts` | nuevo `EXPERTISE_VALUES` | `[0, 10, 25, 45, 70, 90, 100]` |
| `areas.ts` | `Anchor`, `Tally`, `SubTally` | `Depth = 0..6`; `Hist = [n1..n6]` crudo por subárea |
| `areas.ts` | `Reading`, `anchorOf`, `parseReadings` | `{ s, o: 0\|1, e: Depth, ev? }` |
| `areas.ts` | `AreasStore` | `x: Record<sub, Hist>`; `occ: Record<día, Record<sub, number>>` podado a 90 días; `pending: { t, at }[]` |
| `areas.ts` | `uniquePhrases`, `scanAll` | conservan el `at` de cada frase |
| `areas.ts` | `addReadings` | `x` suma 1 por frase; `occ` suma `peso / k` en el día de la frase |
| `areas.ts` | `scoreOf`, `reachedAnchor`, `evidencePoints`, `AreaCuts.points/repeat/saturation` | se reemplazan por `expertiseOf(hist)` y `occupationOf(store, now)` |
| `areas.ts` | `areaScores.blend`, `perfilOf` | según 2.2 y 2.3 |
| `areas.ts` | `areasDeep` | últimos 90 días completos (tope 1 000); el resto, muestreo parejo hasta `DEEP_CAP` |
| `areas.ts` | evidencia guardada | condición `e ≥ 3` |
| `areas-view.ts` | `teamAreas` | promedia solo `areas.v` que empiecen con `r3.` |
| `areas-golden.ts` | `AREAS_GOLDEN.expected` | pares `[o, e]`; volver a correr |
| `baseline-areas-fixtures.ts` | `R1`, `scoreR1`, `blendR1`, `SUB_CASES`, `AREA_CASES` | fórmula real, regenerados |

## 3. Métricas, categorías y ADN (con el mismo estándar)

| # | Elemento | Problema | Cambio |
|---|---|---|---|
| M1 | `rubric.ts:CODE_METRICS`: `adopcion`, `frecuencia`, `jornada` (+`sesiones`), `profundidad`, `consumo`, `escritorio` | Miden tiempo y volumen | `scored: false`; se muestran como «Intensidad» |
| M2 | `rubric.ts:WEIGHTS` | Herramienta 0,3 y Valor 0,2 contradicen «resultados de negocio» | `{ herramienta: 0.2, estructura: 0.3, sistema: 0.2, valor: 0.3 }` |
| M3 | `objetivo` nivel 5 | Es un prompt básico bien hecho, no Referente | 4 = propósito, resultado y quién lo usa · 5 = además lo liga a un indicador de negocio y dice qué queda fuera |
| M4 | `metrica_exito` nivel 5 | Es una meta SMART | 4 = indicador, meta y plazo · 5 = además fija el umbral para abandonar o escalar y el indicador que no debe empeorar |
| M5 | `linea_base` nivel 5 | No separa Senior de Referente | 4 = dato con fuente · 5 = con fuente, periodo y variación normal |
| M6 | `precision` nivel 5 | El modelo es generoso | 4 = exacto en dónde, qué y cuánto · 5 = además da el caso que reproduce el problema y lo que no se toca |
| M7 | `descubrimiento`, `exploracion` nivel 1 | Penalizan a quien ya sabe | Si la persona entrega contexto y decisión sin dudar: `null`, no 1 |
| M8 | `SCORE_CUTS`, `CATEGORY_CUTS` | El 10 lee «Sin evidencia» | Primer corte en 5 |
| M9 | `ARCHETYPE_CUTS`, `PAIR_CUTS` | Exigen días al tope: es antigüedad | Quitar la seniority de arquetipo y par; `pairOk = profile.named` |
| M10 | `talent-score.ts:TALENT.offHours` | Multiplica × 1,5 por la hora del día, no por talento | `offHours: 1` |
| M11 | `COCREATION_CUTS` + `TALENT_RULES` | Mide frecuencia de señales | Graduar `c1`–`c3` y medir por el decil superior |
| M12 | `score.ts:remembered`, `dayText`, `realMemory` | No guardan versión de rúbrica | `RUBRIC_VERSION`; al cambiar, borrar las métricas de texto de esos stores |

## 4. Casos de prueba

| Persona | Subárea | Ocupación | Expertise | Perfil |
|---|---|---|---|---|
| Analista básico de tiempo completo · 400/500 frases en competencia · `[300, 95, 5, 0, 0, 0]` | `mercado` / `bi` | 80 / 10 | 28 (Junior) / 10–25 | Especialista |
| Director experto · 40 frases, 9 de estrategia profundas · `[0, 0, 2, 3, 4, 0]` | `estrategia` / `fpa` | 23 / 15 | 90 (Referente) / 70 | Especialista |
| Generalista · 200 frases en 4 áreas · por subárea `[10, 25, 14, 1, 0, 0]` | 4 subáreas | 20–30 cada una | 50 cada una | Generalista |
| Junior recién egresado · 60/70 en prospección · `[57, 3, 0, 0, 0, 0]` | `prospeccion` | 86 | 18 (Junior) | Especialista |
| Doctoral · 120/200 en datos · `[0, 0, 54, 40, 20, 6]` | `datos_ia` | 60 | 95 (Doctoral) | Especialista |
| Sin evidencia · 12 frases de higiene | todas | – | – | Sin evidencia |

Casos de borde:
- 1 frase doctoral sola → 33.
- 3 frases «arma el taller de…» → 25 o menos.
- 6 000 frases con 1 profunda muestreada → 45 o menos.

## 5. Impacto y orden

| Cambio | Qué invalida | Costo |
|---|---|---|
| `r3` | Cada instalación repite su cálculo profundo | Hasta 50 llamadas a Haiku por instalación, con caché de prefijo |
| Store con fechas | Mismo recálculo | Incluido |
| Fórmulas y `b3` | Nada | 0 |
| `areas.v = 'r3.b3'` | El promedio del equipo mezcla r2 y r3 | Se filtra por `v` |
| M3–M7, M11 | Mezclan lecturas viejas y nuevas | Requieren M12 antes |
| M1, M2, M8 | Mueven el ranking de todos | Decisión de Tomás |

Orden: store y fórmulas con pruebas → prompt r3 y corrida golden → cortes, vista y renombre → publicar.

## 6. Plan

- **0.6.2:**
  - renombre;
  - r3 con `o`/`e`;
  - store con fechas, `expertiseOf` y `occupationOf`;
  - área sin mezcla y perfil por Ocupación;
  - `b3`;
  - muestreo de 90 días;
  - fixtures con la fórmula real;
  - filtro por `v`;
  - M10.
- **Decisiones de Tomás:**
  - `PHRASE_MAX` 220 → 600 solo si falla la corrida golden r3.
  - M1 y M2 en 0.6.3, con aviso al equipo.
- **0.6.3 o después:**
  - M12, luego M3–M7;
  - M8;
  - M9 y M11;
  - actualizar `docs/0B_LINEA_BASE_X100_MASTERS.md` §4.2, §4.4 y §7.
