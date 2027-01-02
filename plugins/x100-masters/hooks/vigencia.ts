// 0.11: what ages in the evaluators' prompts, in one place and with a date: what the best people in the world do with agents, and what the
// product offers today. `scripts/0A_PUBLICAR.ps1` does not publish once the review is older than VENCE_DIAS.
// To review: read the sources again, change what changed, compare old and new prompts on the same windows (docs/0A_ESTATUS §9), set the date.
// The scale (SCALE_VERSION) is a separate decision: these lines describe level 5, they move no cut.
export const RUBRICA_REVISADA = '2027-01-02'
export const VENCE_DIAS = 45

// Practice made public by people at the top. `leida`: the page itself was read; false = seen in a compilation or a search extract.
export const REFERENTES: readonly { quien: string; conducta: string; fuente: string; fecha: string; leida: boolean }[] = [
  { quien: 'Boris Cherny', conducta: 'Da resultado y meta numérica, no cada paso. Tareas diarias de mantenimiento. Pide prueba en cada cambio. Cada error pasa a CLAUDE.md o a un skill', fuente: 'https://howborisusesclaudecode.com/', fecha: '2026-12-23', leida: false },
  { quien: 'Lauren Tan', conducta: 'Construye la verificación antes de sumar agentes. Exige salida real. Compara conjuntos de instrucciones (completo, parcial, mínimo) y borra lo que no ayuda', fuente: 'https://poteto.fyi/en/', fecha: '2026-12-06', leida: false },
  { quien: 'Andrej Karpathy', conducta: 'Ciclo de experimentos: la persona escribe las instrucciones, los límites y la condición de término; el agente prueba y mide contra una sola métrica, con tiempo fijo por experimento', fuente: 'https://fortune.com/2026/03/17/andrej-karpathy-loop-autonomous-ai-agents-future/', fecha: '2026-03-17', leida: true },
  { quien: 'Mitchell Hashimoto', conducta: 'El agente se verifica solo. Cada fallo se vuelve una regla o una herramienta. Un agente a la vez, a propósito', fuente: 'https://mitchellh.com/writing/my-ai-adoption-journey', fecha: '2026-02-05', leida: true },
  { quien: 'Simon Willison', conducta: 'Pide primero la prueba que falla y después el cambio que la hace pasar', fuente: 'https://simonwillison.net/guides/agentic-engineering-patterns/red-green-tdd/', fecha: '2026-02', leida: true },
  { quien: 'Anthropic, pericia en Claude Code', conducta: 'La pericia se ve en qué tan precisa es la dirección, qué se pide verificar y quién corrige a quién', fuente: 'https://www.anthropic.com/research/claude-code-expertise', fecha: '2026-06-16', leida: true },
]

// Level 5 in the evaluators' own words: behaviours, never names (a name in the prompt invites the model to guess about the person).
export const TECHO = [
  'El 5 es lo que hoy hacen las pocas personas que mejor trabajan con agentes en el mundo, no «muy bueno para su empresa». Sus conductas:',
  '- Define antes del trabajo una comprobación que el agente corre solo, y rechaza un «listo» sin salida real.',
  '- Da el resultado, la condición de término y la meta; deja los pasos al agente.',
  '- Convierte cada corrección repetida en regla, skill, hook o prueba; también prueba sus instrucciones y borra las que no ayudan.',
  '- Aporta reglas precisas y excepciones de su oficio, y corrige al agente en el fondo, no en la forma.',
  '- Deja trabajo largo sin vigilancia con criterio de aceptación, límite de gasto o de intentos, registro de lo descartado y aviso solo ante decisiones de riesgo.',
  '- Ajusta la cantidad de agentes a la tarea: usar muchos no es mérito; que uno distinto revise contra la especificación, sí.',
  '- Mide el efecto en el negocio contra una base, separa lo que se debe a otra causa y cambia el rumbo con ese dato.',
].join('\n')

// What the advice may recommend today. Sonnet's training is older than the product: without this list it recommends what it remembers.
export const PRODUCTO = [
  'Funciones vigentes de Claude que puedes recomendar, si a la persona le sirven: skills propios y su evaluación; CLAUDE.md corto para las reglas estrictas y memoria para lo demás; subagentes y workflows; /goal y /loop con criterio de salida; tareas programadas, también en la nube; proyectos con sesiones en paralelo; /code-review y /security-review; hooks y mods; conectores MCP; artefactos con datos en vivo, hojas y pizarras; Remote Control desde el teléfono; nivel de esfuerzo según la tarea.',
  'No recomiendes trucos que ya no ayudan: «piensa paso a paso», MAYÚSCULAS, «no te equivoques», dictar cada paso, usar subagentes solo para ahorrar contexto ni agregar reglas sin quitar las viejas.',
].join('\n')
