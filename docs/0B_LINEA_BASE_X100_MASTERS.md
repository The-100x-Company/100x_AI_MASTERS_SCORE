# Línea base por seniority «Tu Claude Score» (x100-masters)

Hilo E, 2026-11-28. Código: `plugins/x100-masters/hooks/baseline.ts` (escala, curva, cortes, `BASELINE`), `baseline-personas.ts` y `baseline-areas-fixtures.ts` (personas sintéticas), `baseline.test.ts` (prueba).
Versión de línea base: `e1-2026-11-28`.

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
- **Nivel real.** Máximo recurrente: el nivel más alto alcanzado 4 veces en 45 días, 2 de ellas a menos de 10 días. Se recuerda 120 días. Los días ligeros (< 8 prompts o < 50 mil tokens) no cuentan. Adopción y Variedad se miden sobre el periodo completo. Nunca queda bajo el momento actual.
- **Categoría y puntaje.** Promedio de niveles de la categoría → curva 0–100 (sección 3). Puntaje = Herramienta 30 % · Estructura 30 % · Sistema 20 % · Valor 20 %.
- **ADN de talento.** Haiku etiqueta cada prompt: higiene (peso 0,05), delegación (0,25) o co-creación (1); fuera de horario × 1,5; hasta 2 de los 10 arquetipos + Learner (el segundo vale la mitad); tope de 6 puntos por día y eje; 90 días. Listo con 30 puntos en 5 días. No toca el puntaje.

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

## 4. Cortes por dimensión (E2)

- Código: valor de la métrica donde empieza cada nivel.
- Texto: tasa observable esperada de cada nivel (Haiku, ventana de 10 prompts).
- `r`: correlación del nivel con el puntaje, último envío por persona, n = 12, 2026-11-28. Indicativa: n chico y la dimensión es parte del puntaje.
- `[?]`: corte razonado sin fuente externa.

| Categoría | Dimensión | Fuente | Mide hoy | Junior | Semi-senior | Senior | Referente | Separa (r) | Fuente o razón |
|---|---|---|---|---|---|---|---|---|---|
| Herramienta | Adopción `adopcion` | conteo | Días con uso real en los últimos 30 (días) | ≥ 3 | ≥ 8 | ≥ 15 | ≥ 22 | Sí (0,88) | Días con uso en 30. 3 = una vez por semana, 8 = dos, 15 = día hábil sí y no, 22 = todos los días hábiles. Razonado [?]; la distribución real va de 2 a 30 (p50 18). |
| Herramienta | Frecuencia `frecuencia` | conteo | Parte de los prompts que llegan a menos de 10 min del anterior (proporción) | ≥ 0,1 | ≥ 0,3 | ≥ 0,5 | ≥ 0,7 | **No** (0,05) | Casi todos responden en menos de 10 min (p25 0,73). Mide estar en una conversación, no la seniority. |
| Herramienta | Jornada `jornada` | conteo | Horas por día con Claude en uso y sesiones que abres en ese tiempo (h/día) | ≥ 0,5 | ≥ 1 | ≥ 3 | ≥ 6 | Débil (0,43) | Horas entre el primer y el último prompt del día y sesiones abiertas. Cortes razonados [?]; p50 real 4,7 h. |
| Herramienta | Profundidad `profundidad` | conteo | Prompts por sesión (prompts/sesión) | ≥ 3 | ≥ 6 | ≥ 16 | ≥ 41 | Débil (0,42) | Prompts por sesión. Real p50 4,2. Una sesión larga puede ser conducción o falta de /clear: la guía oficial pide sesiones enfocadas (Best practices for Claude Code (docs oficiales)). |
| Herramienta | Consumo `consumo` | conteo | Tokens nuevos por día activo (sin lecturas de caché) (tokens/día) | ≥ 50 mil | ≥ 250 mil | ≥ 1 M | ≥ 5 M | Sí (0,84) | Tokens nuevos por día. Separa, pero premia gasto; la guía oficial pide bajar costo y contexto (Best practices for Claude Code (docs oficiales)). Real p50 600 mil. |
| Herramienta | Variedad `variedad` | conteo | Herramientas distintas que Claude usa por ti (herramientas) | ≥ 8 | ≥ 15 | ≥ 25 | ≥ 40 | Sí (0,74) | Herramientas distintas. Recalibrado 2026-11-28: con los cortes viejos [3, 6, 10, 15] el 75 % quedaba en 5. Las básicas de Claude Code (leer, editar, escribir, buscar, terminal, web) ya suman ~8 = Junior; conectores y agentes llevan a 25+. Real p25 17, p50 26, máx 62. |
| Herramienta | Skills `skills` | conteo | Skills (recetas guardadas) usadas por día activo (por día) | ≥ 0,1 | ≥ 0,5 | ≥ 2 | ≥ 5 | **No** (0,13) | Skills por día. Hoy casi todos usan alguno por instalación del equipo (p50 0,8). Separa en teoría (Best practices for Claude Code (docs oficiales), Skills); en ISMO aún no. |
| Herramienta | Conectores `conectores` | conteo | Llamadas a apps conectadas (conectores MCP) por día activo (por día) | ≥ 2 | ≥ 10 | ≥ 50 | ≥ 200 | Sí (0,76) | Llamadas a conectores MCP por día. Recalibrado 2026-11-28: con [1, 2, 10, 50] la mediana (35) ya era Senior. Nuevos cortes por orden de magnitud. Real p25 27, p50 35, p75 297. |
| Herramienta | Escritorio `escritorio` | conteo | Parte del trabajo hecho en la app de escritorio (proporción) | ≥ 0,25 | ≥ 0,5 | ≥ 0,75 | ≥ 0,95 | **No** (0,57) | Parte del trabajo en la app de escritorio. En ISMO todo es escritorio (p25 0,99): mide dónde se instaló, no cómo se trabaja. |
| Herramienta | Móvil `movil` | conteo | Días en que manejas tus sesiones desde el teléfono o la web (Remote Control) (proporción de días) | ≥ 0,05 | ≥ 0,15 | ≥ 0,3 | ≥ 0,5 | **No** (s/d) | Días con Remote Control. Nadie lo usa hoy (todos 0). Se conserva: separa en teoría a quien sigue el trabajo fuera del escritorio. |
| Herramienta | Artefactos `artefactos` | conteo | Páginas, tableros y apps que publicas o fijas como artefactos, por día activo (por día) | ≥ 0,05 | ≥ 0,2 | ≥ 0,5 | ≥ 2 | Sí (0,55) | Artefactos publicados por día. Real p50 0,23. Empuje oficial de la ronda 0.5.0. |
| Herramienta | Nube `nube` | conteo | Trabajo que mandas a correr en la nube: sesiones cloud, rutinas y disparadores remotos, por día activo (por día) | ≥ 0,05 | ≥ 0,2 | ≥ 0,5 | ≥ 2 | **No** (0,14) | Sesiones en la nube, rutinas y disparadores. Casi nadie lo usa (máx 0,56). Separa en teoría. |
| Estructura | Referencias `contexto` | regex | Prompts que entregan el archivo o la ruta exacta (con @ o adjunto) en vez de describirlo (proporción) | ≥ 0,02 | ≥ 0,1 | ≥ 0,25 | ≥ 0,5 | **No** (-0,08) | Prompts con @archivo o ruta. Regex FILE de score.ts. No separa: quien trabaja con documentos de negocio pega texto en vez de rutas [?]. Best practices for Claude Code (docs oficiales), «Write a specific prompt». |
| Estructura | Especificación `planificacion` | regex | Veces que acuerda qué se va a hacer antes de construir (spec, plan o entrevista previa), por cada 100 prompts (por 100) | ≥ 0,5 | ≥ 1 | ≥ 3 | ≥ 8 | Sí (0,68) | Spec, plan o entrevista previa por 100 prompts: regex PLAN más ExitPlanMode, AskUserQuestion y archivos spec. Best practices for Claude Code (docs oficiales), «Brainstorm with Claude first». Real p50 2,6. |
| Estructura | Conducción `conduccion` | conteo | Veces que detiene a Claude para corregir el rumbo, por cada 100 prompts (por 100) | ≥ 0,5 | ≥ 1 | ≥ 3 | ≥ 8 | Sí (0,52) | Interrupciones (Esc) por 100 prompts. Best practices for Claude Code (docs oficiales), «Steer the session». Real p50 0,7. |
| Estructura | Objetivo `objetivo` | modelo | Dice qué quiere lograr y para qué | Tarea sin propósito en la mayoría de ventanas | Propósito en ~1 de cada 2 ventanas | Propósito y resultado esperado en la mayoría | Además dice quién lo usa, casi siempre | Sí (0,48) | AI Fluency Index (Anthropic, 2026-02-23): ~50 % de las conversaciones aclaran la meta. |
| Estructura | Contexto `contexto_negocio` | modelo | Da el contexto que Claude no puede adivinar | Una pista suelta | Contexto básico en ~1 de cada 2 ventanas | Contexto, restricciones y fuentes en la mayoría | Además lo que ya se intentó | Sí (0,48) | Best practices for Claude Code (docs oficiales), «Provide rich content»; prompting best practices: dar el contexto que el modelo no puede adivinar. |
| Estructura | Criterios `criterios` | modelo | Define cómo se ve un trabajo terminado | Criterio vago («que quede bien») | Un criterio verificable en ~1 de cada 3 ventanas | Varios criterios verificables en la mayoría | Da una prueba de pasa o falla que Claude corre solo | Sí (0,48) | Best practices for Claude Code (docs oficiales), «Give Claude a check to run». AI Fluency Index (Anthropic, 2026-02-23): ~30 % fija expectativas explícitas. |
| Estructura | Excepciones `edge_cases` | modelo | Anticipa excepciones y datos raros | Reacciona cuando falla | Menciona alguna excepción | Las enumera antes de pedir | Pide probarlas una por una | Sí (0,65) | Razonado [?]: anticipar excepciones es la diferencia entre ejecutar y diseñar. |
| Estructura | Exploración `exploracion` | modelo | Hace preguntas abiertas antes de decidir | Preguntas cerradas | Alguna pregunta abierta | Explora opciones antes de decidir | Contrasta alternativas y supuestos | Sí (0,55) | AI Fluency Index (Anthropic, 2026-02-23): cuestionar el razonamiento del modelo es de las conductas menos frecuentes. |
| Estructura | Descubrimiento `descubrimiento` | modelo | Reconoce lo que no sabe y le pide a Claude preguntar, explicar o mostrar lo que falta antes de actuar | Pide una explicación suelta | Dice qué no sabe y pide opciones | Pide que Claude le pregunte antes de actuar | Pide que lo entreviste y usa las respuestas | **No** (0,14) | AI Fluency Index (Anthropic, 2026-02-23): identificar el contexto faltante es raro. Hoy casi todos en 1-2 (real media 1,7). |
| Estructura | Verificación `verificacion` | modelo | Pide evidencia, no la palabra de Claude | Pregunta si quedó | Pide revisar | Pide evidencia (salida, captura, cifra) | Exige prueba reproducible y la revisa | Sí (0,77) | Best practices for Claude Code (docs oficiales): dar a Claude cómo verificar mejora mucho el resultado. AI Fluency Index (Anthropic, 2026-02-23): revisar hechos baja cuando hay artefactos. |
| Estructura | Iteración `iteracion` | modelo | Cuestiona la respuesta y la mejora | Repite la misma orden | Corrige un detalle | Señala el error y por qué | Tras dos correcciones fallidas, replantea | **No** (0,06) | AI Fluency Index (Anthropic, 2026-02-23): ~86 % de las conversaciones iteran. Casi todos corrigen un detalle (real media 2,8). |
| Estructura | Descomposición `descomposicion` | modelo | Parte un problema grande en pasos | Pasos implícitos | Algunos pasos | Pasos ordenados | Fases con entregables y dependencias | Sí (0,74) | Best practices for Claude Code (docs oficiales): explorar, planear, construir y verificar por pasos. |
| Estructura | Precisión `precision` | modelo | Nombra el archivo, el dato o el síntoma exacto | General | Concreto en parte | Concreto | Exacto: dónde, qué y cuánto | Débil (0,54) | Casi todos en 3-4 (real media 3,6): el modelo es generoso aquí [?]. |
| Sistema | Delegación `delegacion` | conteo | Subagentes y workflows lanzados por día activo (por día) | ≥ 0,1 | ≥ 0,5 | ≥ 2 | ≥ 8 | Sí (0,8) | Subagentes y workflows por día. Best practices for Claude Code (docs oficiales): delegar investigación a subagentes conserva el contexto. Real p50 0,18. |
| Sistema | Automatización `automatizacion` | conteo | Loops, tareas programadas, monitores y disparadores por día activo (por día) | ≥ 0,05 | ≥ 0,2 | ≥ 0,5 | ≥ 2 | Sí (0,84) | Loops, tareas programadas, monitores y disparadores por día. Real p50 0,4. |
| Sistema | Comandos `comandos` | regex | Parte de los prompts que arrancan un comando o skill guardado (/algo) (proporción) | ≥ 0,01 | ≥ 0,03 | ≥ 0,08 | ≥ 0,15 | **No** (s/d) | Prompts que empiezan con /. Todos en 0 (máx 0,006): el hook en vivo probablemente no ve el comando como texto [?]. Revisar la captura antes de volver a pesarlo. |
| Sistema | Sistematiza `construccion` | conteo | Ediciones a skills, reglas, CLAUDE.md, hooks o mods por día activo (por día) | ≥ 0,05 | ≥ 0,2 | ≥ 1 | ≥ 3 | Sí (0,65) | Ediciones a skills, reglas, CLAUDE.md, hooks o mods por día. Real p50 0,02, p75 1,2. |
| Sistema | Memoria `memoria` | conteo | Veces que guardas algo en la memoria de Claude (archivos de memoria, MEMORY.md, CLAUDE.md) por día activo (por día) | ≥ 0,05 | ≥ 0,2 | ≥ 0,5 | ≥ 1,5 | Sí (0,8) | Escrituras a memoria por día. Real p50 1,1. Cortes razonados [?]. |
| Sistema | Documentación `documentacion` | modelo | Deja registro reutilizable: handover, reglas, skills | Rara vez deja registro | A veces pide resumen | Pide dejar registro | Convierte lo aprendido en reglas o skills | Sí (0,74) | Best practices for Claude Code (docs oficiales), CLAUDE.md y memoria. |
| Sistema | SOPs `sops` | modelo | Repite procesos con un procedimiento estándar, no improvisa cada vez | Copia un prompt viejo | Usa una plantilla propia | Sigue un SOP o skill con pasos fijos | Mantiene y versiona sus SOPs | Sí (0,47) | Skills como procedimiento estándar (docs de Skills). |
| Sistema | Loops `loops` | modelo | Diseña ciclos de hacer, verificar y corregir hasta cumplir un criterio | Repite a mano cuando falla | Pide revisar y corregir una vez | Pide iterar hasta pasar una prueba | Loops con criterio de salida o tareas recurrentes | Sí (0,84) | Best practices for Claude Code (docs oficiales): iterar contra una prueba, no «sigue hasta terminar». |
| Sistema | Recursividad `recursividad` | modelo | Usa a Claude para mejorar su propio trabajo con Claude: prompts que generan prompts, agentes que revisan agentes | Pide mejorar un prompt | Pide que Claude critique su respuesta | Usa un agente revisor o evaluador | Agentes que se generan y revisan entre sí | Sí (0,74) | Razonado [?]: usar a Claude para mejorar el trabajo con Claude. Real media 1,2: casi nadie llega a 3. |
| Sistema | Generalización `generalizacion` | modelo | Convierte un caso en regla reutilizable para otros casos, áreas o clientes | Nota que se repite | Reusa la solución en otro caso | Pide la versión general | Diseña agnóstico desde el inicio | Sí (0,75) | Razonado [?]: convertir un caso en regla reutilizable. |
| Valor | KPIs `kpis` | modelo | Nombra los indicadores que mueven su área | Habla de «que mejore» | Nombra un indicador | Nombra los indicadores de su área y su estado | Los conecta con los de la empresa | Sí (0,49) | Razonado [?]: nombrar indicadores de su área. |
| Valor | Meta `metrica_exito` | modelo | Define qué indicador debe moverse con el trabajo | Intuición | Indicador sin meta | Indicador con meta | Indicador, meta y plazo | Sí (0,69) | Razonado [?]: definir qué indicador debe moverse. |
| Valor | Base `linea_base` | modelo | Sabe cómo está hoy antes de cambiar algo | Impresión | Dato aproximado | Dato medido | Dato medido con fuente | Débil (0,38) | Razonado [?]: saber cómo está hoy antes de cambiar. |
| Valor | Retorno `roi` | modelo | Compara esfuerzo contra beneficio en la unidad que aplique: horas, conversión, errores, tiempo de ciclo o dinero | Dice que «vale la pena» | Piensa en beneficio o esfuerzo | Compara esfuerzo y beneficio | Compara opciones por retorno con supuestos | Sí (0,61) | Razonado [?]. Real máx 2: nadie compara esfuerzo y beneficio todavía. |
| Valor | Prioridad `prioridad` | modelo | Elige qué hacer primero por impacto en el negocio | Lo urgente | Algo de criterio | Ordena por impacto | Por impacto y esfuerzo, y descarta | Sí (0,91) | Razonado [?]. La que más separa en los datos reales. |
| Valor | Cierre `cierre` | modelo | Vuelve a medir el resultado real | Supone que funcionó | Lo revisa a ojo | Mide el resultado | Mide, compara con la línea base y ajusta | **No** (0,1) | Razonado [?]: volver a medir. Hoy casi todos en 2 (supone que funcionó). |

### 4.1 Cortes cambiados en esta ronda

| Dimensión | Antes | Ahora | Motivo |
|---|---|---|---|
| Variedad | 3 · 6 · 10 · 15 | 8 · 15 · 25 · 40 | Saturada: 75 % en nivel 5. Las herramientas básicas de Claude Code ya suman ~8. |
| Conectores | 1 · 2 · 10 · 50 | 2 · 10 · 50 · 200 | La mediana real (35 llamadas al día) ya era Senior. |

Los demás cortes no cambian: separan, o el cambio no tiene base todavía.

## 5. Dimensiones que no separan niveles

Datos reales de hoy, 12 personas con 0.5.x. Se reportan, no se ocultan (`NOT_SEPARATING` en `baseline.ts`).

| Dimensión | Qué pasa | Recomendación |
|---|---|---|
| Frecuencia | Casi todos responden en < 10 min (p25 0,73). | Candidata a peso 0. Decide Tomás. |
| Escritorio | Todo ISMO usa la app de escritorio (p25 0,99). | Candidata a peso 0 o a salir. |
| Móvil | Nadie usa Remote Control. | Conservar: separa en teoría. |
| Nube | Casi nadie lanza trabajo en la nube. | Conservar. |
| Comandos | Todos en 0 (máx 0,006). Probable falla de captura en vivo `[?]`. | Revisar la captura en `register.tsx` (prompt que empieza con `/` o `<command-name>`). |
| Skills | Todos usan alguno por la instalación del equipo. | Conservar; revisar en 30 días. |
| Referencias (`contexto`) | Correlación negativa: el trabajo de negocio pega texto, no rutas `[?]`. | Revisar la regex con transcripts reales. |
| Iteración | ~86 % de las conversaciones itera (AI Fluency Index). | Conservar: el nivel 4–5 sí separa. |
| Descubrimiento | Casi todos en 1–2. | Conservar. |
| Cierre | Casi todos en 2. | Conservar. |

- Débiles (r 0,2–0,45): Jornada, Profundidad, Base (`linea_base`) y Precisión (rango corto, 3–4).
- Con las personas sintéticas las 41 separan Junior de Senior: la falta de separación viene de la población, no de la fórmula.

## 6. ADN de talento por seniority

- **Qué mide.** El ADN dice qué arquetipos aparecen. Su seniority dice cuánto del trabajo lleva criterio propio: % de prompts co-creados (`c`).
- **Cortes.** ≥ 5 % Junior · ≥ 15 % Semi-senior · ≥ 30 % Senior · ≥ 50 % Referente. Referente pide además el par nombrado (dos ejes fuertes). Sin ADN listo = Sin evidencia. Razonado `[?]`.
- **Por qué esos cortes.** El Economic Index mide aumento por conversación: algo más de la mitad en Claude.ai, mucho menos en Claude Code. La etiqueta `c` es por prompt y exige criterio propio: los cortes quedan más bajos.
- **Dónde vive.** `talentSeniority()` en `baseline.ts`; campo `seniority` de `talentProfile()`. Recalibrar con 20+ personas con ADN listo.

## 7. Personas sintéticas (E3)

| Persona | Días activos | Prompts/día | Co-creación | Momento | Nivel real | Herramienta · Estructura · Sistema · Valor |
|---|---|---|---|---|---|---|
| Junior | 7 | 16 | 9 % | 25 | 25 | 25 · 25 · 24 · 25 |
| Semi-senior | 11 | 40 | 22 % | 45 | 47 | 45 · 45 · 46 · 45 |
| Senior | 18 | 150 | 40 % | 70 | 73 | 70 · 70 · 70 · 70 |
| Referente | 26 | 500 | 60 % | 92 | 95 | 100 · 88 · 93 · 85 |

- La prueba exige por persona: las 41 dimensiones en su banda, las 4 categorías, el puntaje (± 5 del anclaje), el nivel real y el ADN.
- Áreas de negocio: casos y anclas esperadas en `baseline-areas-fixtures.ts`, para conectar con `areas-rubric.ts` del hilo D.

## 8. Fuentes

Consultadas el 2026-11-28 salvo indicación:

- Best practices for Claude Code — https://code.claude.com/docs/en/best-practices (verificación, especificación antes, conducción, subagentes, costo).
- Claude Code: Best practices for agentic coding (Anthropic Engineering) — https://www.anthropic.com/engineering/claude-code-best-practices
- AI Fluency Index (2026-02-23) — https://www.anthropic.com/research/AI-fluency-index (86 % itera, ~50 % aclara la meta, ~30 % fija expectativas; con artefactos baja revisar hechos y señalar contexto faltante). Cifras tomadas del resumen de búsqueda, página no leída completa `[?]`.
- Anthropic Economic Index, enero 2026 — https://www.anthropic.com/news/anthropic-economic-index-january-2026-report (aumento: algo más de la mitad de las conversaciones en Claude.ai).
- Anthropic Economic Index, marzo 2026 — https://www.anthropic.com/research/economic-index-march-2026-report (Claude Code gana peso en el API; la cifra exacta de automatización del API no se leyó `[?]`).
- Prompting best practices — https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices (consultada 2026-11-26, ver `0A_DISENO_NIVEL_REAL_X100_MASTERS.md`).
- Distribución real: `x100_masters.envios`, último envío por persona, solo agregados, 2026-11-28.
