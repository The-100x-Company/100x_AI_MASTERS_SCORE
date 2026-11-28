# Handover hilo E · Líneas base por seniority (x100-masters)

- Repo: `C:\100x\01_APPS\ISM_APP_CLAUDEMODS` · worktree `.claude/worktrees/masters-baseline-03eb81` · rama `claude/masters-baseline-03eb81`.
- Fecha: 2026-11-28. Sin publicar, sin release, sin merge a `main`, sin migraciones.
- Detalle de la escala, la curva y los cortes: `docs/0B_LINEA_BASE_X100_MASTERS.md`.

## Hecho

| Ítem | Archivo | Estado |
|---|---|---|
| E1 escala única (5 niveles, definición observable, 2 ejemplos) | `hooks/baseline.ts` (`SENIORITY`), `hooks/rubric.ts` (`TIERS`) | Hecho |
| Curva anclada 25 · 45 · 70 · 90 | `hooks/baseline.ts` (`CURVE`, `levelToPercent`), `hooks/score.ts` (`toPercent`, `tierOf`) | Hecho |
| E2 cortes por dimensión con fuente y separación | `hooks/baseline.ts` (`NOTES`, `DIMENSIONS`, `NOT_SEPARATING`) | Hecho |
| Cortes recalibrados: Variedad y Conectores | `hooks/rubric.ts` | Hecho |
| ADN por seniority | `hooks/baseline.ts` (`talentSeniority`), `hooks/talent-score.ts` (campo `seniority`) | Hecho |
| E3 personas sintéticas y prueba | `hooks/baseline-personas.ts`, `hooks/baseline.test.ts` | Hecho |
| E3 áreas: personas y anclas esperadas | `hooks/baseline-areas-fixtures.ts` | Hecho, sin conectar |
| E4 `BASELINE` exportado | `hooks/baseline.ts` | Hecho, sin dibujar |
| Etiqueta de reglas de código | `score.ts`: `reglas-v3` → `reglas-v4` | Hecho |

## Pruebas

- `claude plugin test plugins/x100-masters`: 15 pasan, 0 fallan (8 nuevas en `baseline.test.ts`).
- `claude plugin validate plugins/x100-masters`: pasa. Única advertencia: la línea de instalación del README (dueño: hilo B).
- `tsc` con los tipos del motor de referencia: 0 errores.

## Impacto en el ranking actual

Recalculado en SQL de solo lectura sobre el último envío por persona (18 personas, 12 con 0.5.x). Aplica la curva nueva y los cortes nuevos de Variedad y Conectores. Aproximado: usa niveles redondeados del envío. El recálculo con la curva vieja reproduce el puntaje guardado con ± 2.

| Medida | Momento actual | Nivel real |
|---|---|---|
| Cambio por persona (0.5.x) | +3 a +8, mediana +7 | +4 a +7, mediana +6 |
| Orden del ranking | Movimientos de 1–2 lugares entre empates cercanos (lugares 3 a 9) | Sin cambio |
| Máximo del equipo | 45 → 52 | 61 → 67 |

Distribución por nivel real con los nombres nuevos (12 personas con 0.5.x):

| Nivel | Personas |
|---|---|
| Referente (80+) | 0 |
| Senior (57,5–80) | 1 |
| Semi-senior (35–57,5) | 6 |
| Junior (12,5–35) | 5 |

- Todos suben porque la curva vieja castigaba más los niveles 2–4 (nivel 3: 38 → 45).
- Nadie llega a Referente: coherente con los datos (Retorno, Recursividad y Cierre casi en 1–2 para todos).

## Lo que debe conectar la integración

- **Anillos (E4, hilo A).** En cada Spiderweb, dibujar dos polígonos con `BASELINE.dimensions[id].junior.level` y `.senior.level` (el radio del portal es `level / 5`). En categorías usar `BASELINE.categories[cat].junior.percent` / `.senior.percent`. Estilo sugerido: línea punteada fina, color de tinta 3, sin relleno.
- **Nombres de nivel.** `tier` / `nivel` ahora es Sin evidencia · Junior · Semi-senior · Senior · Referente. Los envíos viejos en Supabase traen Inicial · Básico · Competente · Avanzado · Experto hasta que cada persona vuelva a enviar. Opción: en `visuals.ts`, mapear el nombre viejo al nuevo por posición.
- **Versión.** Subir a 0.6.0: el puntaje cambia para todos el día que se publique. Avisar al equipo con una línea («la escala ahora es de seniority; todos suben ~6 puntos; el orden casi no cambia»).
- **Checklist.** La línea vigente «Curva ácida: un 80 crudo se ve como ~72» pasa a «Curva anclada por seniority: Junior 25 · Semi-senior 45 · Senior 70 · Referente 90; nunca arriba de la recta (un 80 crudo se ve 76)».
- **Áreas (hilo D).** Usar `SENIORITY` (0–4) de `baseline.ts` como anclas de `areas-rubric.ts`. Conectar `AREA_PERSONAS` de `baseline-areas-fixtures.ts` a `areas-golden.ts` o a su prueba: cada caso trae área, subárea, prompt, `does`, `thinks` y ancla; `expected` trae el ancla final por subárea.
- **ADN en el ranking (opcional).** `talentProfile().seniority` existe en la máquina. No viaja: `TeamTalent` y `talentOf()` de `register.tsx` no lo envían. Si se quiere en el ranking, agregar `seniority` a `TeamTalent` y a `talentOf()`.
- **Prompts de Haiku y Sonnet.** Sin cambio: la caché de prompts no se invalida.

## Decisiones de Tomás

- **¿Frecuencia y Escritorio con peso 0?** No separan niveles (todos en 4–5).
  - Recomendado: peso 0 desde 0.6.0 y seguir midiéndolas, sin sumar.
  - Alternativa: dejarlas como están y revisar con 30 personas.
  - Alternativa: quitarlas del Spiderweb.
- **¿Se ve «Junior» en el ranking de toda la empresa?** Es la escala pedida, pero etiqueta personas frente a sus pares.
  - Recomendado: sí en «Mi nivel»; en el Ranking mostrar solo el número y el nivel al pasar el cursor.
  - Alternativa: mostrarlo en ambos.
- **Curva:** la regla vigente (80 → 72) choca con el anclaje pedido (80 → 76). Se siguió el anclaje del hilo E.
  - Recomendado: aceptar 76.

## Pendientes y riesgos

- **Comandos en 0 para todos** (máx 0,006): probable falla de captura en vivo `[?]`. Revisar en `register.tsx` si el prompt de un `/comando` llega como texto que empieza con `/`. Fuera de mi alcance (archivo del hilo C/A).
- **Referencias (`contexto`) con correlación negativa:** revisar la regex `FILE` con transcripts reales.
- **Cortes `[?]`:** Adopción, Jornada, Memoria, ADN y la mayoría de las tasas de texto son razonados. Recalibrar con 30+ personas y 30 días de 0.6.0.
- **n = 12:** las correlaciones son indicativas.
