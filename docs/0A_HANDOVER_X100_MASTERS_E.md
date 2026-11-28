# Handover hilo E · Líneas base por seniority (x100-masters)

- Repo: `C:\100x\01_APPS\ISM_APP_CLAUDEMODS` · worktree `.claude/worktrees/masters-baseline-03eb81` · rama `claude/masters-baseline-03eb81`.
- Fecha: 2026-11-28. Sin publicar, sin release, sin merge a `main`, sin migraciones.
- Detalle de escala, curva, mesa de asesores y cortes: `docs/0B_LINEA_BASE_X100_MASTERS.md`.
- Propuestas completas de los 5 asesores y scripts de consolidación: carpeta de notas compartidas, `mesa_asesores_x100_masters/`.

## Hecho

| Ítem | Archivo | Estado |
|---|---|---|
| E1 escala única (5 niveles, definición observable, 2 ejemplos) | `hooks/baseline.ts` (`SENIORITY`), `hooks/rubric.ts` (`TIERS`) | Hecho |
| Curva anclada 25 · 45 · 70 · 90 | `baseline.ts` (`CURVE`), `score.ts` (`toPercent`, `tierOf`, `realTierOf`) | Hecho |
| Mesa de 5 asesores Opus: 110 elementos (mediana, consenso, disenso) | `hooks/baseline-table.ts` (generado), doc §4 | Hecho |
| Cortes de código de la mesa en el motor | `rubric.ts` lee `DIM_CUTS` | Hecho |
| Bandas por categoría, nivel momentáneo y nivel real | `baseline.ts` (`categorySeniorityOf`, `realSeniorityOf`) | Hecho |
| ADN: 11 arquetipos, par y co-creación | `baseline.ts`, `talent-score.ts` (`seniority`) | Hecho |
| Mínimos: ADN 40 puntos en 7 días; confianza real 10 días; «crack» con confianza 1 | `baseline.ts` (`MINIMUMS`) → `talent-score.ts`, `score.ts` | Hecho |
| Segmentos top / mid / low absolutos sobre nivel real | `baseline.ts` (`SEGMENTS`, `segmentOf`) | Hecho, sin conectar a la vista |
| Áreas: cortes de 41 subáreas y 8 áreas, 196 casos, perfil | `baseline-areas-fixtures.ts` | Hecho, sin conectar |
| E3 personas derivadas de los cortes; prueba al 100 % | `baseline-personas.ts`, `baseline.test.ts` | Hecho |
| E4 `BASELINE` con anillos y todos los cortes | `baseline.ts` | Hecho, sin dibujar |

## Pruebas

- `claude plugin test plugins/x100-masters`: 18 pasan, 0 fallan (11 en `baseline.test.ts`).
- `claude plugin validate plugins/x100-masters`: pasa.
- `tsc` con los tipos del motor de referencia: 0 errores.

## Impacto en el ranking actual

Recalculado en SQL de solo lectura sobre el último envío por persona con 0.5.x (12 personas): curva nueva y cortes de código de la mesa. Aproximado: usa niveles redondeados y los valores de 45 días del envío.

| Medida | Nivel momentáneo | Nivel real |
|---|---|---|
| Cambio por persona | +3 a +10, mediana +7 | +3 a +11, mediana +6 |
| Orden del ranking | cambios de 1–3 lugares entre empates cercanos | un solo cruce (lugares 6 y 7) |
| Máximo del equipo | 45 → 54 | 61 → 67 |

| Nivel real | Personas | Segmento nuevo | Personas |
|---|---|---|---|
| Referente | 0 | top (≥ 57,5) | 1 |
| Senior | 1 | mid | 8 |
| Semi-senior | 6 | low (< 30) | 3 |
| Junior | 5 | | |

## Lo que debe conectar la integración

- **Anillos (E4, hilo A).** En cada Spiderweb, dos polígonos con `BASELINE.dimensions[id].junior.level` y `.senior.level` (radio `level / 5`). En categorías: `BASELINE.categories[cat].junior.percent` / `.senior.percent`. Estilo: línea punteada fina, tinta 3, sin relleno.
- **Nombres de nivel.** `tier` / `nivel` ahora es Sin evidencia · Junior · Semi-senior · Senior · Referente. El nivel real usa sus propias bandas (`realTierOf`). Los envíos viejos traen Inicial…Experto hasta que cada persona reenvíe: mapear por posición en `visuals.ts`.
- **Segmentos (hilo A).** En `visuals.ts`, reemplazar p80 / p20 por `SEGMENTS` (top ≥ 57,5, low < 30 sobre nivel real). Es el criterio de 4 de 5 asesores.
- **Áreas (hilo D).**
  - Cortes de 41 subáreas y 8 áreas: `BASELINE.areas`, o `SUB_CUTS` / `AREA_CUTS` de `baseline-table.ts`.
  - Casos `SUB_CASES` / `AREA_CASES`: conectarlos a su prueba con `scoreOf` real en vez del espejo `scoreR1` / `blendR1`. El espejo copia r1: saturación 600 y segunda subárea a la mitad del espacio libre.
  - Umbral de área fuerte: 41, no 25 (`AREA_PROFILE`).
  - Agregar el ancla «lo enseña o lo transforma» (4 de 5 asesores): hoy Referente en un área sale solo de volumen.
- **Versión.** Subir a 0.6.0: el puntaje cambia para todos al publicar. Aviso sugerido al equipo: «la escala ahora es de seniority; todos suben ~7 puntos; el orden casi no cambia».
- **Checklist.** La línea «Curva ácida: un 80 crudo se ve como ~72» pasa a «Curva anclada por seniority: Junior 25 · Semi-senior 45 · Senior 70 · Referente 90; nunca arriba de la recta (un 80 crudo se ve 76)».
- **ADN en el ranking (opcional).** `talentProfile().seniority` no viaja (`TeamTalent`, `talentOf()` en `register.tsx`). Para calibrar el ADN hay que enviar `points` y `cocreation`; sin eso, la mesa no pudo usar datos reales.
- **Prompts de Haiku y Sonnet.** Sin cambio: la caché no se invalida.

## Decisiones de Tomás

- **¿Frecuencia, Escritorio y Comandos con peso 0?** No separan niveles; Comandos además parece mal capturado.
  - Recomendado: peso 0 desde 0.6.0, se siguen midiendo.
  - Alternativa: dejarlas y revisar con 30 personas.
- **¿Se ve «Junior» frente a todo el equipo en el Ranking?**
  - Recomendado: el nombre del nivel en «Mi nivel»; en el Ranking el número y el nivel al pasar el cursor.
  - Alternativa: mostrarlo en ambos.
- **Nivel momentáneo con poco volumen.** Con menos de 10 días activos, las dimensiones de eventos raros leen ~1 aunque el periodo diga Junior (doc §5.2).
  - Recomendado: con menos de 10 días activos, usar el valor del periodo de 30 días.
  - Alternativa: dejarlo así y explicarlo en la burbuja ⓘ.
- **Curva:** la regla vigente (80 → 72) choca con el anclaje pedido (80 → 76). Se siguió el anclaje.
  - Recomendado: aceptar 76.

## Pendientes y riesgos

- **46 de 110 elementos sin consenso:** sobre todo texto, ADN y algunas subáreas técnicas. La mediana decide; el disenso está en el doc §4.2.
- **Sin línea base todavía** (doc §4.4):
  - pesos por categoría;
  - día ligero y regla de recurrencia;
  - tendencia del nivel real;
  - «apto» por subárea;
  - mínimo de frases de áreas;
  - estabilidad del par;
  - denominador de texto;
  - sesgo por rol.
- **Comandos en 0 para todos:** revisar la captura en `register.tsx` (fuera de mi alcance).
- **Anclas Junior redactadas como ausencia en `rubric.ts`:** reescribirlas invalida la caché de Haiku; queda para la integración.
- **n = 12:** las correlaciones y la calibración de datos son indicativas. Recalibrar con 30+ personas y 30 días de 0.6.0, volviendo a correr la mesa (`consolida.py`).
