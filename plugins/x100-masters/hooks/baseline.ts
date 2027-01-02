// Seniority baselines of «Tu AI Score» (hilo E, 2026-11-28). Pure data and pure functions, no engine calls.
// E1: one seniority scale for everything (41 dimensions, talent DNA, business areas).
// E2: per dimension, the metric value where each seniority starts, its source, and whether it separates levels.
// E4: BASELINE, the Junior / Senior rings the portal draws on the Spiderweb Charts.
// Detail and sources: docs/0B_LINEA_BASE_X100_MASTERS.md.
import { CATEGORIES, CODE_METRICS, TEXT_METRICS } from './rubric'
import { ARCHETYPE_CUTS, AREA_CUTS, CATEGORY_CUTS, COCREATION_CUTS, CONSENSUS, DIM_CUTS, PAIR_CUTS, SCORE_CUTS, SUB_CUTS, TABLE_VERSION } from './baseline-table'
import type { Cuts } from './baseline-table'
import type { Category } from '../types'
import type { TalentProfile } from './talent-score'

export const BASELINE_VERSION = `e1-2026-11-28+${TABLE_VERSION}`

// ── E1 · Escala ────────────────────────────────────────────────────────────────────────────────────────
export type SeniorityId = 'sin_evidencia' | 'junior' | 'semi_senior' | 'senior' | 'referente'
export type Seniority = {
  id: SeniorityId
  // 0-4 on the E1 scale; the metric level 1-5 is this plus one.
  level: 0 | 1 | 2 | 3 | 4
  name: string
  // The 0-100 score a typical person of this seniority reads.
  anchor: number
  // [from, to) on 0-100: the band where a score counts as this seniority.
  band: readonly [number, number]
  definition: string
  examples: readonly [string, string]
}

export const SENIORITY: readonly Seniority[] = [
  {
    id: 'sin_evidencia',
    level: 0,
    name: 'Sin evidencia',
    anchor: 0,
    band: [0, SCORE_CUTS.momento[0]],
    definition: 'Los datos no muestran la conducta: no usa la función o sus prompts no dan señal.',
    examples: ['hola', 'hazme un correo'],
  },
  {
    id: 'junior',
    level: 1,
    name: 'Junior',
    anchor: 25,
    band: [SCORE_CUTS.momento[0], SCORE_CUTS.momento[1]],
    definition: 'Toca el tema: pide el entregable suelto, da poco contexto y acepta la primera respuesta.',
    examples: ['Hazme una tabla con las ventas del mes', 'Corrige la ortografía de este texto y déjalo más formal'],
  },
  {
    id: 'semi_senior',
    level: 2,
    name: 'Semi-senior',
    anchor: 45,
    band: [SCORE_CUTS.momento[1], SCORE_CUTS.momento[2]],
    definition: 'Lo ejecuta: da propósito y contexto básico, nombra el archivo, corrige un detalle y pide revisar.',
    examples: [
      'Arma el reporte de cobranza de octubre para la junta del lunes con @cobranza_oct.xlsx, separado por sucursal',
      'Revisa que los totales cuadren con el corte de caja antes de mandármelo',
    ],
  },
  {
    id: 'senior',
    level: 3,
    name: 'Senior',
    anchor: 70,
    band: [SCORE_CUTS.momento[2], SCORE_CUTS.momento[3]],
    definition: 'Lo dirige o lo diseña: acuerda la especificación antes, define criterios verificables, pide evidencia, delega y automatiza lo que repite.',
    examples: [
      'Antes de construir, entrevístame y escribe la spec. Está terminado cuando el conteo cuadre con el inventario y me muestres la consulta',
      'Programa esta revisión cada lunes a las 8:00 y avísame solo si la conversión de leads baja de 12 %',
    ],
  },
  {
    id: 'referente',
    level: 4,
    name: 'Referente',
    anchor: 90,
    band: [SCORE_CUTS.momento[3], 100.0001],
    definition: 'Lo enseña o lo transforma: convierte su forma de trabajar en sistema que otros usan, mide el retorno y cierra el ciclo.',
    examples: [
      'Convierte este proceso en un skill para todas las sucursales, con su prueba de pasa o falla, y define cómo medir si bajó el tiempo de ciclo',
      'Lanza un agente que construya y otro que lo revise contra la spec; compara el tiempo de entrega con la línea base de octubre y ajusta',
    ],
  },
]

// ── Curva 0-100 ────────────────────────────────────────────────────────────────────────────────────────
// Average level 1-5 → 0-100, piecewise linear through the seniority anchors. A typical person is uneven: a
// Junior averages ~2, a Senior ~4, and a Referente ~4.6 because 5 is the ceiling (no dimension can go above
// it to balance the ones at 4). So level 5 everywhere is 100 and the typical Referente reads ~90.
// Never above the straight line (level-1)/4·100: the curve stays acid, never optimistic.
export const CURVE: readonly (readonly [number, number])[] = [
  [1, 0],
  [2, 25],
  [3, 45],
  [4, 70],
  [5, 100],
]

export const levelToPercent = (level: number) => {
  const x = Math.max(1, Math.min(5, level))
  for (let i = 1; i < CURVE.length; i++) {
    const [x0, y0] = CURVE[i - 1] as readonly [number, number]
    const [x1, y1] = CURVE[i] as readonly [number, number]
    if (x <= x1) return y0 + ((x - x0) * (y1 - y0)) / (x1 - x0)
  }
  return 100
}

// The inverse: the average level that reads a given score.
export const percentToLevel = (percent: number) => {
  const y = Math.max(0, Math.min(100, percent))
  for (let i = 1; i < CURVE.length; i++) {
    const [x0, y0] = CURVE[i - 1] as readonly [number, number]
    const [x1, y1] = CURVE[i] as readonly [number, number]
    if (y <= y1) return x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)
  }
  return 5
}

// How many of four ascending cuts a value reaches: 0 Sin evidencia … 4 Referente.
export const reached = (value: number, cuts: Cuts) => cuts.filter(cut => value >= cut).length
export const seniorityAt = (level: number): Seniority => SENIORITY[Math.max(0, Math.min(4, level))] as Seniority

// E1 for a 0-100 score: Nivel momentáneo by default; Nivel real and each category have their own row in the table.
export const seniorityOf = (percent: number, cuts: Cuts = SCORE_CUTS.momento): Seniority => seniorityAt(reached(percent, cuts))
export const realSeniorityOf = (percent: number) => seniorityOf(percent, SCORE_CUTS.real)
export const categorySeniorityOf = (category: Category, percent: number) => seniorityOf(percent, CATEGORY_CUTS[category] ?? SCORE_CUTS.momento)

// A text dimension from its observable rates: rates[k] = % of prompts at the anchor of E1 level k+1 or above.
// The level is the longest run of levels whose rate meets its cut (the cuts go down: each level is rarer).
export const textSeniority = (id: string, rates: readonly number[]): Seniority => {
  const cuts = DIM_CUTS[id]
  if (cuts === undefined) return seniorityAt(0)
  let level = 0
  while (level < 4 && (rates[level] ?? 0) >= (cuts[level] as number)) level += 1
  return seniorityAt(level)
}

// ── E2 · Línea base por dimensión ──────────────────────────────────────────────────────────────────────
// conteo: tool calls and events from the hooks; regex: the prompt text against a pattern; modelo: Haiku reads
// each 10-prompt window against the anchors in rubric.ts and Sonnet recalibrates once a day.
export type Source = 'conteo' | 'regex' | 'modelo'
// si: separates levels in the real data; debil: some; no: everyone reads the same (saturated or empty).
export type Separates = 'si' | 'debil' | 'no'

type Note = {
  source: Source
  // Pearson r of the dimension's level with the score, latest send per person, n = 12, 2026-11-28 (indicative).
  r: number | null
  separates: Separates
  // The reason of the cuts: an official source, the real distribution, or a reasoned cut marked [?].
  why: string
  // For a text dimension: what each seniority shows, as an observable rate.
  expected?: readonly [string, string, string, string]
}

const AE = 'Anthropic Economic Index (ene y mar 2026)'
const FI = 'AI Fluency Index (Anthropic, 2026-02-23)'
const BP = 'Best practices for Claude Code (docs oficiales)'

export const NOTES: Record<string, Note> = {
  adopcion: { source: 'conteo', r: 0.88, separates: 'si', why: 'Días con uso en 30. 3 = una vez por semana, 8 = dos, 15 = día hábil sí y no, 22 = todos los días hábiles. Razonado [?]; la distribución real va de 2 a 30 (p50 18).' },
  frecuencia: { source: 'conteo', r: 0.05, separates: 'no', why: 'Casi todos responden en menos de 10 min (p25 0,73). Mide estar en una conversación, no la seniority.' },
  jornada: { source: 'conteo', r: 0.43, separates: 'debil', why: 'Horas entre el primer y el último prompt del día y sesiones abiertas. Cortes razonados [?]; p50 real 4,7 h.' },
  profundidad: { source: 'conteo', r: 0.42, separates: 'debil', why: 'Prompts por sesión. Real p50 4,2. Una sesión larga puede ser conducción o falta de /clear: la guía oficial pide sesiones enfocadas (' + BP + ').' },
  consumo: { source: 'conteo', r: 0.84, separates: 'si', why: 'Tokens nuevos por día. Separa, pero premia gasto; la guía oficial pide bajar costo y contexto (' + BP + '). Real p50 600 mil.' },
  variedad: { source: 'conteo', r: 0.74, separates: 'si', why: 'Herramientas distintas. Recalibrado 2026-11-28: con los cortes viejos [3, 6, 10, 15] el 75 % quedaba en 5. Las básicas de Claude Code (leer, editar, escribir, buscar, terminal, web) ya suman ~8 = Junior; conectores y agentes llevan a 25+. Real p25 17, p50 26, máx 62.' },
  skills: { source: 'conteo', r: 0.13, separates: 'no', why: 'Skills por día. Hoy casi todos usan alguno por instalación del equipo (p50 0,8). Separa en teoría (' + BP + ', Skills); en ISMO aún no.' },
  conectores: { source: 'conteo', r: 0.76, separates: 'si', why: 'Llamadas a conectores MCP por día. Recalibrado 2026-11-28: con [1, 2, 10, 50] la mediana (35) ya era Senior. Nuevos cortes por orden de magnitud. Real p25 27, p50 35, p75 297.' },
  escritorio: { source: 'conteo', r: 0.57, separates: 'no', why: 'Parte del trabajo en la app de escritorio. En ISMO todo es escritorio (p25 0,99): mide dónde se instaló, no cómo se trabaja.' },
  movil: { source: 'conteo', r: null, separates: 'no', why: 'Días con Remote Control. Nadie lo usa hoy (todos 0). Se conserva: separa en teoría a quien sigue el trabajo fuera del escritorio.' },
  artefactos: { source: 'conteo', r: 0.55, separates: 'si', why: 'Artefactos publicados por día. Real p50 0,23. Empuje oficial de la ronda 0.5.0.' },
  nube: { source: 'conteo', r: 0.14, separates: 'no', why: 'Sesiones en la nube, tareas programadas y disparadores. Casi nadie lo usa (máx 0,56). Separa en teoría.' },
  contexto: { source: 'regex', r: -0.08, separates: 'no', why: 'Prompts con @archivo o ruta. Regex FILE de score.ts. No separa: quien trabaja con documentos de negocio pega texto en vez de rutas [?]. ' + BP + ', «Write a specific prompt».' },
  planificacion: { source: 'regex', r: 0.68, separates: 'si', why: 'Spec, plan o entrevista previa por 100 prompts: regex PLAN más ExitPlanMode, AskUserQuestion y archivos spec. ' + BP + ', «Brainstorm with Claude first». Real p50 2,6.' },
  conduccion: { source: 'conteo', r: 0.52, separates: 'si', why: 'Interrupciones (Esc) por 100 prompts. ' + BP + ', «Steer the session». Real p50 0,7.' },
  delegacion: { source: 'conteo', r: 0.8, separates: 'si', why: 'Subagentes y workflows por día. ' + BP + ': delegar investigación a subagentes conserva el contexto. Real p50 0,18.' },
  automatizacion: { source: 'conteo', r: 0.84, separates: 'si', why: 'Loops, tareas programadas, monitores y disparadores por día. Real p50 0,4.' },
  comandos: { source: 'regex', r: null, separates: 'no', why: 'Prompts que empiezan con /. Todos en 0 (máx 0,006): el hook en vivo probablemente no ve el comando como texto [?]. Revisar la captura antes de volver a pesarlo.' },
  construccion: { source: 'conteo', r: 0.65, separates: 'si', why: 'Ediciones a skills, reglas, CLAUDE.md, hooks o mods por día. Real p50 0,02, p75 1,2.' },
  memoria: { source: 'conteo', r: 0.8, separates: 'si', why: 'Escrituras a memoria por día. Real p50 1,1. Cortes razonados [?].' },
  objetivo: { source: 'modelo', r: 0.48, separates: 'si', why: FI + ': ~50 % de las conversaciones aclaran la meta.', expected: ['Tarea sin propósito en la mayoría de ventanas', 'Propósito en ~1 de cada 2 ventanas', 'Propósito y resultado esperado en la mayoría', 'Además dice quién lo usa, casi siempre'] },
  contexto_negocio: { source: 'modelo', r: 0.48, separates: 'si', why: BP + ', «Provide rich content»; prompting best practices: dar el contexto que el modelo no puede adivinar.', expected: ['Una pista suelta', 'Contexto básico en ~1 de cada 2 ventanas', 'Contexto, restricciones y fuentes en la mayoría', 'Además lo que ya se intentó'] },
  criterios: { source: 'modelo', r: 0.48, separates: 'si', why: BP + ', «Give Claude a check to run». ' + FI + ': ~30 % fija expectativas explícitas.', expected: ['Criterio vago («que quede bien»)', 'Un criterio verificable en ~1 de cada 3 ventanas', 'Varios criterios verificables en la mayoría', 'Da una prueba de pasa o falla que Claude corre solo'] },
  edge_cases: { source: 'modelo', r: 0.65, separates: 'si', why: 'Razonado [?]: anticipar excepciones es la diferencia entre ejecutar y diseñar.', expected: ['Reacciona cuando falla', 'Menciona alguna excepción', 'Las enumera antes de pedir', 'Pide probarlas una por una'] },
  exploracion: { source: 'modelo', r: 0.55, separates: 'si', why: FI + ': cuestionar el razonamiento del modelo es de las conductas menos frecuentes.', expected: ['Preguntas cerradas', 'Alguna pregunta abierta', 'Explora opciones antes de decidir', 'Contrasta alternativas y supuestos'] },
  descubrimiento: { source: 'modelo', r: 0.14, separates: 'no', why: FI + ': identificar el contexto faltante es raro. Hoy casi todos en 1-2 (real media 1,7).', expected: ['Pide una explicación suelta', 'Dice qué no sabe y pide opciones', 'Pide que Claude le pregunte antes de actuar', 'Pide que lo entreviste y usa las respuestas'] },
  verificacion: { source: 'modelo', r: 0.77, separates: 'si', why: BP + ': dar a Claude cómo verificar mejora mucho el resultado. ' + FI + ': revisar hechos baja cuando hay artefactos.', expected: ['Pregunta si quedó', 'Pide revisar', 'Pide evidencia (salida, captura, cifra)', 'Exige prueba reproducible y la revisa'] },
  iteracion: { source: 'modelo', r: 0.06, separates: 'no', why: FI + ': ~86 % de las conversaciones iteran. Casi todos corrigen un detalle (real media 2,8).', expected: ['Repite la misma orden', 'Corrige un detalle', 'Señala el error y por qué', 'Tras dos correcciones fallidas, replantea'] },
  descomposicion: { source: 'modelo', r: 0.74, separates: 'si', why: BP + ': explorar, planear, construir y verificar por pasos.', expected: ['Pasos implícitos', 'Algunos pasos', 'Pasos ordenados', 'Fases con entregables y dependencias'] },
  precision: { source: 'modelo', r: 0.54, separates: 'debil', why: 'Casi todos en 3-4 (real media 3,6): el modelo es generoso aquí [?].', expected: ['General', 'Concreto en parte', 'Concreto', 'Exacto: dónde, qué y cuánto'] },
  documentacion: { source: 'modelo', r: 0.74, separates: 'si', why: BP + ', CLAUDE.md y memoria.', expected: ['Rara vez deja registro', 'A veces pide resumen', 'Pide dejar registro', 'Convierte lo aprendido en reglas o skills'] },
  sops: { source: 'modelo', r: 0.47, separates: 'si', why: 'Skills como procedimiento estándar (docs de Skills).', expected: ['Copia un prompt viejo', 'Usa una plantilla propia', 'Sigue un SOP o skill con pasos fijos', 'Mantiene y versiona sus SOPs'] },
  loops: { source: 'modelo', r: 0.84, separates: 'si', why: BP + ': iterar contra una prueba, no «sigue hasta terminar».', expected: ['Repite a mano cuando falla', 'Pide revisar y corregir una vez', 'Pide iterar hasta pasar una prueba', 'Loops con criterio de salida o tareas recurrentes'] },
  recursividad: { source: 'modelo', r: 0.74, separates: 'si', why: 'Razonado [?]: usar a Claude para mejorar el trabajo con Claude. Real media 1,2: casi nadie llega a 3.', expected: ['Pide mejorar un prompt', 'Pide que Claude critique su respuesta', 'Usa un agente revisor o evaluador', 'Agentes que se generan y revisan entre sí'] },
  generalizacion: { source: 'modelo', r: 0.75, separates: 'si', why: 'Razonado [?]: convertir un caso en regla reutilizable.', expected: ['Nota que se repite', 'Reusa la solución en otro caso', 'Pide la versión general', 'Diseña agnóstico desde el inicio'] },
  kpis: { source: 'modelo', r: 0.49, separates: 'si', why: 'Razonado [?]: nombrar indicadores de su área.', expected: ['Habla de «que mejore»', 'Nombra un indicador', 'Nombra los indicadores de su área y su estado', 'Los conecta con los de la empresa'] },
  metrica_exito: { source: 'modelo', r: 0.69, separates: 'si', why: 'Razonado [?]: definir qué indicador debe moverse.', expected: ['Intuición', 'Indicador sin meta', 'Indicador con meta', 'Indicador, meta y plazo'] },
  linea_base: { source: 'modelo', r: 0.38, separates: 'debil', why: 'Razonado [?]: saber cómo está hoy antes de cambiar.', expected: ['Impresión', 'Dato aproximado', 'Dato medido', 'Dato medido con fuente'] },
  roi: { source: 'modelo', r: 0.61, separates: 'si', why: 'Razonado [?]. Real máx 2: nadie compara esfuerzo y beneficio todavía.', expected: ['Dice que «vale la pena»', 'Piensa en beneficio o esfuerzo', 'Compara esfuerzo y beneficio', 'Compara opciones por retorno con supuestos'] },
  prioridad: { source: 'modelo', r: 0.91, separates: 'si', why: 'Razonado [?]. La que más separa en los datos reales.', expected: ['Lo urgente', 'Algo de criterio', 'Ordena por impacto', 'Por impacto y esfuerzo, y descarta'] },
  cierre: { source: 'modelo', r: 0.1, separates: 'no', why: 'Razonado [?]: volver a medir. Hoy casi todos en 2 (supone que funcionó).', expected: ['Supone que funcionó', 'Lo revisa a ojo', 'Mide el resultado', 'Mide, compara con la línea base y ajusta'] },
}

export type DimensionBaseline = Note & {
  id: string
  category: Category
  name: string
  unit: string
  // Where each seniority starts: the metric value (code) or the % of prompts at the level's anchor or above (text).
  cuts: { junior: number; semi: number; senior: number; referente: number }
  // Consensus of the advisor table on this element.
  consensus: 'Sí' | 'Parcial' | 'No'
  // The rings: level 1-5 and 0-100 of each seniority on this axis.
  rings: Record<'junior' | 'semi' | 'senior' | 'referente', { level: number; percent: number }>
}

const RING = { junior: 2, semi: 3, senior: 4, referente: 5 } as const
const cutsRecord = (cuts: Cuts | undefined) => ({ junior: cuts?.[0] ?? 0, semi: cuts?.[1] ?? 0, senior: cuts?.[2] ?? 0, referente: cuts?.[3] ?? 0 })
const rings = () => Object.fromEntries(Object.entries(RING).map(([key, level]) => [key, { level, percent: Math.round(levelToPercent(level)) }])) as DimensionBaseline['rings']

export const DIMENSIONS: readonly DimensionBaseline[] = [
  ...CODE_METRICS.map(metric => ({
    id: metric.id,
    category: metric.category,
    name: metric.name,
    unit: metric.unit,
    cuts: cutsRecord(metric.cuts),
    rings: rings(),
    consensus: CONSENSUS[`dim:${metric.id}`] ?? 'No',
    ...(NOTES[metric.id] as Note),
  })),
  ...TEXT_METRICS.map(metric => ({
    id: metric.id,
    category: metric.category,
    name: metric.name,
    unit: '% de prompts con el ancla del nivel o arriba',
    cuts: cutsRecord(DIM_CUTS[metric.id]),
    rings: rings(),
    consensus: CONSENSUS[`dim:${metric.id}`] ?? 'No',
    ...(NOTES[metric.id] as Note),
  })),
]

// Dimensions that do not separate Junior from Senior in the real data today (E3: reported, not hidden).
export const NOT_SEPARATING = DIMENSIONS.filter(item => item.separates === 'no').map(item => item.id)

// Dimensions a Junior cannot read as Junior at a Junior's volume (~7 days, ~60 prompts in 30 days), reported by E3:
// - Per 100 prompts with a Junior cut under 1.5: one event over fewer than 100 prompts already reads Semi-senior.
// - Rare events (under one per day): the daily windows of the Nivel momentáneo see 0 on most days and read ~1.
// The period value (rubric) is right for the second group; the first needs ≥ 100 prompts or a cut per 30 days.
export const JUNIOR_VOLUME_BOUND = { period: ['planificacion', 'conduccion'], momento: ['contexto', 'planificacion', 'conduccion', 'movil', 'artefactos', 'nube', 'automatizacion', 'comandos', 'construccion'] } as const

// ── ADN de talento ─────────────────────────────────────────────────────────────────────────────────────
// Per archetype: points in 90 days (TalentProfile.points). The pair: points of the second strongest axis.
// The DNA as a whole: share of co-created prompts; a Referente also needs a Referente pair.
export const archetypeSeniority = (id: string, points: number) => seniorityAt(reached(points, ARCHETYPE_CUTS[id] ?? [Infinity, Infinity, Infinity, Infinity]))
export const pairSeniority = (secondAxisPoints: number) => seniorityAt(reached(secondAxisPoints, PAIR_CUTS))

export const talentSeniority = (profile: Pick<TalentProfile, 'ready' | 'named' | 'cocreation'> & { second?: number }): Seniority => {
  if (!profile.ready) return seniorityAt(0)
  const level = reached(profile.cocreation, COCREATION_CUTS)
  const pairOk = profile.second === undefined ? profile.named : reached(profile.second, PAIR_CUTS) >= 4
  return seniorityAt(level === 4 && !pairOk ? 3 : level)
}

export const TALENT_SOURCES = `${AE}; ${FI}; criterio "c" de TALENT_RULES (rubric.ts); mesa de asesores 2026-11-28.`

// ── Evidencia mínima y segmentos (mesa de asesores, mediana) ───────────────────────────────────────────
export const MINIMUMS = {
  adnWeight: 40, // points before the DNA shows (was 30)
  adnDays: 7, // …on this many different days (was 5)
  realFullDays: 10, // substantive days for full confidence of the Nivel real (was 8)
  crackScore: 80, // Nivel real for «crack»: the Referente band
  crackConfidence: 1, // and full confidence (was 0.75)
} as const

// Ranking segments anchored to the Nivel real instead of the team's p80 / p20 (4 of 5 advisors): a team of Juniors
// has no «top», and everyone can leave «low» at once.
export const SEGMENTS = { base: 'real', top: 57.5, low: 30 } as const
export type Segment = 'top' | 'mid' | 'low'
export const segmentOf = (real: number): Segment => (real >= SEGMENTS.top ? 'top' : real < SEGMENTS.low ? 'low' : 'mid')

// ── E4 · BASELINE ──────────────────────────────────────────────────────────────────────────────────────
// What the portal needs to draw the reference rings: per dimension and per category, the level (1-5, the
// spider's radius is level/5) and the 0-100 of each seniority. Junior and Senior are the two rings to draw.
type Ring = { level: number; percent: number }
type Four = { junior: number; semi: number; senior: number; referente: number }
export type Baseline = {
  version: string
  scale: readonly Seniority[]
  curve: readonly (readonly [number, number])[]
  dimensions: Record<string, Record<'junior' | 'semi' | 'senior' | 'referente', Ring> & { separates: Separates; cuts: Four }>
  categories: Record<Category, Record<'junior' | 'semi' | 'senior' | 'referente', Ring> & { cuts: Four }>
  scores: { momento: Four; real: Four }
  talent: { archetypes: Record<string, Four>; pair: Four; cocreation: Four }
  areas: { subs: Record<string, Four>; areas: Record<string, Four> }
  minimums: typeof MINIMUMS
  segments: typeof SEGMENTS
}

const recordOf = (table: Record<string, Cuts>) => Object.fromEntries(Object.entries(table).map(([id, cuts]) => [id, cutsRecord(cuts)]))

export const BASELINE: Baseline = {
  version: BASELINE_VERSION,
  scale: SENIORITY,
  curve: CURVE,
  dimensions: Object.fromEntries(DIMENSIONS.map(item => [item.id, { ...item.rings, separates: item.separates, cuts: item.cuts }])),
  categories: Object.fromEntries(CATEGORIES.map(category => [category, { ...rings(), cuts: cutsRecord(CATEGORY_CUTS[category]) }])) as Baseline['categories'],
  scores: { momento: cutsRecord(SCORE_CUTS.momento), real: cutsRecord(SCORE_CUTS.real) },
  talent: { archetypes: recordOf(ARCHETYPE_CUTS), pair: cutsRecord(PAIR_CUTS), cocreation: cutsRecord(COCREATION_CUTS) },
  areas: { subs: recordOf(SUB_CUTS), areas: recordOf(AREA_CUTS) },
  minimums: MINIMUMS,
  segments: SEGMENTS,
}
