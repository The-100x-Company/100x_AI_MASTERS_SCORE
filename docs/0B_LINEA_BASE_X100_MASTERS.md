# Línea base por seniority «Tu AI Score» (x100-masters)

Hilo E, 2026-11-28. Código: `plugins/x100-masters/hooks/baseline.ts` (escala, curva, cortes, `BASELINE`), `baseline-personas.ts` y `baseline-areas-fixtures.ts` (personas sintéticas), `baseline.test.ts` (prueba).
Versión de línea base: `e1-2026-11-28+mesa-2026-11-28`. Cortes: `hooks/baseline-table.ts`, generado por la mesa de asesores (sección 4); es la única fuente para el motor, la prueba y este documento.

## 1. Escala E1

Una sola escala para las 41 dimensiones, el ADN de talento y las áreas de negocio. El nivel de métrica 1–5 del motor es E1 + 1.

| E1 | Nombre | Nivel métrica | Puntaje típico | Banda 0–100 | Qué se observa | Ejemplo 1 | Ejemplo 2 |
|---|---|---|---|---|---|---|---|
| 0 | Sin evidencia | 1 | 0 | 0 – 12,5 | Los datos no muestran la conducta. | «hola» | «hazme un correo» |
| 1 | Junior | 2 | 25 | 12,5 – 35 | Toca el tema: pide el entregable suelto, poco contexto, acepta la primera respuesta. | «Hazme una tabla con las ventas del mes» | «Corrige la ortografía de este texto y déjalo más formal» |
| 2 | Semi-senior | 3 | 45 | 35 – 57,5 | Lo ejecuta: propósito y contexto básico, nombra el archivo, corrige un detalle, pide revisar. | «Arma el reporte de cobranza de octubre para la junta del lunes con @cobranza_oct.xlsx, separado por sucursal» | «Revisa que los totales cuadren con el corte de caja antes de mandármelo» |
| 3 | Senior | 4 | 70 | 57,5 – 80 | Lo dirige o lo diseña: spec antes, criterios verificables, pide evidencia, delega y automatiza. | «Antes de construir, entrevístame y escribe la spec. Está terminado cuando el conteo cuadre con el inventario y me muestres la consulta» | «Programa esta revisión cada lunes a las 8:00 y avísame solo si la conversión de leads baja de 12 %» |
| 4 | Referente | 5 | 90 | 80 – 100 | Lo enseña o lo transforma: su forma de trabajar se vuelve sistema que otros usan; mide retorno y cierra el ciclo. | «Convierte este proceso en un skill para todas las sucursales, con su prueba de pasa o falla, y define cómo medir si bajó el tiempo de ciclo» | «Lanza un agente que construya y otro que lo revise contra la spec; compara el tiempo de entrega con la línea base de octubre y ajusta» |

- Cada dimensión de texto ya trae sus 5 anclas en `rubric.ts` (`TEXT_METRICS.levels`): el ancla 1 es «Sin evidencia», la 5 es «Referente».
- El nombre de nivel (`tier`) pasa de Inicial · Básico · Competente · Avanzado · Experto a estos cinco nombres.

## 2. Cómo se calcula hoy

- **Fuente de cada dimensión.**
  - `conteo`: herramientas y eventos que ven los hooks (subagentes, conectores, tareas programadas, escrituras a memoria, Esc).
  - `regex`: el texto del prompt contra un patrón (`FILE` para Referencias, `PLAN` para Especificación, `/` inicial para Comandos).
  - `modelo`: Haiku califica cada ventana de 10 prompts contra las anclas; Sonnet recalibra una vez al día. Cada ventana de Haiku mueve un tercio; la lectura de Sonnet del día gana.
- **Nivel por métrica de código.** Valor de los últimos 30 días cortado por 4 umbrales: bajo el primero = 1, en el último o arriba = 5. Jornada promedia dos cortes: horas por día `[0,5 · 1 · 3 · 6]` y sesiones por día `[1,5 · 3 · 5 · 8]`.
- **Momento actual.** Promedio del nivel diario de los últimos 10 días activos. El nivel diario de código sale de los 30 días previos a ese día.
- **Nivel real.** (0.8.0) El nivel más alto alcanzado al menos 10 días de los últimos 60, con al menos 3 de esos días dentro de una misma ventana de 15 días de calendario. Un día cuenta una vez aunque el nivel se alcance varias veces en él. Se recuerda 180 días. (0.5.0 a 0.7.x: 4 veces en 45 días, 2 a menos de 10 días, 120 días.) Los días ligeros (< 8 prompts o < 50 mil tokens) no cuentan. Adopción y Variedad se miden sobre el periodo completo. Nunca queda bajo el momento actual.
- **Categoría y puntaje.** Promedio de niveles de la categoría → curva 0–100 (sección 3). Puntaje = Herramienta 30 % · Estructura 30 % · Sistema 20 % · Valor 20 %.
- **ADN de talento.** Haiku etiqueta cada prompt: higiene (peso 0,05), delegación (0,25) o co-creación (1); fuera de horario × 1,5; hasta 2 de los 10 arquetipos + Learner (el segundo vale la mitad); tope de 6 puntos por día y eje; 90 días. Listo con 40 puntos en 7 días (antes 30 en 5; mesa de asesores). No toca el puntaje.

## 3. Curva 0–100 anclada

Tramos lineales por los anclajes: nivel promedio 1 → 0, 2 → 25, 3 → 45, 4 → 70, 5 → 100.

| Nivel promedio | 0.5.x: x·(1+x)/2 | 0.6: anclada | Recta, sin curva |
|---|---|---|---|
| 2 | 16 | 25 | 25 |
| 3 | 38 | 45 | 50 |
| 4 | 66 | 70 | 75 |
| 4,2 | 72 | 76 | 80 |
| 4,6 | 88 | 88 | 90 |
| 5 | 100 | 100 | 100 |

- **Por qué 5 → 100 y Referente ≈ 90.** Una persona real es dispareja: el Junior típico promedia ~2, el Senior ~4. El Referente promedia ~4,6, porque 5 es el techo y ninguna dimensión compensa las que quedan en 4. La persona Referente de la prueba da 92.
- **Sigue ácida.** Nunca queda arriba de la recta. Cambio frente a la regla vigente de 0.5.0: un 80 crudo se ve 76, no 72.
- **Bandas.** Punto medio entre anclajes: 12,5 · 35 · 57,5 · 80. El «crack» del nivel real (80+) coincide con la banda Referente.

## 4. Mesa de asesores: cortes de todo lo que se evalúa (E2)

### 4.1 Método

- **Mesa.** 5 subagentes Opus, cada uno con un perfil:
  - investigador de adopción de IA en empresas;
  - líder de prompt engineering y AI enablement;
  - psicólogo organizacional (competencias y seniority);
  - líder de operaciones de negocio;
  - científico de datos (calibra contra `x100_masters.envios`, solo agregados y solo `SELECT`).
- **Propuesta.** Cada asesor propuso, por elemento, dónde empieza Junior, Semi-senior, Senior y Referente, con razón y fuente. Podía abstenerse fuera de su experiencia. Operaciones se abstuvo en dimensiones de código y ADN.
- **Consolidación.**
  - Cada corte es la **mediana** de las propuestas.
  - **Consenso:** Sí = todas a ≤ 20 % de la mediana · Parcial = ≤ 50 % (o menos de 3 propuestas) · No = alguna a más de 50 %.
  - **Disenso:** toda propuesta a más de 30 % de la mediana, con su corte y su razón.
- **Corrección a mitad de la mesa.** El brief pedía cortes ascendentes en las dimensiones de texto. Con la unidad «% de prompts con el ancla del nivel o arriba», los cortes naturales **bajan**, porque cada nivel es más raro. Los asesores rehicieron esas 21 dimensiones con la unidad corregida, y la mediana de texto no se reordena.
- **Resultado.** 110 elementos: 10 con consenso, 54 parcial, 46 sin consenso. Todos tienen corte (mediana) y el disenso queda escrito.
- **Uso en el motor.**
  - Los cortes de código entran directo a `rubric.ts` y cambian el puntaje.
  - Las bandas de categoría, de nivel momentáneo y de nivel real dan el nombre de nivel.
  - Los cortes de texto, ADN y áreas son la línea base contra la que se calibra el modelo y se prueban las personas sintéticas. No cambian el puntaje de hoy: el texto lo sigue leyendo Haiku contra sus anclas.
  - El puntaje de áreas lo calcula el hilo D.

### 4.2 Tabla consolidada

Unidad y escala de cada grupo en su encabezado. Elemento | cortes Junior · Semi-senior · Senior · Referente | consenso (número de asesores que propusieron) | disenso | fuente.

#### Dimensiones de código (unidad de la métrica)

| Elemento | Junior | Semi-senior | Senior | Referente | Consenso (asesores) | Disenso | Fuente |
|---|---|---|---|---|---|---|---|
| Adopción `adopcion` | 3 | 8 | 16 | 22 | Parcial (5) | Psicología: 4 · 10 · 16 · 21 — Referente = todos los días hábiles; pedir más premia fines de semana y castiga a quien descansa.<br>Operaciones: 4 · 8 · 15 · 22 — Una vez por semana, dos, día hábil sí y no, todos los días hábiles; en agencias se trabaja sábado.<br>Datos: 2 · 8 · 16 · 26 — Real p10 2, p40 16, p75 28. Junior exige 2 días (1 día es ruido); Referente usa también fines de semana. | [apps.dtic.mil/ADA084551](https://apps.dtic.mil/sti/citations/ADA084551) · [bcg.com/ai-at-work-why-strategy-matters-more-tha](https://www.bcg.com/publications/2026/ai-at-work-why-strategy-matters-more-than-tools) · `[?]` parcial |
| Frecuencia `frecuencia` | 0,3 | 0,5 | 0,66 | 0,81 | No (4) | Adopción IA: 0,5 · 0,7 · 0,85 · 0,95 — No separa: casi todos conversan seguido. Cortes altos para no regalar nivel; recomiendo peso 0.<br>Enablement: 0,1 · 0,3 · 0,5 · 0,7 — No separa (p25 0,73); dejo cortes y recomiendo peso 0: mide estar en conversación, no criterio.<br>Psicología: 0,1 · 0,3 · 0,5 · 0,7 — Mide estar en conversación, no pericia (r 0,05); conservar cortes y peso 0 en el puntaje.<br>Datos: 0,5 · 0,72 · 0,82 · 0,92 — Cortes en p10, p25, p60, p90 (rango 0,52-0,93). r 0,05: no mide seniority; recomiendo peso 0. | `[?]` |
| Jornada `jornada` | 0,75 | 2,25 | 4 | 6 | Parcial (4) | Adopción IA: 1 · 3 · 5,5 · 8 — Mediana real 4,7 h ya era Senior; Senior pide jornada larga, Referente 8 h es raro.<br>Enablement: 0,5 · 1,5 · 3 · 5 — Más horas no es más seniority; Referente ya integra Claude a media jornada. Dimensión débil.<br>Psicología: 0,5 · 1,5 · 3 · 5 — Horas no son pericia; tope en 5 h para no premiar sobrejornada ni castigar medio tiempo.<br>Datos: 1 · 3 · 5 · 7 — Horas: p10 1,2, p25 3,5, p60 4,9, p90 6,7. Con cortes actuales la mediana ya es Senior. | `[?]` |
| Profundidad `profundidad` | 2 | 4 | 8 | 15 | Parcial (4) | Psicología: 3 · 5 · 10 · 20 — Constructo no monótono: sesiones enormes indican falta de /clear; Referente baja de 41 a 20. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · `[?]` parcial |
| Consumo `consumo` | 75 mil | 300 mil | 1,5 M | 5 M | Parcial (4) | Adopción IA: 50 mil · 300 mil · 1,5 M · 5 M — Separa pero premia gasto; la mediana queda Semi-senior y solo el uso intensivo llega a Referente.<br>Enablement: 50 mil · 300 mil · 1,5 M · 5 M — Junior igual al corte de día ligero; premia gasto, recomiendo bajarle peso.<br>Psicología: 100 mil · 400 mil · 1,5 M · 5 M — Mide insumo, no resultado; mediana queda Semi y Referente sigue raro. Peso bajo recomendado.<br>Datos: 100 mil · 300 mil · 1 M · 4 M — Semi en p20 (336 mil); Senior en el hueco natural 650 mil-2,2 M; Referente sobre p90 (3,6 M). | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · `[?]` parcial |
| Variedad `variedad` | 9 | 19 | 31 | 46,5 | Sí (4) | — | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · `[?]` parcial |
| Referencias `contexto` | 0,02 | 0,08 | 0,18 | 0,35 | Parcial (4) | Adopción IA: 0,03 · 0,08 · 0,18 · 0,35 — No separa en negocio (pegan texto). Mediana 0,10 queda Semi-senior; revisar la regex. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · `[?]` parcial |
| Especificación `planificacion` | 0,5 | 1,5 | 4 | 8 | Parcial (4) | Adopción IA: 0,5 · 2 · 4,5 · 10 — Consultar el enfoque antes ocurre en 10 % de conversaciones; por 100 prompts ronda 2. Mediana Semi-senior. | [academy.claude.com/the-ai-fluency-index](https://academy.claude.com/tutorials/the-ai-fluency-index) · [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · `[?]` parcial |
| Skills `skills` | 0,2 | 0,75 | 2 | 5 | Parcial (4) | Enablement: 0,2 · 1 · 3 · 6 — Claude invoca skills solo; usar no es seniority, crearlas sí (Sistematiza). Cortes más altos.<br>Datos: 0,2 · 0,6 · 1,2 · 3 — Grumo en 0,9-1,0 por instalación del equipo; Senior en 1,2 evita partir el grumo. r 0,13. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · `[?]` parcial |
| Conectores `conectores` | 5 | 22,5 | 110 | 500 | Parcial (4) | Enablement: 5 · 30 · 150 · 500 — Las llamadas MCP llegan en ráfagas por tarea; un orden de magnitud por nivel, mediana en Semi-senior. | `[?]` |
| Conducción `conduccion` | 0,4 | 1 | 2,75 | 6 | Parcial (4) | Datos: 0,25 · 0,75 · 1,5 · 4 — 4 en cero; p50 0,7, p75 1,5, p90 3,75. Con 8 nadie era Referente. | [academy.claude.com/the-ai-fluency-index](https://academy.claude.com/tutorials/the-ai-fluency-index) · [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · `[?]` parcial |
| Escritorio `escritorio` | 0,25 | 0,5 | 0,75 | 0,95 | Sí (4) | — | `[?]` |
| Móvil `movil` | 0,05 | 0,15 | 0,3 | 0,5 | Parcial (4) | Adopción IA: 0,03 · 0,1 · 0,25 · 0,4 — Nadie lo usa; seguir sesiones fuera del escritorio es de nicho, cortes bajos para que sea alcanzable. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · `[?]` parcial |
| Artefactos `artefactos` | 0,05 | 0,25 | 0,7 | 2 | No (5) | Adopción IA: 0,05 · 0,25 · 1 · 3 — Solo 12 % de conversaciones producen artefactos; uno diario ya es Senior.<br>Datos: 0,1 · 0,25 · 0,8 · 3 — 4 en cero; p50 0,23, p75 0,89, p90 2,8. Junior exige 2 artefactos en 20 días. | [academy.claude.com/the-ai-fluency-index](https://academy.claude.com/tutorials/the-ai-fluency-index) · `[?]` parcial |
| Nube `nube` | 0,04 | 0,15 | 0,4 | 1,5 | No (4) | Adopción IA: 0,03 · 0,1 · 0,3 · 1 — Ejecución remota la usa una minoría muy chica; el máximo real 0,56 queda Senior.<br>Enablement: 0,03 · 0,1 · 0,3 · 1 — Una rutina en la nube ya es conducta Senior; una diaria es Referente. Cortes más bajos que hoy.<br>Psicología: 0,05 · 0,2 · 0,5 · 2 — Piso casi total; solo suma, nunca resta hasta que el equipo tenga acceso real.<br>Datos: 0,1 · 0,3 · 1 · 3 — 11 de 12 en cero (máx 0,56): no calibrable. Junior exige 2 eventos en 20 días. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · [mckinsey.com/the-state-of-ai](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai) · `[?]` parcial |
| Delegación `delegacion` | 0,1 | 0,5 | 2 | 8 | No (4) | Enablement: 0,2 · 1 · 3 · 10 — Claude ya delega solo a subagentes; el conteo se infla, subo cortes para medir delegación dirigida.<br>Datos: 0,1 · 0,4 · 1 · 5 — 4 en cero; p50 0,18, p75 0,89, p90 1,28, máx 88. Senior = un subagente diario. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · [bcg.com/ai-at-work-momentum-builds-but-gaps-rema](https://www.bcg.com/publications/2025/ai-at-work-momentum-builds-but-gaps-remain) · `[?]` parcial |
| Automatización `automatizacion` | 0,075 | 0,3 | 1 | 3 | Parcial (4) | Adopción IA: 0,05 · 0,3 · 1 · 3 — Mediana 0,4 era Semi-senior alto; automatizar a diario es de la minoría que escala agentes.<br>Enablement: 0,1 · 0,4 · 1 · 3 — Claude lanza Monitor solo; mediana 0,4 debe ser Semi-senior. Separar automatización pedida de la automática.<br>Psicología: 0,05 · 0,25 · 0,75 · 2,5 — Mediana Semi, p75 Senior; Referente exige rutina diaria sostenida, raro pero alcanzable.<br>Datos: 0,1 · 0,3 · 1 · 4 — 4 en cero; p50 0,4, p80 1,1, p90 4,2. Con 2 había 2 Referentes por eventos de monitores. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · [mckinsey.com/the-state-of-ai](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai) · `[?]` parcial |
| Comandos `comandos` | 0,01 | 0,03 | 0,08 | 0,15 | Sí (4) | — | `[?]` |
| Sistematiza `construccion` | 0,05 | 0,275 | 1 | 3,5 | No (4) | Enablement: 0,03 · 0,15 · 0,5 · 2 — Editar un skill o regla por semana ya es Semi-senior en negocio; mantenerlos a diario, Referente.<br>Datos: 0,1 · 0,3 · 1 · 4 — Bimodal: 6 en cero, luego 1,18-1,67, máx 9,6. Junior exige 2 ediciones en 20 días. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · [microsoft.com/2025-the-year-the-frontier-firm-is-born](https://www.microsoft.com/en-us/worklab/work-trend-index/2025-the-year-the-frontier-firm-is-born) · `[?]` parcial |
| Memoria `memoria` | 0,1 | 0,65 | 2 | 5 | No (4) | Datos: 0,2 · 1 · 2,5 · 6 — p50 1,06, p75 2,06, p90 4,1. Con 1,5 había 5 Referentes; posible escritura automática [?]. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · `[?]` parcial |
| Jornada · sesiones/día `jornada_sesiones` | 1 | 2,5 | 5 | 8 | Parcial (1) | — | `[?]` |

#### Dimensiones de texto (% de prompts con el ancla del nivel o arriba; los cortes bajan)

| Elemento | Junior | Semi-senior | Senior | Referente | Consenso (asesores) | Disenso | Fuente |
|---|---|---|---|---|---|---|---|
| Objetivo `objetivo` | 40 | 27,5 | 17,5 | 7,5 | No (4) | Adopción IA: 40 · 30 · 20 · 10 — Base: prompts que abren o redefinen tarea. Meta aclarada en 51 % de conversaciones; audiencia en 17,6 %.<br>Enablement: 60 · 40 · 25 · 10 — Sobre prompts que abren tarea. 51 % de conversaciones aclara meta; 17,6 % define audiencia (Referente).<br>Psicología: 40 · 25 · 15 · 5 — Denominador: encargos nuevos sin higiene. 51 % de conversaciones aclara la meta; decir quién lo usa es raro.<br>Datos: 20 · 12 · 6 · 3 — Mediana real nivel 3 (Semi). ~50 % de conversaciones aclaran meta, ~4,2 prompts/sesión → ~12 % de prompts. | [academy.claude.com/the-ai-fluency-index](https://academy.claude.com/tutorials/the-ai-fluency-index) · [anthropic.com/AI-fluency-index](https://www.anthropic.com/research/AI-fluency-index) |
| Contexto `contexto_negocio` | 40 | 27,5 | 17,5 | 6,5 | No (4) | Enablement: 60 · 40 · 25 · 10 — Sobre prompts que abren tarea. Decir lo ya intentado es raro; restricciones y fuentes, conducta Senior.<br>Datos: 20 · 12 · 6 · 3 — Real p50 nivel 3, p90 4. Conducta de apertura: techo ~24 % de prompts. | [academy.claude.com/the-ai-fluency-index](https://academy.claude.com/tutorials/the-ai-fluency-index) · [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) |
| Criterios `criterios` | 30 | 15 | 8 | 3 | No (4) | Enablement: 40 · 25 · 15 · 5 — Sobre prompts que abren tarea. 30 % de conversaciones fija formato; una prueba de pasa o falla es rara.<br>Datos: 15 · 8 · 4 · 2 — ~30 % de conversaciones fija expectativas → ~8 % de prompts = Semi. Real p50 3, máx 3. | [academy.claude.com/the-ai-fluency-index](https://academy.claude.com/tutorials/the-ai-fluency-index) |
| Excepciones `edge_cases` | 20 | 10 | 5 | 2 | No (4) | Enablement: 25 · 15 · 8 · 3 — Sobre prompts que abren tarea. Enumerar excepciones antes es diseño; media real 2,0.<br>Datos: 10 · 5 · 3 · 1,5 — Real p50 nivel 2, máx 3: conducta rara de apertura. | `[?]` |
| Exploración `exploracion` | 22,5 | 12,5 | 6,5 | 2,5 | No (4) | Psicología: 30 · 15 · 8 · 3 — Denominador: prompts de decisión. Solo 15,8 % de conversaciones cuestiona el razonamiento.<br>Datos: 10 · 5 · 3 · 1,5 — Real p50 2, máx 3; cuestionar al modelo es poco frecuente. | [academy.claude.com/the-ai-fluency-index](https://academy.claude.com/tutorials/the-ai-fluency-index) · [anthropic.com/AI-fluency-index](https://www.anthropic.com/research/AI-fluency-index) |
| Descubrimiento `descubrimiento` | 17,5 | 9 | 4,5 | 2 | No (4) | Datos: 8 · 4 · 2 · 1 — Real p50 2, máx 3, r 0,14: cortes bajos para abrir rango. | [academy.claude.com/the-ai-fluency-index](https://academy.claude.com/tutorials/the-ai-fluency-index) · [anthropic.com/AI-fluency-index](https://www.anthropic.com/research/AI-fluency-index) |
| Verificación `verificacion` | 27,5 | 15 | 8 | 3 | No (4) | Enablement: 30 · 20 · 10 · 5 — Sobre prompts tras una entrega de Claude. Revisar hechos solo 8,7 % por conversación.<br>Datos: 12 · 6 · 3 · 1,5 — Una vez por entrega. Real p50 2, p75 3, r 0,77. | [academy.claude.com/the-ai-fluency-index](https://academy.claude.com/tutorials/the-ai-fluency-index) |
| Iteración `iteracion` | 45 | 27,5 | 12,5 | 4 | No (4) | Adopción IA: 60 · 40 · 20 · 5 — Base: prompts de corrección. Iterar es casi universal (85,7 %); explicar el porqué y replantear, raro.<br>Datos: 30 · 15 · 6 · 2 — ~76 % de prompts son seguimiento; Referente depende de fallas previas. Real p50 3, r 0,06. | [academy.claude.com/the-ai-fluency-index](https://academy.claude.com/tutorials/the-ai-fluency-index) · [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) |
| Descomposición `descomposicion` | 30 | 20 | 10 | 4 | Parcial (4) | Enablement: 40 · 25 · 15 · 5 — Sobre prompts que abren tarea. Fases con entregables solo aplican a trabajo grande.<br>Datos: 15 · 10 · 5 · 2 — Apertura de tarea. Real p50 3, máx 4, r 0,74. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) |
| Precisión `precision` | 60 | 42,5 | 27,5 | 12,5 | Parcial (4) | Psicología: 50 · 35 · 20 · 8 — Denominador: encargos nuevos. Modelo indulgente (media 3,6): cortes altos corrigen el techo artificial. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · `[?]` parcial |
| Documentación `documentacion` | 13 | 6,5 | 3,25 | 1,35 | No (4) | Adopción IA: 6 · 3 · 1,5 · 0,5 — Base: todos los prompts; pedir registro ocurre al cierre de sesión, pocas veces. Convertirlo en skill, raro.<br>Enablement: 30 · 15 · 8 · 3 — Sobre prompts que cierran sesión o tarea. Convertir lo aprendido en skill es esporádico.<br>Psicología: 20 · 10 · 5 · 2 — Denominador: prompts de cierre de tarea o sesión. Volverlo regla o skill pasa pocas veces.<br>Datos: 6 · 3 · 1,5 · 0,7 — Conducta de cierre, rara. Real p50 2, máx 3. Piso de 2 prompts. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · `[?]` parcial |
| SOPs `sops` | 20 | 11,5 | 6 | 2,25 | No (4) | Adopción IA: 15 · 8 · 4 · 1,5 — Base: prompts que abren tarea repetida. Skills como procedimiento apenas empiezan en empresas.<br>Enablement: 30 · 20 · 10 · 5 — Sobre prompts que abren una tarea repetida. Mejor medir invocación de skills propios por código.<br>Psicología: 25 · 15 · 8 · 3 — Denominador: prompts de tareas repetidas. Mantener y versionar SOPs se ve en pocos prompts.<br>Datos: 6 · 3 · 1,5 · 0,7 — Real p50 2, máx 3. Piso de 2 prompts. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · [bcg.com/ai-at-work-why-strategy-matters-more-tha](https://www.bcg.com/publications/2026/ai-at-work-why-strategy-matters-more-than-tools) · `[?]` parcial |
| Loops `loops` | 17,5 | 9 | 4,5 | 2 | No (4) | Enablement: 25 · 12 · 5 · 2 — Sobre prompts que corrigen o tras entrega. Programar loops con criterio de salida es raro; media real 1,75.<br>Datos: 5 · 2,5 · 1,2 · 0,6 — Un loop bien pedido cubre muchos prompts. Real p50 2, máx 3, r 0,84. | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) |
| Recursividad `recursividad` | 7,5 | 4 | 1,75 | 0,8 | No (4) | Adopción IA: 5 · 3 · 1,5 · 0,5 — Base: todos los prompts. Agentes revisores son de minoría muy chica (media real 1,2).<br>Enablement: 10 · 5 · 2 · 1 — Sobre todos los prompts. Un revisor en subagente fresco es práctica oficial; casi nadie llega (media 1,2).<br>Psicología: 10 · 5 · 2 · 1 — Denominador: encargos nuevos. Media real 1,2: agentes que se revisan entre sí son excepcionales.<br>Datos: 3 · 1,5 · 0,8 · 0,6 — Real p50 nivel 1, máx 2. Referente 0,6 % ≈ 2 de ~340 prompts/30 d (piso robusto). | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · [microsoft.com/2025-the-year-the-frontier-firm-is-born](https://www.microsoft.com/en-us/worklab/work-trend-index/2025-the-year-the-frontier-firm-is-born) · `[?]` parcial |
| Generalización `generalizacion` | 12,5 | 7 | 3,5 | 1,5 | No (4) | Adopción IA: 10 · 6 · 3 · 1 — Base: prompts que abren tarea. Pedir la versión general es poco común. [?]<br>Enablement: 15 · 8 · 4 · 2 — Sobre todos los prompts. Pedir la versión general es poco frecuente por naturaleza.<br>Psicología: 15 · 8 · 4 · 2 — Denominador: prompts al resolver un caso. Diseñar agnóstico desde el inicio es raro y valioso.<br>Datos: 6 · 3 · 1,5 · 0,7 — Real p50 2, p75 3, r 0,75. | [apps.dtic.mil/ADA084551](https://apps.dtic.mil/sti/citations/ADA084551) · `[?]` parcial |
| KPIs `kpis` | 25 | 12 | 6 | 2 | No (5) | Enablement: 25 · 15 · 8 · 3 — Sobre prompts que abren tarea. Nombrar indicadores aparece en tareas de análisis; media real 1,8.<br>Operaciones: 25 · 15 · 8 · 4 — Base: prompts que abren tarea o piden decidir (~25 % del total). Nombrar indicadores es frecuente en gerentes;<br>Datos: 8 · 4 · 2 · 1 — Real p50 2, máx 3: Valor es raro en prompts operativos. | `[?]` |
| Meta `metrica_exito` | 20 | 10 | 5 | 2 | No (5) | Operaciones: 20 · 12 · 6 · 3 — Base: prompts que abren tarea o piden decidir (~25 % del total). Meta con indicador aparece en tareas de cambi<br>Datos: 6 · 3 · 1,5 · 0,7 — Real p50 2, máx 2: nadie llega a Senior hoy. | [mckinsey.com/the-state-of-ai](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai) · `[?]` parcial |
| Base `linea_base` | 20 | 10 | 5 | 2 | No (5) | Enablement: 25 · 15 · 8 · 3 — Sobre prompts que abren tarea. El dato aproximado ya es común; medido con fuente, raro.<br>Operaciones: 20 · 12 · 6 · 3 — Base: prompts que abren tarea o piden decidir (~25 % del total). Dato aproximado es común; dato medido con fue<br>Datos: 8 · 4 · 2 · 1 — Real p50 2, p75 2,25, máx 3. | `[?]` |
| Retorno `roi` | 15 | 8 | 4 | 1,5 | No (5) | Enablement: 15 · 8 · 4 · 2 — Sobre prompts que abren tarea. Nadie compara esfuerzo y beneficio hoy (máx 2).<br>Operaciones: 15 · 8 · 4 · 2 — Base: prompts que abren tarea o piden decidir (~25 % del total). Comparar esfuerzo y beneficio cabe solo en de<br>Datos: 4 · 2 · 1 · 0,6 — Real p50 nivel 1, máx 2: casi ausente. Referente con piso de 2 prompts. | [mckinsey.com/the-state-of-ai](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai) · `[?]` parcial |
| Prioridad `prioridad` | 20 | 12 | 6 | 2 | No (5) | Enablement: 25 · 15 · 8 · 3 — Sobre prompts que abren tarea. Ordenar por impacto aparece al planear; es la que más separa.<br>Operaciones: 25 · 15 · 8 · 4 — Base: prompts que abren tarea o piden decidir (~25 % del total). Ordenar por impacto aparece al planear; desca<br>Datos: 8 · 4 · 2 · 1 — Real p50 2, máx 3, r 0,91: la que más separa. | `[?]` |
| Cierre `cierre` | 20 | 10 | 4 | 2 | No (5) | Enablement: 25 · 12 · 6 · 2 — Sobre prompts tras una entrega de Claude. Volver a medir ocurre al final del ciclo; media real 1,9.<br>Operaciones: 40 · 25 · 12 · 6 — Base: prompts que cierran o revisan una entrega. Medir el resultado en 1 de 8 cierres ya es Senior.<br>Datos: 6 · 3 · 1,5 · 0,7 — Real p50 2, máx 3, r 0,10: casi todos suponen que funcionó. | `[?]` |

#### Categorías y niveles (0–100)

| Elemento | Junior | Semi-senior | Senior | Referente | Consenso (asesores) | Disenso | Fuente |
|---|---|---|---|---|---|---|---|
| Categoría herramienta | 15 | 40 | 62 | 85 | Sí (5) | — | [code.claude.com/best-practices](https://code.claude.com/docs/en/best-practices) · [sfia-online.org/responsibilities](https://sfia-online.org/en/sfia-9/responsibilities) · `[?]` parcial |
| Categoría estructura | 12,5 | 35 | 57,5 | 80 | Sí (5) | — | [sfia-online.org/responsibilities](https://sfia-online.org/en/sfia-9/responsibilities) · `[?]` parcial |
| Categoría sistema | 12,5 | 35 | 57,5 | 80 | Sí (5) | — | [sfia-online.org/responsibilities](https://sfia-online.org/en/sfia-9/responsibilities) · [bcg.com/ai-at-work-momentum-builds-but-gaps-rema](https://www.bcg.com/publications/2025/ai-at-work-momentum-builds-but-gaps-remain) · `[?]` parcial |
| Categoría valor | 12,5 | 35 | 57,5 | 80 | Sí (5) | — | [sfia-online.org/responsibilities](https://sfia-online.org/en/sfia-9/responsibilities) · [mckinsey.com/the-state-of-ai](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai) · `[?]` parcial |
| Nivel momentáneo | 12,5 | 35 | 57,5 | 80 | Sí (5) | — | [apps.dtic.mil/ADA084551](https://apps.dtic.mil/sti/citations/ADA084551) · `[?]` parcial |
| Nivel real | 12,5 | 35 | 57,5 | 80 | Sí (5) | — | [apps.dtic.mil/ADA084551](https://apps.dtic.mil/sti/citations/ADA084551) · `[?]` parcial |

#### ADN de talento (puntos en 90 días)

| Elemento | Junior | Semi-senior | Senior | Referente | Consenso (asesores) | Disenso | Fuente |
|---|---|---|---|---|---|---|---|
| Builder (Constructor) (puntos) | 6,5 | 26 | 77,5 | 170 | No (4) | Adopción IA: 15 · 80 · 220 · 400 — Genérico: Referente pide ~74 % del tope de 540 puntos; Senior, uso diario con criterio propio.<br>Enablement: 3 · 10 · 30 · 75 — Constructor es común en Claude Code; cortes genéricos: 30 puntos ≈ 30 prompts co-creados en 90 días.<br>Psicología: 3 · 12 · 35 · 90 — Arquetipo con alta oportunidad en el trabajo; Referente ≈ 15 días al tope diario en 90.<br>Datos: 10 · 40 · 120 · 250 — Estimo ~2 pts/día del eje dominante (~19 prompts/día, flat profile); 90 días ≈ 120. Sin puntos absolutos envia | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Data-Centric (Evidencia y Patrones) (puntos) | 6,5 | 26 | 77,5 | 170 | No (4) | Adopción IA: 15 · 80 · 220 · 400 — Genérico; frecuente entre usuarios de negocio que trabajan con cifras.<br>Enablement: 3 · 10 · 30 · 75 — Traer cifras propias y discutirlas; frecuencia media en la población, cortes genéricos.<br>Psicología: 3 · 12 · 35 · 90 — Arquetipo con alta oportunidad en el trabajo; Referente ≈ 15 días al tope diario en 90.<br>Datos: 10 · 40 · 120 · 250 — Dominante en 3 de 12: tasa base media; misma escalera estimada. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Investigator (Explorador Profundo) (puntos) | 6,5 | 24 | 72,5 | 150 | No (4) | Adopción IA: 10 · 50 · 130 · 240 — Casi nadie lo muestra en el trabajo diario; cortes 40 % más bajos para que sea alcanzable.<br>Enablement: 2 · 7 · 20 · 50 — Raro en la población; cortes más bajos para que el eje no quede siempre vacío.<br>Psicología: 3 · 8 · 25 · 60 — Baja oportunidad en el puesto y posible sesgo del etiquetador; mismos cortes lo harían inalcanzable.<br>Datos: 10 · 40 · 120 · 250 — Casi nadie lo muestra; no bajo cortes: la rareza es señal, no sesgo. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Governance (Guardián de Calidad) (puntos) | 9,5 | 31 | 93 | 195 | No (4) | Adopción IA: 20 · 100 · 260 · 440 — Dominante en 6 de 12: revisar es frecuente en Claude Code. Cortes 25 % más altos.<br>Enablement: 4 · 12 · 36 · 90 — Dominante en 6 de 12: pedir revisión es fácil; cortes más altos para que Senior signifique criterio propio.<br>Psicología: 3 · 12 · 35 · 90 — Arquetipo con alta oportunidad en el trabajo; Referente ≈ 15 días al tope diario en 90.<br>Datos: 15 · 50 · 150 · 300 — Dominante en 6 de 12: tasa base alta, probable sesgo del etiquetador («revisa» = governance). Subo ~25 %. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Architect (Sistémico) (puntos) | 9,5 | 31 | 93 | 195 | No (4) | Adopción IA: 15 · 80 · 220 · 400 — Genérico; ya dominante en 5 de 12, no requiere ajuste.<br>Enablement: 4 · 12 · 36 · 90 — Dominante en 5 de 12 y favorecido por Claude Code; cortes más altos.<br>Psicología: 3 · 12 · 35 · 90 — Arquetipo con alta oportunidad en el trabajo; Referente ≈ 15 días al tope diario en 90.<br>Datos: 15 · 50 · 150 · 300 — Dominante en 5 de 12: tasa base alta; mismo ajuste que governance. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Planner (Orquestador) (puntos) | 6,5 | 26 | 77,5 | 170 | No (4) | Adopción IA: 15 · 80 · 220 · 400 — Genérico; planear con restricciones reales es común en gerentes.<br>Enablement: 3 · 10 · 30 · 75 — Frecuencia media esperada; cortes genéricos.<br>Psicología: 3 · 12 · 35 · 90 — Arquetipo con alta oportunidad en el trabajo; Referente ≈ 15 días al tope diario en 90.<br>Datos: 10 · 40 · 120 · 250 — Sin datos absolutos; escalera general estimada. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Strategist (Visionario) (puntos) | 6,5 | 25 | 75 | 162,5 | No (4) | Adopción IA: 12 · 65 · 175 · 320 — Decisiones grandes aparecen poco en prompts diarios; cortes 20 % más bajos.<br>Enablement: 3 · 10 · 30 · 75 — Las decisiones grandes son menos frecuentes pero pesan; cortes genéricos.<br>Psicología: 3 · 10 · 30 · 75 — Decisiones grandes ocurren poco; oportunidad media, cortes un escalón abajo.<br>Datos: 10 · 40 · 120 · 250 — Sin datos absolutos; escalera general estimada. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Catalyst (Impulsor) (puntos) | 6,5 | 25 | 75 | 162,5 | No (4) | Adopción IA: 12 · 65 · 175 · 320 — Persuadir con objeción nombrada es menos frecuente; cortes 20 % más bajos.<br>Enablement: 3 · 10 · 30 · 75 — Conducta de ventas y negociación; cortes genéricos, revisar con datos del hilo D.<br>Psicología: 3 · 8 · 25 · 60 — Baja oportunidad en el puesto y posible sesgo del etiquetador; mismos cortes lo harían inalcanzable.<br>Datos: 10 · 40 · 120 · 250 — Sin datos absolutos; escalera general estimada. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Creative (Generador Divergente) (puntos) | 6,5 | 24 | 72,5 | 150 | No (4) | Adopción IA: 10 · 50 · 130 · 240 — Divergencia explícita es rara en trabajo operativo; cortes 40 % más bajos.<br>Enablement: 2 · 7 · 20 · 50 — Raro en la población; cortes más bajos para no ocultar talento divergente.<br>Psicología: 3 · 8 · 25 · 60 — Baja oportunidad en el puesto y posible sesgo del etiquetador; mismos cortes lo harían inalcanzable.<br>Datos: 10 · 40 · 120 · 250 — Casi nadie lo muestra; misma escalera, sin bajar el mínimo de evidencia. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Connector (Empático / Traductor) (puntos) | 6,5 | 25 | 75 | 162,5 | No (4) | Adopción IA: 15 · 80 · 220 · 400 — Genérico; ajustar el tono de mensajes es de los usos más comunes.<br>Enablement: 3 · 10 · 30 · 75 — Ajustar tono a una audiencia es común en negocio; cortes genéricos.<br>Psicología: 3 · 8 · 25 · 60 — Baja oportunidad en el puesto y posible sesgo del etiquetador; mismos cortes lo harían inalcanzable.<br>Datos: 10 · 40 · 120 · 250 — Sin datos absolutos; escalera general estimada. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Learner (Aprendiz Perpetuo) (puntos) | 6,5 | 24 | 72,5 | 150 | No (4) | Adopción IA: 10 · 50 · 130 · 240 — Aprender en vez de resolver es raro en uso laboral; cortes 40 % más bajos.<br>Enablement: 3 · 8 · 20 · 45 — Aprender es señal clave de adopción; el Referente enseña más de lo que aprende, el eje satura antes.<br>Psicología: 3 · 8 · 25 · 60 — Baja oportunidad en el puesto y posible sesgo del etiquetador; mismos cortes lo harían inalcanzable.<br>Datos: 10 · 40 · 120 · 250 — Casi nadie lo muestra; misma escalera, sin bajar el mínimo de evidencia. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Par de talento (2.º eje, puntos) | 8 | 27,5 | 72,5 | 135 | No (4) | Adopción IA: 8 · 40 · 110 · 200 — El segundo eje suele valer la mitad del primero; con 5 puntos casi cualquiera nombra par.<br>Enablement: 3 · 8 · 20 · 45 — El segundo eje pesa ~60 % del primero en perfiles reales; cortes al 60 % de los genéricos.<br>Psicología: 8 · 15 · 35 · 70 — 5 puntos es ruido: el par cambia de semana a semana. Pedir además 2º eje ≥ 40 % del 1º.<br>Datos: 10 · 40 · 120 · 250 — Segundo eje = 84 % del pico (n=8 listos), tercero 67 %. Nombrar par solo si 2.º ≥ 1,2 × 3.º. | [apps.dtic.mil/ADA084551](https://apps.dtic.mil/sti/citations/ADA084551) · `[?]` parcial |
| Co-creación (% prompts) | 5 | 15 | 27,5 | 42,5 | Sí (4) | — | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |

#### Subáreas y áreas de negocio (puntaje 0–100 del hilo D)

| Elemento | Junior | Semi-senior | Senior | Referente | Consenso (asesores) | Disenso | Fuente |
|---|---|---|---|---|---|---|---|
| Growth Hacking & Experimentación | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Generación de Demanda | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Brand & Comms | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Content & Community | 15 | 41 | 75 | 92 | Parcial (5) | Enablement: 20 · 45 · 70 · 90 — Casi toda persona redacta textos con Claude; cortes más altos para separar oficio de uso diario.<br>Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Performance Marketing | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| RevOps | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Prospección | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Closing / Cierre de Ventas | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Desarrollo de Negocios y Alianzas | 12 | 38 | 62 | 88 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Customer Success | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| CX Experiencia del Cliente | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Gestión de Producto | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Product Ops | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| UX/UI Design | 12,5 | 40 | 75 | 92 | No (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen.<br>Operaciones: 25 · 50 · 80 · 95 — Publicar artefactos empuja a corregir pantallas: se infla solo por usar Claude. | `[?]` |
| Desarrollo de Software | 20 | 45 | 75 | 92 | No (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Infra Cloud & DevOps | 12,5 | 41 | 75 | 92 | No (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen.<br>Datos: 20 · 45 · 65 · 85 — Sesgo de canal: terminal, despliegues y conectores aparecen por uso de la herramienta. | `[?]` |
| Infra Física y Redes | 12,5 | 40 | 72 | 88 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Cyber & InfoSec | 12,5 | 40 | 72 | 88 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Ciencia de Datos e IA | 15 | 45 | 75 | 92 | Parcial (5) | Enablement: 20 · 45 · 70 · 90 — Construir con Claude Code genera evidencia aquí para cualquiera; cortes más altos para no confundir herramient<br>Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen.<br>Datos: 20 · 45 · 65 · 85 — Sesgo de canal: pedir a Claude ya parece datos o IA. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Business Intelligence & Analytics | 20 | 45 | 75 | 92 | No (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| BizOps | 12,5 | 40 | 75 | 92 | No (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen.<br>Operaciones: 25 · 50 · 80 · 95 — El método empuja a documentar SOPs: ejecutar se infla; rediseñar el modelo operativo sí separa. | `[?]` |
| Suministro y Logística | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Fulfillment | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Compras y Abastecimiento | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| People Ops | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Adquisición de Talento | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Branding y Endomarketing | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Aprendizaje y Desarrollo | 12,5 | 40 | 75 | 92 | No (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen.<br>Operaciones: 25 · 41 · 76 · 93 — El ancla «toca» incluye aprender para sí mismo: casi todos la tocan. Solo sube Junior. | `[?]` |
| Experiencia del Empleado | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| FP&A | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Contabilidad e Impuestos | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Estrategia Corporativa | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Legal, Riesgo y Cumplimiento | 12,5 | 40 | 72 | 88 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Relación con Inversionistas | 10 | 38 | 62 | 88 | Parcial (5) | — | `[?]` |
| UXR Consumidor y Usuario | 12,5 | 40 | 72 | 88 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Mercado y Competencia | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Tecnológica y Prototipado | 12,5 | 42 | 75 | 92 | No (5) | Enablement: 20 · 45 · 70 · 90 — Construir con Claude Code genera evidencia aquí para cualquiera; cortes más altos para no confundir herramient<br>Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen.<br>Operaciones: 25 · 50 · 80 · 95 — Construir una prueba de concepto es el uso normal de Claude Code; se infla. | `[?]` |
| IA y Ciencia Aplicada | 20 | 45 | 75 | 92 | No (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Producto e Innovación | 12,5 | 40 | 75 | 92 | Parcial (5) | Psicología: 8 · 40 · 75 · 92 — Cortes sobre techos de ancla: subir de nivel exige el ancla siguiente, no solo volumen. | `[?]` |
| Nuevos Modelos de Negocio | 10 | 38 | 62 | 88 | Parcial (5) | — | `[?]` |
| Nuevas Fuentes de Ingresos | 10 | 38 | 62 | 88 | Parcial (5) | — | `[?]` |
| Área Growth & Marketing | 15 | 45 | 80 | 95 | Parcial (5) | Psicología: 10 · 45 · 80 · 95 — El ¼ de la segunda subárea no debe saltar nivel; mejor: nivel del área = nivel de la mejor subárea. | `[?]` |
| Área Ventas y Revenue | 15 | 45 | 80 | 95 | Parcial (5) | Psicología: 10 · 45 · 80 · 95 — El ¼ de la segunda subárea no debe saltar nivel; mejor: nivel del área = nivel de la mejor subárea. | `[?]` |
| Área Producto y Diseño | 15 | 45 | 80 | 95 | Parcial (5) | Psicología: 10 · 45 · 80 · 95 — El ¼ de la segunda subárea no debe saltar nivel; mejor: nivel del área = nivel de la mejor subárea.<br>Operaciones: 20 · 47 · 80 · 95 — ux_ui se infla con artefactos; sube un poco Junior y Semi. | `[?]` |
| Área Ingeniería, Tecnología y Data | 20 | 45 | 80 | 95 | Parcial (5) | Psicología: 10 · 45 · 80 · 95 — El ¼ de la segunda subárea no debe saltar nivel; mejor: nivel del área = nivel de la mejor subárea. | [anthropic.com/anthropic-economic-index-january-2026-re](https://www.anthropic.com/news/anthropic-economic-index-january-2026-report) · `[?]` parcial |
| Área Operaciones y Logística | 15 | 45 | 80 | 95 | Parcial (5) | Psicología: 10 · 45 · 80 · 95 — El ¼ de la segunda subárea no debe saltar nivel; mejor: nivel del área = nivel de la mejor subárea.<br>Operaciones: 20 · 47 · 80 · 95 — bizops se infla por documentar SOPs; sube un poco Junior y Semi. | `[?]` |
| Área Talento y Cultura | 15 | 45 | 80 | 95 | Parcial (5) | Psicología: 10 · 45 · 80 · 95 — El ¼ de la segunda subárea no debe saltar nivel; mejor: nivel del área = nivel de la mejor subárea.<br>Operaciones: 20 · 45 · 80 · 95 — Aprender para sí mismo infla el «toca»; sube solo Junior. | `[?]` |
| Área Finanzas, Legal y Estrategia | 15 | 45 | 80 | 95 | Parcial (5) | Psicología: 10 · 45 · 80 · 95 — El ¼ de la segunda subárea no debe saltar nivel; mejor: nivel del área = nivel de la mejor subárea. | `[?]` |
| Área R&D | 15 | 45 | 80 | 95 | No (5) | Enablement: 20 · 45 · 70 · 92 — Prototipado e IA aplicada se inflan con el uso de Claude Code; corte de área más alto.<br>Psicología: 10 · 45 · 80 · 95 — El ¼ de la segunda subárea no debe saltar nivel; mejor: nivel del área = nivel de la mejor subárea.<br>Operaciones: 25 · 50 · 82 · 96 — prototipado e ia_aplicada se inflan por usar Claude; cortes más altos. | `[?]` |

### 4.3 Valores únicos

| Elemento | Antes | Ahora (mediana) | Votos | Disenso |
|---|---|---|---|---|
| Área «fuerte» (perfil) | ≥ 25 y ≥ ½ de la mejor | ≥ 41 y ≥ ½ de la mejor; 3+ fuertes = generalista | Adopción 42 · Enablement 35 · Psicología 40 · Operaciones 45 (y ≥ 0,6 de la mejor) | Con 25 cuenta solo «tocar» el tema (4 de 4). |
| Segmentos top / mid / low | relativos (p80 / p20 del equipo) | absolutos sobre nivel real: top ≥ 57,5 · low < 30 | top: 57,5 ×3, 35 · low: 35 ×2, 25, 12,5 | Adopción: mixto (percentil más piso absoluto). |
| ADN listo | 30 puntos en 5 días | 40 puntos en 7 días | puntos: 40, 30, 40 · días: 7, 8 | Operaciones se abstuvo. |
| Confianza completa del nivel real | 8 días sustantivos | 10 días | 10, 10, 12, 10 | Psicología: 12. |
| «Crack» | real ≥ 80 y confianza ≥ 0,75 | real ≥ 80 y confianza 1 | 1, 1, 1 | Operaciones: solo confirmó el 80. |

En código: `MINIMUMS` y `SEGMENTS` (`baseline.ts`), `AREA_PROFILE` (`baseline-areas-fixtures.ts`, para el hilo D).

### 4.4 Elementos evaluados sin línea base que encontró la mesa

| Elemento | Quién lo señaló | Estado |
|---|---|---|
| Sesiones por día dentro de Jornada | 5 de 5 | Agregado (`jornada_sesiones`). Solo 1 propuesta: 1 · 2,5 · 5 · 8 `[?]`. |
| Ancla «lo enseña o lo transforma» en áreas | 4 de 5 | Falta en el hilo D (anclas 0–3). Sin ella, Referente en un área sale solo de volumen. Propuesta: frase «enseña» (crea un skill, SOP o plantilla que otros usan). |
| Pesos por categoría 30 / 30 / 20 / 20 | Adopción, Datos | Sin línea base. Pendiente. |
| Día ligero (< 8 prompts o < 50 mil tokens) y la regla de recurrencia (0.8.0: 10 días en 60, 3 dentro de 15; antes 4 veces en 45 días) | Adopción, Datos | Sin línea base. Pendiente. |
| Tendencia del nivel real (progreso en 30 días) | Enablement | Sin línea base; es la métrica de efecto de una capacitación. |
| Puntaje «apto» (piensa como el área; en pantalla desde 0.6.2: Expertise) por subárea | Operaciones | Se calcula y se envía; sin cortes propios. Usar los de «hace» hasta tener datos. |
| Frases mínimas antes de publicar áreas | Operaciones | Sin línea base. |
| Mínimos de eje (3) y de par (5) del ADN | Datos | Sin línea base; el par ya tiene cortes propios (sección 4.2). |
| Estabilidad del par (margen entre el 2.º y el 3.er eje) | Psicología, Datos | Sin línea base; hoy el 2.º eje vale 84 % del pico y el par cambia fácil. |
| Denominador de texto (excluir prompts de higiene) y conteos que Claude hace solo (subagentes, Monitor, memoria, skills) | Psicología, Enablement | Afecta la validez de varias dimensiones. Pendiente. |
| Sesgo por rol o área en Valor | Psicología | Sin prueba. Pendiente. |
| Anclas Junior redactadas como ausencia («Rara vez», «Supone que funcionó») | Psicología | Reescribir como conducta observable en `rubric.ts`; invalida la caché de Haiku y Sonnet, por eso se deja a la integración. |

### 4.5 Qué mide hoy cada dimensión y si separa niveles en los datos reales

`r`: correlación del nivel con el puntaje, último envío por persona, n = 12, 2026-11-28. Indicativa.

| Categoría | Dimensión | Fuente | Mide hoy | Separa (r) | Nota |
|---|---|---|---|---|---|
| Herramienta | Adopción `adopcion` | conteo | Días con uso real en los últimos 30 | Sí (0,88) | Días con uso en 30. 3 = una vez por semana, 8 = dos, 15 = día hábil sí y no, 22 = todos los días hábiles. Razonado [?]; la distribución real va de 2 a 30 (p50 18). |
| Herramienta | Frecuencia `frecuencia` | conteo | Parte de los prompts que llegan a menos de 10 min del anterior | **No** (0,05) | Casi todos responden en menos de 10 min (p25 0,73). Mide estar en una conversación, no la seniority. |
| Herramienta | Jornada `jornada` | conteo | Horas por día con Claude en uso y sesiones que abres en ese tiempo | Débil (0,43) | Horas entre el primer y el último prompt del día y sesiones abiertas. Cortes razonados [?]; p50 real 4,7 h. |
| Herramienta | Profundidad `profundidad` | conteo | Prompts por sesión | Débil (0,42) | Prompts por sesión. Real p50 4,2. Una sesión larga puede ser conducción o falta de /clear: la guía oficial pide sesiones enfocadas (Best practices for Claude Code (docs oficiales)). |
| Herramienta | Consumo `consumo` | conteo | Tokens nuevos por día activo (sin lecturas de caché) | Sí (0,84) | Tokens nuevos por día. Separa, pero premia gasto; la guía oficial pide bajar costo y contexto (Best practices for Claude Code (docs oficiales)). Real p50 600 mil. |
| Herramienta | Variedad `variedad` | conteo | Herramientas distintas que Claude usa por ti | Sí (0,74) | Herramientas distintas. Recalibrado 2026-11-28: con los cortes viejos [3, 6, 10, 15] el 75 % quedaba en 5. Las básicas de Claude Code (leer, editar, escribir, buscar, terminal, web) ya suman ~8 = Junior; conectores y agentes llevan a 25+. Real p25 17, p50 26, máx 62. |
| Herramienta | Skills `skills` | conteo | Skills (recetas guardadas) usadas por día activo | **No** (0,13) | Skills por día. Hoy casi todos usan alguno por instalación del equipo (p50 0,8). Separa en teoría (Best practices for Claude Code (docs oficiales), Skills); en ISMO aún no. |
| Herramienta | Conectores `conectores` | conteo | Llamadas a apps conectadas (conectores MCP) por día activo | Sí (0,76) | Llamadas a conectores MCP por día. Recalibrado 2026-11-28: con [1, 2, 10, 50] la mediana (35) ya era Senior. Nuevos cortes por orden de magnitud. Real p25 27, p50 35, p75 297. |
| Herramienta | Escritorio `escritorio` | conteo | Parte del trabajo hecho en la app de escritorio | **No** (0,57) | Parte del trabajo en la app de escritorio. En ISMO todo es escritorio (p25 0,99): mide dónde se instaló, no cómo se trabaja. |
| Herramienta | Móvil `movil` | conteo | Días en que manejas tus sesiones desde el teléfono o la web (Remote Control) | **No** (s/d) | Días con Remote Control. Nadie lo usa hoy (todos 0). Se conserva: separa en teoría a quien sigue el trabajo fuera del escritorio. |
| Herramienta | Artefactos `artefactos` | conteo | Páginas, tableros y apps que publicas o fijas como artefactos, por día activo | Sí (0,55) | Artefactos publicados por día. Real p50 0,23. Empuje oficial de la ronda 0.5.0. |
| Herramienta | Nube `nube` | conteo | Trabajo que mandas a correr en la nube: sesiones cloud, tareas programadas y disparadores remotos, por día activo | **No** (0,14) | Sesiones en la nube, tareas programadas y disparadores. Casi nadie lo usa (máx 0,56). Separa en teoría. |
| Estructura | Referencias `contexto` | regex | Prompts que entregan el archivo o la ruta exacta (con @ o adjunto) en vez de describirlo | **No** (-0,08) | Prompts con @archivo o ruta. Regex FILE de score.ts. No separa: quien trabaja con documentos de negocio pega texto en vez de rutas [?]. Best practices for Claude Code (docs oficiales), «Write a specific prompt». |
| Estructura | Especificación `planificacion` | regex | Veces que acuerda qué se va a hacer antes de construir (spec, plan o entrevista previa), por cada 100 prompts | Sí (0,68) | Spec, plan o entrevista previa por 100 prompts: regex PLAN más ExitPlanMode, AskUserQuestion y archivos spec. Best practices for Claude Code (docs oficiales), «Brainstorm with Claude first». Real p50 2,6. |
| Estructura | Conducción `conduccion` | conteo | Veces que detiene a Claude para corregir el rumbo, por cada 100 prompts | Sí (0,52) | Interrupciones (Esc) por 100 prompts. Best practices for Claude Code (docs oficiales), «Steer the session». Real p50 0,7. |
| Estructura | Objetivo `objetivo` | modelo | Dice qué quiere lograr y para qué | Sí (0,48) | AI Fluency Index (Anthropic, 2026-02-23): ~50 % de las conversaciones aclaran la meta. |
| Estructura | Contexto `contexto_negocio` | modelo | Da el contexto que Claude no puede adivinar | Sí (0,48) | Best practices for Claude Code (docs oficiales), «Provide rich content»; prompting best practices: dar el contexto que el modelo no puede adivinar. |
| Estructura | Criterios `criterios` | modelo | Define cómo se ve un trabajo terminado | Sí (0,48) | Best practices for Claude Code (docs oficiales), «Give Claude a check to run». AI Fluency Index (Anthropic, 2026-02-23): ~30 % fija expectativas explícitas. |
| Estructura | Excepciones `edge_cases` | modelo | Anticipa excepciones y datos raros | Sí (0,65) | Razonado [?]: anticipar excepciones es la diferencia entre ejecutar y diseñar. |
| Estructura | Exploración `exploracion` | modelo | Hace preguntas abiertas antes de decidir | Sí (0,55) | AI Fluency Index (Anthropic, 2026-02-23): cuestionar el razonamiento del modelo es de las conductas menos frecuentes. |
| Estructura | Descubrimiento `descubrimiento` | modelo | Reconoce lo que no sabe y le pide a Claude preguntar, explicar o mostrar lo que falta antes de actuar | **No** (0,14) | AI Fluency Index (Anthropic, 2026-02-23): identificar el contexto faltante es raro. Hoy casi todos en 1-2 (real media 1,7). |
| Estructura | Verificación `verificacion` | modelo | Pide evidencia, no la palabra de Claude | Sí (0,77) | Best practices for Claude Code (docs oficiales): dar a Claude cómo verificar mejora mucho el resultado. AI Fluency Index (Anthropic, 2026-02-23): revisar hechos baja cuando hay artefactos. |
| Estructura | Iteración `iteracion` | modelo | Cuestiona la respuesta y la mejora | **No** (0,06) | AI Fluency Index (Anthropic, 2026-02-23): ~86 % de las conversaciones iteran. Casi todos corrigen un detalle (real media 2,8). |
| Estructura | Descomposición `descomposicion` | modelo | Parte un problema grande en pasos | Sí (0,74) | Best practices for Claude Code (docs oficiales): explorar, planear, construir y verificar por pasos. |
| Estructura | Precisión `precision` | modelo | Nombra el archivo, el dato o el síntoma exacto | Débil (0,54) | Casi todos en 3-4 (real media 3,6): el modelo es generoso aquí [?]. |
| Sistema | Delegación `delegacion` | conteo | Subagentes y workflows lanzados por día activo | Sí (0,8) | Subagentes y workflows por día. Best practices for Claude Code (docs oficiales): delegar investigación a subagentes conserva el contexto. Real p50 0,18. |
| Sistema | Automatización `automatizacion` | conteo | Loops, tareas programadas, monitores y disparadores por día activo | Sí (0,84) | Loops, tareas programadas, monitores y disparadores por día. Real p50 0,4. |
| Sistema | Comandos `comandos` | regex | Parte de los prompts que arrancan un comando o skill guardado (/algo) | **No** (s/d) | Prompts que empiezan con /. Todos en 0 (máx 0,006): el hook en vivo probablemente no ve el comando como texto [?]. Revisar la captura antes de volver a pesarlo. |
| Sistema | Sistematiza `construccion` | conteo | Ediciones a skills, reglas, CLAUDE.md, hooks o mods por día activo | Sí (0,65) | Ediciones a skills, reglas, CLAUDE.md, hooks o mods por día. Real p50 0,02, p75 1,2. |
| Sistema | Memoria `memoria` | conteo | Veces que guardas algo en la memoria de Claude (archivos de memoria, MEMORY.md, CLAUDE.md) por día activo | Sí (0,8) | Escrituras a memoria por día. Real p50 1,1. Cortes razonados [?]. |
| Sistema | Documentación `documentacion` | modelo | Deja registro reutilizable: handover, reglas, skills | Sí (0,74) | Best practices for Claude Code (docs oficiales), CLAUDE.md y memoria. |
| Sistema | SOPs `sops` | modelo | Repite procesos con un procedimiento estándar, no improvisa cada vez | Sí (0,47) | Skills como procedimiento estándar (docs de Skills). |
| Sistema | Loops `loops` | modelo | Diseña ciclos de hacer, verificar y corregir hasta cumplir un criterio | Sí (0,84) | Best practices for Claude Code (docs oficiales): iterar contra una prueba, no «sigue hasta terminar». |
| Sistema | Recursividad `recursividad` | modelo | Usa a Claude para mejorar su propio trabajo con Claude: prompts que generan prompts, agentes que revisan agentes | Sí (0,74) | Razonado [?]: usar a Claude para mejorar el trabajo con Claude. Real media 1,2: casi nadie llega a 3. |
| Sistema | Generalización `generalizacion` | modelo | Convierte un caso en regla reutilizable para otros casos, áreas o clientes | Sí (0,75) | Razonado [?]: convertir un caso en regla reutilizable. |
| Valor | KPIs `kpis` | modelo | Nombra los indicadores que mueven su área | Sí (0,49) | Razonado [?]: nombrar indicadores de su área. |
| Valor | Meta `metrica_exito` | modelo | Define qué indicador debe moverse con el trabajo | Sí (0,69) | Razonado [?]: definir qué indicador debe moverse. |
| Valor | Base `linea_base` | modelo | Sabe cómo está hoy antes de cambiar algo | Débil (0,38) | Razonado [?]: saber cómo está hoy antes de cambiar. |
| Valor | Retorno `roi` | modelo | Compara esfuerzo contra beneficio en la unidad que aplique: horas, conversión, errores, tiempo de ciclo o dinero | Sí (0,61) | Razonado [?]. Real máx 2: nadie compara esfuerzo y beneficio todavía. |
| Valor | Prioridad `prioridad` | modelo | Elige qué hacer primero por impacto en el negocio | Sí (0,91) | Razonado [?]. La que más separa en los datos reales. |
| Valor | Cierre `cierre` | modelo | Vuelve a medir el resultado real | **No** (0,1) | Razonado [?]: volver a medir. Hoy casi todos en 2 (supone que funcionó). |

## 5. Dimensiones que no separan niveles

### 5.1 En los datos reales

12 personas con 0.5.x. Se reportan, no se ocultan (`NOT_SEPARATING` en `baseline.ts`).

| Dimensión | Qué pasa | Recomendación (mesa) |
|---|---|---|
| Frecuencia | Casi todos responden en < 10 min (p25 0,73). | Peso 0 (Adopción, Datos). Decide Tomás. |
| Escritorio | Todo ISMO usa la app de escritorio (p25 0,99). | Peso 0 (Adopción, Datos). |
| Móvil | Nadie usa Remote Control. | Conservar: separa en teoría. |
| Nube | Casi nadie lanza trabajo en la nube. | Conservar. |
| Comandos | Todos en 0 (máx 0,006). Probable falla de captura en vivo `[?]`. | Peso 0 hasta corregir la captura en `register.tsx`. |
| Skills | Todos usan alguno por la instalación del equipo. | Conservar; revisar en 30 días. |
| Referencias (`contexto`) | Correlación negativa: el trabajo de negocio pega texto, no rutas `[?]`. | Revisar la regex con transcripts reales. |
| Iteración | ~86 % de las conversaciones iteran (AI Fluency Index). | Conservar: Senior y Referente sí separan. |
| Descubrimiento | Casi todos en 1–2. | Conservar. |
| Cierre | Casi todos en 2. | Conservar. |

- Débiles (r 0,2–0,45): Jornada, Profundidad, Base (`linea_base`) y Precisión (rango corto, 3–4).
- Con las personas sintéticas las 41 dimensiones separan Junior de Senior: la falta de separación viene de la población, no de la fórmula.

### 5.2 Por volumen: lo que un Junior no puede mostrar

Persona Junior: 7 días y ~60 prompts en 30 días. Lo reporta la prueba E3 (`JUNIOR_VOLUME_BOUND` en `baseline.ts`).

- **Especificación y Conducción.** El corte Junior por 100 prompts (0,5 y 0,4) pide 100 prompts o más. Con menos, un solo evento ya lee Semi-senior.
  - Recomendado: contar por 30 días en vez de por 100 prompts cuando la persona tiene menos de 100 prompts.
- **Eventos raros: Referencias, Especificación, Conducción, Móvil, Artefactos, Nube, Automatización, Comandos y Sistematiza.** El nivel momentáneo promedia ventanas diarias que empiezan el primer día activo: con menos de un evento por día, casi todas las ventanas ven 0 y leen ~1. El valor del periodo de 30 días sí cae en Junior.
  - Recomendado (`score.ts`, decisión de Tomás porque mueve el ranking): con menos de 10 días activos, usar el valor del periodo y no el promedio de ventanas diarias.

## 6. ADN de talento por seniority

| Elemento | Unidad | Cortes (mediana) |
|---|---|---|
| Cada arquetipo (11) | puntos en 90 días (co-creación 1, delegación 0,25, higiene 0,05; segundo arquetipo × 0,5; tope 6 por día y eje) | ver tabla 4.2; genérico ~6,5 · 26 · 77,5 · 170, Governance y Architect más altos (dominan hoy) |
| Par de talento | puntos del 2.º eje más fuerte | 8 · 27,5 · 72,5 · 135 |
| Co-creación | % de prompts co-creados | 5 · 15 · 27,5 · 42,5 |

- `archetypeSeniority()`, `pairSeniority()` y `talentSeniority()` en `baseline.ts`. `talentProfile().seniority` usa la co-creación. Referente pide además un par en nivel Referente.
- **No calibrable hoy:** los puntos absolutos por arquetipo y la co-creación no se envían a Supabase. Recalibrar cuando se envíen.

## 7. Personas sintéticas (E3)

Cada valor se deriva de los cortes de `baseline-table.ts` (`baseline-personas.ts`): si la mesa mueve un corte, las personas se mueven con él.

| Persona | Días activos | Momentáneo | Real | Herramienta · Estructura · Sistema · Valor | Co-creación | Segmento |
|---|---|---|---|---|---|---|
| Junior | 7 | 20 | 21 | 19 · 21 · 16 · 25 | 9 % | low |
| Semi-senior | 14 | 45 | 49 | 44 · 45 · 45 · 45 | 20 % | mid |
| Senior | 21 | 70 | 75 | 70 · 70 · 70 · 70 | 34 % | top |
| Referente | 30 | 92 | 95 | 100 · 88 · 93 · 85 | 60 % | top |

**Qué exige la prueba (`baseline.test.ts`)**
- **Por persona:**
  - Las 41 dimensiones en su banda: valor del periodo y nivel momentáneo. Excepción: solo los límites de volumen de 5.2, que la prueba también verifica.
  - Las 21 tasas de texto, las 4 categorías (con sus bandas propias), el nivel momentáneo (± 5 del anclaje), el nivel real y el segmento.
  - Los 11 arquetipos, el par, la co-creación y el ADN listo.
- **Áreas:**
  - 164 casos de subárea (41 × 4 niveles) y 32 de área (8 × 4), con la fórmula r1 del hilo D en espejo.
  - 5 casos de especialista / generalista y los casos con prompts por persona.
- **Cobertura:** los 110 elementos de la tabla tienen corte y caso.

## 8. Fuentes

Consultadas el 2026-11-28 salvo indicación:

- Best practices for Claude Code — https://code.claude.com/docs/en/best-practices
- Claude Code: Best practices for agentic coding (Anthropic Engineering) — https://www.anthropic.com/engineering/claude-code-best-practices
- AI Fluency Index (2026-02-23) — https://www.anthropic.com/research/AI-fluency-index (redirige a academy.claude.com). Base: 9 830 conversaciones. Por conversación: 85,7 % itera, 51,1 % aclara la meta, 30 % fija formato, 20,3 % señala contexto faltante, 15,8 % cuestiona el razonamiento y 8,7 % revisa hechos. Por prompt la tasa es menor.
- Anthropic Economic Index, enero 2026 — https://www.anthropic.com/news/anthropic-economic-index-january-2026-report (aumento en algo más de la mitad de las conversaciones en Claude.ai).
- Anthropic Economic Index, marzo 2026 — https://www.anthropic.com/research/economic-index-march-2026-report
- McKinsey, The State of AI — https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai (≈ 6 % de empresas con alto desempeño en IA).
- Microsoft Work Trend Index 2025 — https://www.microsoft.com/en-us/worklab/work-trend-index/2025-the-year-the-frontier-firm-is-born
- BCG, AI at Work — cifra de 2026 tomada de resumen de búsqueda `[?]`.
- SFIA 9, niveles de responsabilidad — https://sfia-online.org/en/sfia-9/responsibilities
- Dreyfus y Dreyfus (1980), modelo de adquisición de habilidades — https://apps.dtic.mil/sti/citations/ADA084551
- Smith y Kendall (1963), escalas BARS — citada de memoria `[?]`.
- Prompting best practices — https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices (consultada 2026-11-26).
- Distribución real: `x100_masters.envios`, último envío por persona, solo agregados.
- Propuestas completas de cada asesor (JSON con razón y fuente por elemento): carpeta de notas compartidas de la ronda, `mesa_asesores_x100_masters/`.

## 9. 0.8.0 · Un nivel más dura (2026-11-30)

Decisión de Tomás: el mod sobrecalificaba. Escala nueva `SCALE_VERSION = '0.8'` (`hooks/score.ts`). Lo que daba 4 de 5 da ~3, un usuario típico queda en 2 a 3 y el 5 pide evidencia concreta y repetida.

**Dimensiones de código** (cada corte sube un escalón: el valor que antes leía Junior, Semi-senior, Senior y Referente ahora lee un nivel menos; el 5 pide más que el viejo Referente). La prueba `escala.test.ts` lo exige en las 20 métricas.

| Dimensión | Antes (Junior · Semi · Senior · Referente) | Ahora |
|---|---|---|
| Adopción (días de 30) | 3 · 8 · 16 · 22 | 5 · 12 · 20 · 26 |
| Frecuencia | 0,3 · 0,5 · 0,66 · 0,81 | 0,4 · 0,6 · 0,75 · 0,9 |
| Jornada (h/día) · sesiones/día | 0,75 · 2,25 · 4 · 6 · 1 · 2,5 · 5 · 8 | 1,5 · 3,5 · 5,5 · 7,5 · 1,5 · 3,5 · 6 · 9 |
| Profundidad | 2 · 4 · 8 · 15 | 3 · 6 · 12 · 22 |
| Consumo (tokens/día) | 75 mil · 300 mil · 1,5 M · 5 M | 200 mil · 900 mil · 3 M · 8 M |
| Variedad | 9 · 19 · 31 · 46,5 | 14 · 26 · 40 · 58 |
| Referencias | 0,02 · 0,08 · 0,18 · 0,35 | 0,04 · 0,12 · 0,25 · 0,45 |
| Especificación (por 100) | 0,5 · 1,5 · 4 · 8 | 1 · 3 · 6 · 12 |
| Skills | 0,2 · 0,75 · 2 · 5 | 0,5 · 1,5 · 3,5 · 7 |
| Conectores | 5 · 22,5 · 110 · 500 | 15 · 60 · 250 · 800 |
| Conducción (por 100) | 0,4 · 1 · 2,75 · 6 | 0,8 · 2 · 4 · 8 |
| Escritorio | 0,25 · 0,5 · 0,75 · 0,95 | 0,5 · 0,75 · 0,9 · 0,98 |
| Móvil | 0,05 · 0,15 · 0,3 · 0,5 | 0,1 · 0,25 · 0,45 · 0,7 |
| Artefactos | 0,05 · 0,25 · 0,7 · 2 | 0,1 · 0,4 · 1 · 3 |
| Nube | 0,04 · 0,15 · 0,4 · 1,5 | 0,08 · 0,25 · 0,7 · 2 |
| Delegación | 0,1 · 0,5 · 2 · 8 | 0,25 · 1 · 3 · 10 |
| Automatización | 0,075 · 0,3 · 1 · 3 | 0,15 · 0,6 · 1,5 · 4 |
| Comandos | 0,01 · 0,03 · 0,08 · 0,15 | 0,02 · 0,05 · 0,12 · 0,22 |
| Sistematiza | 0,05 · 0,275 · 1 · 3,5 | 0,1 · 0,5 · 1,5 · 4,5 |
| Memoria | 0,1 · 0,65 · 2 · 5 | 0,25 · 1 · 3 · 7 |

**Dimensiones de texto.** Los cortes de la tabla (% de prompts con el ancla del nivel o arriba) suben ×1,3. Siguen siendo línea base documental: el nivel lo lee el modelo. Lo que endurece al modelo son las RULES de `rubric.ts` (`HAIKU_SYSTEM` y `SONNET_SYSTEM`): la escala es dura (1 es ausencia, 2 y 3 lo habitual, 4 y 5 raros, entre dos niveles el menor); para 4 hace falta un ejemplo concreto en el prompt y para 5 que se repita en más de un prompt de la ventana; decir que hará algo no es hacerlo; Sonnet baja el nivel de Haiku si no hay evidencia concreta y repetida detrás. Anclas de Objetivo y Precisión más exigentes.

**Áreas de negocio.** Rúbrica `r4` (antes `r3`): mencionar un tema, nombrar una herramienta o preguntar qué es NO puntúa (`o = 0`, `e = 0`); `e = 1` pide trabajo concreto con datos o contexto propio; `e = 2` término usado con precisión más un criterio básico; `e = 3` varios criterios o corregir un error de fondo; 4 a 6 sin cambio. Ante la duda, el nivel menor. En el prompt, el par de ejemplos «solo menciona» ya no se muestra como trabajo. Código: cortes b4 de subáreas y áreas `10 · 40 · 62,5 · 85` (antes b3: `5 · 35 · 57,5 · 80`); con menos de 3 frases el tope pasa de 45 a 25 (una frase afortunada no pasa de Junior). Los casos dorados se rehicieron a la escala nueva (la mayoría baja un paso) y ganan cinco frases que solo mencionan, con nada esperado. Como cambia la versión de rúbrica, cada instalación vuelve a hacer su cálculo profundo una vez.

**Subáreas nuevas (3, total 44).** Las 41 de la lista de Tomás no cubrían tres oficios comunes de cualquier cliente:

| Id | Área | Nombre | Por qué faltaba |
|---|---|---|---|
| `creativo` | Producto y Diseño | Diseño Gráfico y Audiovisual | UX/UI es diseño de producto; piezas, presentaciones, foto y video de marketing no cabían en ningún lado (Content & Community es el mensaje, no la pieza). |
| `pmo` | Operaciones y Logística | Gestión de Proyectos y PMO | Cronograma, hitos, dependencias, riesgos y seguimiento de avance son trabajo diario en todas las industrias; BizOps es el proceso repetible, no el proyecto. |
| `calidad` | Operaciones y Logística | Calidad y Mejora Continua | Inspecciones, auditorías, no conformidades y causa raíz (taller, entregas, servicio) no tenían casa. |

Cada una trae rúbrica con 5 pares de ejemplos, corte b4, `CONSENSUS` (`No`: no pasó por la mesa), nombre en el fixture y caso dorado. Total: 44 subáreas, 113 elementos con consenso.

**Se recalcula todo.** Cada registro guardado lleva la escala:
- `dayText` (lecturas de texto por día): cada lectura guarda `v`. Sin `v` o con otra versión cuenta como inexistente y se reemplaza al volver a leer. Igual `text` (niveles de texto): `TextLevel.v`.
- `realMemory`: se guarda como `{ escala, dias }`; la memoria de 0.7.x (mapa suelto) se olvida.
- `scoreLog`: cada día lleva `escala`; los días sin marca no se reenvían ni comparan (la celebración «subiste X puntos» no cruza el cambio de escala).
- El barrido de arranque se llama `v4-0.8`: corre una vez por equipo, relee con Haiku los 60 días y reconstruye `scoreLog` con la escala nueva (`rebuildScoreLog`). `reenvio` guarda `<id de llave>@0.8`, así que el equipo reenvía su ventana una vez con la escala nueva.
- Combinado de 100x: ignora lecturas y niveles de texto sin la marca.
- Dato para la interfaz: `profile.escala` (`'0.8'`), `ScoreLog[día].escala` por día y `scaleOfVersion(version)` (`'0.8'` desde la versión 0.8.0 del plugin, `'anterior'` antes). El `PuntoDia` de la evolución del ranking no cambia (el sobre no se toca): la interfaz puede marcar `escala 0.8` con la versión del sobre.

**Nivel real, regla nueva.** 10 días de los últimos 60 (ventana de datos 45 → 60: `KEEP_DAYS`, barrido, `scoreLog`, reenvío), con 3 de ellos dentro de una misma ventana de 15 días de calendario (extremos a 14 días o menos). Un día cuenta una vez. Permanencia 180 días. Texto visible: «El nivel más alto que alcanzaste al menos 10 días en los últimos 60, 3 de ellos dentro de 15 días seguidos. Se queda 180 días».
