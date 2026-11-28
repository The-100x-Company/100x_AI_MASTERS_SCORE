// E3 · Four synthetic reference people, one per seniority, with 30 days of usage, text readings and talent labels.
// They sit inside each band of baseline.ts on purpose: baseline.test.ts checks that the engine puts them there.
// Anonymized: no real names, companies, clients or figures.
import { CODE_METRICS, TEXT_METRICS } from './rubric'
import { addTalent, emptyTalent } from './talent-score'
import type { TalentLabel, TalentStore } from './talent-score'
import { dayKey } from './score'
import type { Day, DayText, Usage } from './score'
import type { SeniorityId } from './baseline'

const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000
// A fixed Friday 17:00 in Mexico City: the tests never depend on the clock.
export const PERSONA_NOW = Date.parse('2026-11-27T23:00:00Z')

export type PersonaSpec = {
  id: SeniorityId
  name: string
  // The metric level each code dimension is built to land on (2 Junior … 5 Referente).
  code: number
  // The average Haiku level of the text dimensions.
  text: number
  days: number
  prompts: number // per active day
  sessions: number // per active day
  hours: number // per active day
  tokens: number // per active day
  quick: number // share of gaps under 10 min
  files: number // share of prompts with @file or a path
  plans: number // per 100 prompts
  steer: number // per 100 prompts
  desktop: number // share of prompts in the desktop app
  commands: number // share of prompts that start with /
  mobileDays: number
  // Per active day.
  skill: number
  mcp: number
  connectors: number // distinct connector tools
  artifacts: number
  cloud: number
  agents: number
  auto: number
  build: number
  memory: number
  tools: number // distinct tools over the period
  // Talent: share of co-created prompts (%) and the two archetypes that show up most.
  cocreation: number
  archetypes: readonly [string, string]
  // Anonymized prompts that show the level (E1 examples, by seniority).
  examples: readonly string[]
}

export const PERSONAS: readonly PersonaSpec[] = [
  {
    id: 'junior',
    name: 'Persona Junior',
    code: 2,
    text: 2,
    days: 7,
    prompts: 16,
    sessions: 2.86,
    hours: 0.75,
    tokens: 120_000,
    quick: 0.2,
    files: 0.05,
    plans: 0.9,
    steer: 0.9,
    desktop: 0.35,
    commands: 0.018,
    mobileDays: 1,
    skill: 0.29,
    mcp: 4,
    connectors: 1,
    artifacts: 0.15,
    cloud: 0.15,
    agents: 0.29,
    auto: 0.15,
    build: 0.15,
    memory: 0.15,
    tools: 11,
    cocreation: 9,
    archetypes: ['connector', 'creative'],
    examples: [
      'Hazme una tabla con las ventas del mes',
      'Corrige la ortografía de este correo para un cliente',
      'Resume este documento',
      'Ponlo más formal',
      'Dame ideas para una publicación de la agencia',
      'Sí, continúa',
    ],
  },
  {
    id: 'semi_senior',
    name: 'Persona Semi-senior',
    code: 3,
    text: 3,
    days: 11,
    prompts: 40,
    sessions: 4,
    hours: 2,
    tokens: 500_000,
    quick: 0.4,
    files: 0.17,
    plans: 2,
    steer: 2,
    desktop: 0.6,
    commands: 0.05,
    mobileDays: 2,
    skill: 1,
    mcp: 20,
    connectors: 3,
    artifacts: 0.3,
    cloud: 0.3,
    agents: 1,
    auto: 0.3,
    build: 0.45,
    memory: 0.3,
    tools: 20,
    cocreation: 22,
    archetypes: ['planner', 'connector'],
    examples: [
      'Arma el reporte de cobranza de octubre para la junta del lunes con @cobranza_oct.xlsx, separado por sucursal',
      'Revisa que los totales cuadren con el corte de caja antes de mandármelo',
      'Ese total está mal porque incluye notas de crédito; quítalas y vuelve a sumar',
      'Primero dame un plan de 3 pasos y espera mi ok',
      'El objetivo es que el gerente vea qué cuentas pasan de 60 días',
      'Usa el skill de reportes y deja el resultado en la carpeta del área',
    ],
  },
  {
    id: 'senior',
    name: 'Persona Senior',
    code: 4,
    text: 4,
    days: 18,
    prompts: 150,
    sessions: 6,
    hours: 4,
    tokens: 2_000_000,
    quick: 0.6,
    files: 0.35,
    plans: 5,
    steer: 5,
    desktop: 0.85,
    commands: 0.1,
    mobileDays: 6,
    skill: 3,
    mcp: 100,
    connectors: 8,
    artifacts: 1,
    cloud: 1,
    agents: 4,
    auto: 1,
    build: 2,
    memory: 1,
    tools: 32,
    cocreation: 40,
    archetypes: ['architect', 'data'],
    examples: [
      'Antes de construir, entrevístame y escribe la spec. Está terminado cuando el conteo cuadre con el inventario y me muestres la consulta',
      'Programa esta revisión cada lunes a las 8:00 y avísame solo si la conversión de leads baja de 12 %',
      'Enumera los casos raros antes: VIN duplicado, unidad en tránsito, factura cancelada. Pruébalos uno por uno',
      'Lanza un subagente que revise el código contra la spec y dame la evidencia de cada criterio',
      'Hoy el tiempo de respuesta a leads es 4 h medido en el CRM; la meta es 1 h en 30 días',
      'Ordena estas 6 mejoras por impacto en conversión y esfuerzo, y descarta las dos últimas',
    ],
  },
  {
    id: 'referente',
    name: 'Persona Referente',
    code: 5,
    text: 4.5,
    days: 26,
    prompts: 500,
    sessions: 10,
    hours: 8,
    tokens: 8_000_000,
    quick: 0.85,
    files: 0.65,
    plans: 12,
    steer: 12,
    desktop: 0.97,
    commands: 0.2,
    mobileDays: 15,
    skill: 6,
    mcp: 300,
    connectors: 15,
    artifacts: 3,
    cloud: 3,
    agents: 10,
    auto: 3,
    build: 4,
    memory: 2,
    tools: 50,
    cocreation: 60,
    archetypes: ['strategist', 'builder'],
    examples: [
      'Convierte este proceso en un skill para todas las sucursales, con su prueba de pasa o falla, y define cómo medir si bajó el tiempo de ciclo',
      'Lanza un agente que construya y otro que lo revise contra la spec; compara el tiempo de entrega con la línea base de octubre y ajusta',
      'Generaliza la conciliación para cualquier empresa del grupo: nada fijo a una sucursal, parámetros en un archivo',
      'Compara las tres opciones por retorno: horas ahorradas por mes contra costo de mantenerlas, con supuestos explícitos',
      'Pon un loop que corra las pruebas cada noche y abra una tarea solo si alguna falla dos veces seguidas',
      'Vuelve a medir la conversión 30 días después del cambio, contra la base de octubre, y dime qué ajustar',
    ],
  },
]

// Integer counts per day whose total is round(days · rate), spread evenly (rounded Bresenham).
const spread = (rate: number, days: number) => Array.from({ length: days }, (_, i) => Math.floor((i + 1) * rate + 0.5) - Math.floor(i * rate + 0.5))

// The active days, spread over the 30 days that end on PERSONA_NOW (the first 29 days back, the last today).
export const personaKeys = (spec: PersonaSpec, now: number = PERSONA_NOW) =>
  Array.from({ length: spec.days }, (_, i) => dayKey(now - (29 - Math.round((i * 29) / Math.max(1, spec.days - 1))) * DAY_MS))

const FILLER = ['Read', 'Edit', 'Write', 'Bash', 'Grep', 'Glob', 'TodoWrite', 'WebSearch', 'WebFetch', 'ToolSearch', 'AskUserQuestion', 'MultiEdit', 'NotebookEdit', 'PowerShell', 'SendUserFile', 'Artifact', 'SendMessage']

export const personaUsage = (spec: PersonaSpec, now: number = PERSONA_NOW): Usage => {
  const keys = personaKeys(spec, now)
  const n = keys.length
  const prompts = spread(spec.prompts, n)
  const sessions = spread(spec.sessions, n)
  const skill = spread(spec.skill, n)
  const mcp = spread(spec.mcp, n)
  const agents = spread(spec.agents, n)
  const per = (rate: number) => spread(rate, n)
  const [artifacts, cloud, auto, build, memory, tokens] = [per(spec.artifacts), per(spec.cloud), per(spec.auto), per(spec.build), per(spec.memory), per(spec.tokens)]
  const gaps = prompts.map((p, i) => Math.max(0, p - (sessions[i] ?? 0)))
  const share = (rate: number, base: number[]) => {
    const total = Math.round(base.reduce((a, b) => a + b, 0) * rate)
    return spread(total / n, n)
  }
  const quick = share(spec.quick, gaps)
  const files = share(spec.files, prompts)
  const plans = share(spec.plans / 100, prompts)
  const steer = share(spec.steer / 100, prompts)
  const desktop = share(spec.desktop, prompts)
  const commands = share(spec.commands, prompts)
  const mobile = spread(spec.mobileDays / n, n)
  const special = (skill.some(c => c > 0) ? 1 : 0) + (agents.some(c => c > 0) ? 1 : 0) + spec.connectors
  const filler = [...FILLER, ...Array.from({ length: 60 }, (_, i) => `Herramienta${i + 1}`)].slice(0, Math.max(0, spec.tools - special))

  const usage: Usage = {}
  keys.forEach((key, i) => {
    const first = Date.parse(`${key}T15:00:00Z`) // 09:00 in Mexico City
    const tools: Record<string, number> = {}
    if ((skill[i] ?? 0) > 0) tools.Skill = skill[i] as number
    if ((agents[i] ?? 0) > 0) tools.Agent = agents[i] as number
    // Every connector tool shows up on some day: the calls of day i go to connector i mod k.
    if ((mcp[i] ?? 0) > 0) tools[`mcp__conector${(i % spec.connectors) + 1}__accion`] = mcp[i] as number
    // The rest of the tools, once each on the first day: variety is counted over the period.
    if (i === 0) for (const name of filler) tools[name] = 1
    const day: Day = {
      prompts: prompts[i] ?? 0,
      first,
      last: first + spec.hours * HOUR_MS,
      sessions: sessions[i] ?? 0,
      gaps: gaps[i] ?? 0,
      quick: quick[i] ?? 0,
      tools,
      tokens: tokens[i] ?? 0,
      files: files[i] ?? 0,
      plans: plans[i] ?? 0,
      steer: steer[i] ?? 0,
      desktop: desktop[i] ?? 0,
      commands: commands[i] ?? 0,
      auto: auto[i] ?? 0,
      build: build[i] ?? 0,
      mobile: mobile[i] ?? 0,
      artifacts: artifacts[i] ?? 0,
      cloud: cloud[i] ?? 0,
      memory: memory[i] ?? 0,
    }
    usage[key] = day
  })
  return usage
}

// One Haiku reading per day and text dimension, around the persona's level (±0.2, deterministic).
export const personaText = (spec: PersonaSpec, now: number = PERSONA_NOW): DayText => {
  const text: DayText = {}
  personaKeys(spec, now).forEach((key, i) => {
    text[key] = Object.fromEntries(
      TEXT_METRICS.map((metric, j) => {
        const noise = (((i * 7 + j * 3) % 5) - 2) * 0.1
        return [metric.id, { sum: Math.max(1, Math.min(5, spec.text + noise)), n: 1 }]
      }),
    )
  })
  return text
}

// Twenty labelled prompts per active day: the co-created share as "c", a few hygiene, the rest delegation.
export const personaTalent = (spec: PersonaSpec, now: number = PERSONA_NOW): TalentStore => {
  let store = emptyTalent()
  const per = 20
  const keys = personaKeys(spec, now)
  const cocreated = spread((spec.cocreation / 100) * per, keys.length)
  keys.forEach((key, i) => {
    const c = cocreated[i] ?? 0
    const labels: TalentLabel[] = Array.from({ length: per }, (_, k) =>
      k < c ? { t: 'c', a: [spec.archetypes[0], spec.archetypes[1]], e: 'corrige el resultado con criterio propio' } : k < c + 2 ? { t: 'h', a: [] } : { t: 'd', a: [spec.archetypes[k % 2] as string] },
    )
    // Weekdays at 10:00 in Mexico City, one minute apart.
    const start = Date.parse(`${key}T16:00:00Z`)
    store = addTalent(store, labels, labels.map((_, k) => start + k * 60_000), now)
  })
  return store
}

// The code dimensions every persona is built for (all of them): kept here so the test reads one list.
export const CODE_IDS = CODE_METRICS.map(metric => metric.id)
