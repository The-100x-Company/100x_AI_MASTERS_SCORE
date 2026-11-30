// E3 · Four synthetic reference people, one per seniority. Every number is derived from the cuts of the advisor
// table (baseline-table.ts): each person sits inside its band of every element, and baseline.test.ts checks that
// the engine puts them there. If a cut moves, the people move with it. Anonymized: no real names, clients or figures.
import { CODE_METRICS, TEXT_METRICS } from './rubric'
import { ARCHETYPE_CUTS, COCREATION_CUTS, DIM_CUTS, PAIR_CUTS } from './baseline-table'
import type { Cuts } from './baseline-table'
import { addTalent, emptyTalent, TALENT } from './talent-score'
import type { TalentLabel, TalentStore } from './talent-score'
import { SCALE_VERSION, dayKey } from './score'
import type { Day, DayText, Usage } from './score'
import type { SeniorityId } from './baseline'

const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000
// A fixed Friday 17:00 in Mexico City: the tests never depend on the clock.
export const PERSONA_NOW = Date.parse('2026-11-27T23:00:00Z')

export type PersonaSpec = {
  id: SeniorityId
  name: string
  // The metric level the person is built on: 2 Junior · 3 Semi-senior · 4 Senior · 5 Referente.
  level: 2 | 3 | 4 | 5
  // The average Haiku level of the text dimensions: a Referente is uneven, so ~4.5, not 5.
  text: number
  // Anonymized prompts that show the level.
  examples: readonly string[]
}

export const PERSONAS: readonly PersonaSpec[] = [
  { id: 'junior', name: 'Persona Junior', level: 2, text: 2, examples: ['Hazme una tabla con las ventas del mes', 'Corrige la ortografía de este correo para un cliente', 'Resume este documento', 'Sí, continúa'] },
  {
    id: 'semi_senior',
    name: 'Persona Semi-senior',
    level: 3,
    text: 3,
    examples: ['Arma el reporte de cobranza de octubre para la junta del lunes con @cobranza_oct.xlsx, separado por sucursal', 'Revisa que los totales cuadren con el corte de caja antes de mandármelo', 'Ese total incluye notas de crédito; quítalas y vuelve a sumar'],
  },
  {
    id: 'senior',
    name: 'Persona Senior',
    level: 4,
    text: 4,
    examples: [
      'Antes de construir, entrevístame y escribe la spec. Está terminado cuando el conteo cuadre con el inventario y me muestres la consulta',
      'Programa esta revisión cada lunes a las 8:00 y avísame solo si la conversión de leads baja de 12 %',
      'Ordena estas 6 mejoras por impacto en conversión y esfuerzo, y descarta las dos últimas',
    ],
  },
  {
    id: 'referente',
    name: 'Persona Referente',
    level: 5,
    text: 4.5,
    examples: [
      'Convierte este proceso en un skill para todas las sucursales, con su prueba de pasa o falla, y define cómo medir si bajó el tiempo de ciclo',
      'Lanza un agente que construya y otro que lo revise contra la spec; compara el tiempo de entrega con la línea base de octubre y ajusta',
      'Vuelve a medir la conversión 30 días después del cambio, contra la base de octubre, y dime qué ajustar',
    ],
  },
]

// ── Values inside a band ───────────────────────────────────────────────────────────────────────────────
// The band of metric level `level` (2-5) on four cuts: [cut of the level, cut of the next) — Referente is open.
export const bandOf = (cuts: Cuts, level: number): [number, number] => {
  const lo = level <= 1 ? 0 : (cuts[level - 2] as number)
  const hi = level >= 5 ? Math.max(lo * 2, lo + 1) : (cuts[level - 1] as number)
  return [lo, hi]
}

// A value at `at` (0-1) inside the band, in log space when both ends are positive.
export const inBand = (cuts: Cuts, level: number, at = 0.5) => {
  const [lo, hi] = bandOf(cuts, level)
  return lo > 0 ? lo * (hi / lo) ** at : lo + (hi - lo) * at
}

// An integer count whose share of `base` lands inside the band, as near `at` as the integers allow.
export const countIn = (cuts: Cuts, level: number, base: number, at = 0.5, max = Number.POSITIVE_INFINITY) => {
  const [lo, hi] = bandOf(cuts, level)
  const from = Math.ceil(lo * base - 1e-9)
  const to = level >= 5 ? Math.min(max, Math.max(from, Math.ceil(hi * base))) : Math.min(max, Math.ceil(hi * base - 1e-9) - 1)
  return Math.max(from, Math.min(to, Math.round(inBand(cuts, level, at) * base)))
}

const cutsOf = (id: string): Cuts => {
  const metric = CODE_METRICS.find(item => item.id === id)
  if (metric === undefined) throw new Error(id)
  return metric.cuts
}
const sessionCuts = (): Cuts => {
  const also = CODE_METRICS.find(item => item.id === 'jornada')?.also
  if (also === undefined) throw new Error('jornada')
  return also.cuts
}
const scaled = (cuts: Cuts, by: number) => cuts.map(cut => cut / by) as unknown as Cuts

// Integer counts per day whose total is `total`, spread evenly.
const spread = (total: number, days: number) => Array.from({ length: days }, (_, i) => Math.floor(((i + 1) * total) / days + 1e-9) - Math.floor((i * total) / days + 1e-9))

// ── Usage ──────────────────────────────────────────────────────────────────────────────────────────────
export const personaDays = (spec: PersonaSpec) => countIn(cutsOf('adopcion'), spec.level, 1, 0.8, 30)

// The active days, spread over the 30 days that end on PERSONA_NOW (the first 29 days back, the last today).
export const personaKeys = (spec: PersonaSpec, now: number = PERSONA_NOW) => {
  const n = personaDays(spec)
  return Array.from({ length: n }, (_, i) => dayKey(now - (29 - Math.round((i * 29) / Math.max(1, n - 1))) * DAY_MS))
}

const FILLER = ['Read', 'Edit', 'Write', 'Bash', 'Grep', 'Glob', 'TodoWrite', 'WebSearch', 'WebFetch', 'ToolSearch', 'AskUserQuestion', 'MultiEdit', 'NotebookEdit', 'PowerShell', 'SendUserFile', 'Artifact', 'SendMessage']

export const personaUsage = (spec: PersonaSpec, now: number = PERSONA_NOW): Usage => {
  const keys = personaKeys(spec, now)
  const n = keys.length
  const L = spec.level
  // Volume first, at the high side of each band, so rare per-prompt events have room to land.
  const sessions = countIn(sessionCuts(), L, n, 0.97)
  const prompts = countIn(cutsOf('profundidad'), L, sessions, 0.85)
  const gaps = prompts - sessions
  const perPrompt = (id: string, by = 1) => countIn(scaled(cutsOf(id), by), L, prompts)
  const perDay = (id: string) => countIn(cutsOf(id), L, n)
  const totals = {
    prompts: spread(prompts, n),
    sessions: spread(sessions, n),
    gaps: spread(gaps, n),
    quick: spread(countIn(cutsOf('frecuencia'), L, gaps), n),
    files: spread(perPrompt('contexto'), n),
    plans: spread(perPrompt('planificacion', 100), n),
    steer: spread(perPrompt('conduccion', 100), n),
    desktop: spread(perPrompt('escritorio'), n),
    commands: spread(perPrompt('comandos'), n),
    skill: spread(perDay('skills'), n),
    mcp: spread(perDay('conectores'), n),
    artifacts: spread(perDay('artefactos'), n),
    cloud: spread(perDay('nube'), n),
    agents: spread(perDay('delegacion'), n),
    auto: spread(perDay('automatizacion'), n),
    build: spread(perDay('construccion'), n),
    memory: spread(perDay('memoria'), n),
    mobile: spread(countIn(cutsOf('movil'), L, n), n),
  }
  const hours = inBand(cutsOf('jornada'), L)
  const tokens = Math.round(inBand(cutsOf('consumo'), L))
  const variety = countIn(cutsOf('variedad'), L, 1)
  const mcpDays = totals.mcp.filter(count => count > 0).length
  const connectors = Math.max(mcpDays > 0 ? 1 : 0, Math.min(mcpDays, Math.round(variety / 4)))
  const special = (totals.skill.some(c => c > 0) ? 1 : 0) + (totals.agents.some(c => c > 0) ? 1 : 0) + connectors
  const filler = [...FILLER, ...Array.from({ length: 200 }, (_, i) => `Herramienta${i + 1}`)].slice(0, Math.max(0, variety - special))
  const at = (list: number[], i: number) => list[i] ?? 0

  const usage: Usage = {}
  let mcpDay = 0
  keys.forEach((key, i) => {
    const first = Date.parse(`${key}T15:00:00Z`) // 09:00 in Mexico City
    const tools: Record<string, number> = {}
    if (at(totals.skill, i) > 0) tools.Skill = at(totals.skill, i)
    if (at(totals.agents, i) > 0) tools.Agent = at(totals.agents, i)
    // Every connector tool shows up on some day: the days with calls take connectors in turn.
    if (at(totals.mcp, i) > 0) tools[`mcp__conector${(mcpDay++ % Math.max(1, connectors)) + 1}__accion`] = at(totals.mcp, i)
    // The rest of the tools, once each on the first day: variety is counted over the period.
    if (i === 0) for (const name of filler) tools[name] = 1
    const day: Day = {
      prompts: at(totals.prompts, i),
      first,
      last: first + hours * HOUR_MS,
      sessions: at(totals.sessions, i),
      gaps: at(totals.gaps, i),
      quick: at(totals.quick, i),
      tools,
      tokens,
      files: at(totals.files, i),
      plans: at(totals.plans, i),
      steer: at(totals.steer, i),
      desktop: at(totals.desktop, i),
      commands: at(totals.commands, i),
      auto: at(totals.auto, i),
      build: at(totals.build, i),
      mobile: at(totals.mobile, i),
      artifacts: at(totals.artifacts, i),
      cloud: at(totals.cloud, i),
      memory: at(totals.memory, i),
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
        return [metric.id, { sum: Math.max(1, Math.min(5, spec.text + noise)), n: 1, v: SCALE_VERSION }]
      }),
    )
  })
  return text
}

// The observable rates of each text dimension for this person: rates[k] = % of prompts at the anchor of E1 level
// k+1 or above. Up to the person's level they clear the cut with room (and never rise: a higher anchor is rarer);
// the next level stays at half its cut.
export const personaRates = (spec: PersonaSpec): Record<string, number[]> =>
  Object.fromEntries(
    TEXT_METRICS.map(metric => {
      const cuts = DIM_CUTS[metric.id] as Cuts
      const level = spec.level - 1
      const rates = cuts.map((cut, k) => (k < level ? Math.max(...cuts.slice(k, level)) * 1.15 : k === level ? cut * 0.5 : 0))
      return [metric.id, rates]
    }),
  )

// ── Talent ─────────────────────────────────────────────────────────────────────────────────────────────
// Every archetype gets the points of the middle of its band; the co-created share lands in its band too.
// Weekdays at 10:00 in Mexico City (never off hours), under TALENT.dayCap points per day and axis.
export const personaTalent = (spec: PersonaSpec, now: number = PERSONA_NOW): TalentStore => {
  // The two strongest axes are the pair: they also stay under the pair's next cut.
  const pairCap = spec.level < 5 ? (PAIR_CUTS[spec.level - 1] as number) - 1 : Number.POSITIVE_INFINITY
  const targets = Object.fromEntries(
    Object.entries(ARCHETYPE_CUTS).map(([id, cuts]) => [id, Math.max(Math.ceil(bandOf(cuts, spec.level)[0]), Math.min(pairCap, Math.round(inBand(cuts, spec.level, 0.5))))]),
  ) as Record<string, number>
  const peak = Math.max(...Object.values(targets))
  const need = Math.max(TALENT.minDays + 1, Math.ceil(peak / (TALENT.dayCap - 1)))
  const weekdays: string[] = []
  for (let back = 0; weekdays.length < need && back < TALENT.keepDays - 1; back++) {
    const key = dayKey(now - back * DAY_MS)
    const weekday = new Date(`${key}T12:00:00Z`).getUTCDay()
    if (weekday !== 0 && weekday !== 6) weekdays.push(key)
  }
  const per = Object.fromEntries(Object.entries(targets).map(([id, total]) => [id, spread(total, weekdays.length)])) as Record<string, number[]>
  const cocreated = Object.values(targets).reduce((a, b) => a + b, 0)
  const share = inBand(COCREATION_CUTS, spec.level, 0.5) / 100
  const handed = spread(Math.max(0, Math.round(cocreated / share - cocreated)), weekdays.length)
  let store = emptyTalent()
  weekdays.forEach((key, i) => {
    const labels: TalentLabel[] = []
    for (const [id, counts] of Object.entries(per)) for (let k = 0; k < (counts[i] ?? 0); k++) labels.push({ t: 'c', a: [id], e: 'corrige el resultado con criterio propio' })
    for (let k = 0; k < (handed[i] ?? 0); k++) labels.push({ t: 'd', a: [] })
    const start = Date.parse(`${key}T16:00:00Z`)
    store = addTalent(store, labels, labels.map((_, k) => start + k * 1_000), now)
  })
  return store
}
