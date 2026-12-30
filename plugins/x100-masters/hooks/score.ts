// Pure scoring: daily usage counters → code metrics, text levels → profile. No engine calls here.
import { ALL_METRICS, CATEGORIES, CODE_METRICS, TEXT_METRICS, WEIGHTS, codeLevel, levelName, levelOf } from './rubric'
import { MINIMUMS, levelToPercent } from './baseline'
import type { Category, Evaluator, MastersProfile, MetricResult, Potential, Recommendation } from '../types'
import type { ScoreLog } from './nudge'

export type Day = {
  prompts: number
  first: number
  last: number
  sessions: number
  gaps: number
  quick: number
  tools: Record<string, number>
  tokens: number
  files: number
  plans: number
  steer: number
  desktop: number
  // Added in 0.2.0: days kept from 0.1.0 lack them, so every read goes through `?? 0`.
  commands?: number
  auto?: number
  build?: number
  // Added in 0.5.0: prompts sent from the phone or the web (Remote Control), artifacts published, cloud launches.
  mobile?: number
  artifacts?: number
  cloud?: number
  // Added in 0.6.0: writes to Claude's memory (memory/*.md, MEMORY.md, CLAUDE.md).
  memory?: number
}
export type Usage = Record<string, Day>
// 0.8.0: the scale the levels are read on. A reading stored without this mark (or with another) was made on the older, softer
// scale: it counts as old, is never mixed with new ones and is read again. Bump it whenever a cut or an anchor gets harder.
export const SCALE_VERSION = '0.8'
// The scale of a plugin version (the sealed envelope carries `version`): 0.8.0 and later read on SCALE_VERSION, older ones are «anterior».
export const scaleOfVersion = (version: string): string => {
  const [major = 0, minor = 0] = version.split('.').map(part => Number.parseInt(part, 10))
  return major > 0 || minor >= 8 ? SCALE_VERSION : 'anterior'
}
export type TextLevel = { level: number; evaluator: Evaluator; model: string; at: string; v?: string }

const DAY_MS = 86_400_000

// Mexico City time (UTC-6, no daylight saving): the day a prompt counts for.
export const dayKey = (ms: number) => new Date(ms - 6 * 3_600_000).toISOString().slice(0, 10)

export const emptyDay = (now: number): Day => ({ prompts: 0, first: now, last: now, sessions: 0, gaps: 0, quick: 0, tools: {}, tokens: 0, files: 0, plans: 0, steer: 0, desktop: 0, commands: 0, auto: 0, build: 0 })

// 60 days are kept (0.8.0, was 45): the «momento actual» reads the last 30, the «nivel real» the last 60.
export const KEEP_DAYS = 60
export const prune = (usage: Usage, now: number, days: number = KEEP_DAYS): Usage => {
  const from = dayKey(now - days * DAY_MS)

  return Object.fromEntries(Object.entries(usage).filter(([key]) => key >= from))
}

const FILE = /@[\w./\\-]+|[A-Za-z]:\\[^\s]+|(?:^|\s)[\w-]+\/[\w./-]+\.\w{1,5}\b|\b[\w-]+\.(?:md|ts|tsx|js|py|csv|xlsx|json|sql|pdf|html)\b/
// Files that make up a person's system: skills, rules, instructions, hooks, mods and settings.
const SYSTEM_FILE = /(SKILL\.md|CLAUDE\.md|AGENTS\.md|[\\/]\.claude[\\/](skills|rules|commands|agents|hooks|dev-mods|workflows)[\\/]|settings(\.local)?\.json|plugin\.json|hooks\.json)/i
export const isSystemFile = (path: string) => SYSTEM_FILE.test(path)
// Memory files: <anything>/memory/<name>.md, MEMORY.md and CLAUDE.md.
export const MEMORY_FILE = /[\\/]memory[\\/][^\\/]+\.md$|(^|[\\/])(CLAUDE|MEMORY)\.md$/i
export const MEMORY_TOOLS = new Set(['Write', 'Edit', 'MultiEdit'])
// A tool call that saves something into memory.
export const isMemoryWrite = (name: string, input: Record<string, unknown>) => MEMORY_TOOLS.has(name) && MEMORY_FILE.test(String(input.file_path ?? ''))
// Tools that keep work running on its own: loops, schedules, monitors and triggers.
export const AUTOMATION_TOOLS = new Set(['CronCreate', 'ScheduleWakeup', 'Monitor', 'RemoteTrigger', 'mcp:scheduled-tasks'])
export const AUTOMATION_SKILLS = new Set(['loop', 'schedule'])
// A tool call that sets something running on its own. `key` is the counter key (mcp__x__y → mcp:x). Listing or reading a
// remote trigger launches nothing.
export const isAutomationCall = (key: string, name: string, input: Record<string, unknown>) =>
  (AUTOMATION_TOOLS.has(key) && !(name === 'RemoteTrigger' && (input.action === 'list' || input.action === 'get'))) || (name === 'Skill' && AUTOMATION_SKILLS.has(String(input.skill ?? '')))

const PLAN = /\b(dame|arma|haz|escribe|prop[oó]n|pres[eé]ntame|prep[aá]rame)\s+(primero\s+)?(un|el|tu)\s+plan\b|\bantes de (hacer|ejecutar|construir|empezar|tocar|cambiar)\b|\bno (hagas|escribas|cambies|toques) nada\b|\bespera mi (ok|visto bueno|aprobaci[oó]n)\b|\bspec\b|\bespecificaci[oó]n\b|\bentrev[ií]stame\b|\bhazme (las |unas )?preguntas\b|\best[aá] (listo|terminado) cuando\b|^\s*\/(plan|goal)\b/i

export const mentionsFile = (text: string) => FILE.test(text)
export const mentionsPlan = (text: string) => PLAN.test(text)
// Tools that show a spec step: a plan presented, or Claude interviewing the person.
export const SPEC_TOOLS = new Set(['ExitPlanMode', 'AskUserQuestion'])
const SPEC_FILE = /(^|[\\/])(spec|plan|especificaci[oó]n)[\w .-]*\.md$/i
export const isSpecFile = (path: string) => SPEC_FILE.test(path)

// The raw value of each code metric over the kept days.
export const codeValues = (usage: Usage): Record<string, number> => {
  const days = Object.values(usage).filter(day => day.prompts > 0)
  const active = days.length
  const keys = Object.keys(usage).sort()
  const first = keys[0]
  const last = keys[keys.length - 1]
  const span = first === undefined || last === undefined ? 0 : Math.min(30, Math.max(15, Math.round((Date.parse(`${last}T12:00:00Z`) - Date.parse(`${first}T12:00:00Z`)) / 86_400_000) + 1))
  const sum = (pick: (day: Day) => number) => days.reduce((total, day) => total + pick(day), 0)
  const tools: Record<string, number> = {}
  for (const day of days) for (const [name, count] of Object.entries(day.tools)) tools[name] = (tools[name] ?? 0) + count
  const prompts = sum(day => day.prompts)
  const sessions = sum(day => day.sessions)
  const gaps = sum(day => day.gaps)
  const mcp = Object.entries(tools).filter(([name]) => name.startsWith('mcp')).reduce((total, [, count]) => total + count, 0)
  const per = (value: number, base: number) => (base > 0 ? value / base : 0)

  return {
    // Days of use scaled to 30 when less history exists (a first sweep sees 15 days; never fewer than 15 assumed).
    adopcion: span > 0 ? Math.min(30, (active * 30) / span) : 0,
    frecuencia: per(sum(day => day.quick), gaps),
    jornada: per(sum(day => (day.last - day.first) / 3_600_000), active),
    sesiones: per(sessions, active),
    profundidad: per(prompts, sessions),
    consumo: per(sum(day => day.tokens), active),
    variedad: Object.keys(tools).length,
    contexto: per(sum(day => day.files), prompts),
    planificacion: per(sum(day => day.plans) * 100, prompts),
    skills: per(tools.Skill ?? 0, active),
    conectores: per(mcp, active),
    conduccion: per(sum(day => day.steer) * 100, prompts),
    escritorio: per(sum(day => day.desktop), prompts),
    delegacion: per((tools.Agent ?? 0) + (tools.Task ?? 0) + (tools.Workflow ?? 0), active),
    automatizacion: per(sum(day => day.auto ?? 0), active),
    comandos: per(sum(day => day.commands ?? 0), prompts),
    construccion: per(sum(day => day.build ?? 0), active),
    movil: per(days.filter(day => (day.mobile ?? 0) > 0).length, active),
    artefactos: per(sum(day => day.artifacts ?? 0), active),
    nube: per(sum(day => day.cloud ?? 0), active),
    memoria: per(sum(day => day.memory ?? 0), active),
  }
}

// 0.7.0: phone and cloud use is only seen when it passes through this computer (Remote Control prompts, cloud launches
// made here). A person with none in the window is not at zero: the metric is «sin medir» (null) and stays out of the
// average of its category. The day field each one counts in:
export const UNMEASURED_FIELD: Record<string, 'mobile' | 'cloud'> = { movil: 'mobile', nube: 'cloud' }
// True when the metric cannot be measured over this usage: it is a phone/cloud metric and no day in it has a count.
export const isUnmeasured = (id: string, usage: Usage): boolean => {
  const field = UNMEASURED_FIELD[id]
  return field !== undefined && !Object.values(usage).some(day => (day[field] ?? 0) > 0)
}

export const totals = (usage: Usage) => {
  const days = Object.values(usage).filter(day => day.prompts > 0)

  return {
    dias_activos: days.length,
    prompts: days.reduce((total, day) => total + day.prompts, 0),
    sesiones: days.reduce((total, day) => total + day.sessions, 0),
    tokens: days.reduce((total, day) => total + day.tokens, 0),
  }
}

// A Haiku window moves the level a third of the way; Sonnet's daily reading replaces it.
export const mergeLevel = (prev: TextLevel | undefined, level: number, evaluator: Evaluator, model: string, at: string): TextLevel =>
  evaluator === 'haiku' && prev !== undefined && prev.v === SCALE_VERSION ? { level: prev.level * 0.7 + level * 0.3, evaluator, model, at, v: SCALE_VERSION } : { level, evaluator, model, at, v: SCALE_VERSION }

// Each day's readings of the text metrics: Haiku windows add up, Sonnet's daily reading wins.
// `v` is the scale the reading was made on (SCALE_VERSION); without it the reading is old and counts for nothing.
export type DayReading = { sum: number; n: number; sonnet?: number; v?: string }
export type DayText = Record<string, Record<string, DayReading>>

export const addReading = (days: DayText, key: string, levels: Record<string, unknown>, isSonnet: boolean) => {
  const today = (days[key] ??= {})
  for (const metric of TEXT_METRICS) {
    const level = Number(levels[metric.id])
    if (!Number.isFinite(level) || level < 1 || level > 5) continue
    // A reading of the older scale is replaced, never added to.
    if (today[metric.id]?.v !== SCALE_VERSION) today[metric.id] = { sum: 0, n: 0, v: SCALE_VERSION }
    const reading = today[metric.id] as DayReading
    if (isSonnet) reading.sonnet = level
    else {
      reading.sum += level
      reading.n += 1
    }
  }
  // Only the last 60 days are kept.
  for (const old of Object.keys(days).sort().slice(0, -KEEP_DAYS)) delete days[old]
}

const readingOf = (reading: DayReading | undefined) =>
  reading === undefined || reading.v !== SCALE_VERSION ? undefined : (reading.sonnet ?? (reading.n > 0 ? reading.sum / reading.n : undefined))

export const AVERAGE_DAYS = 10
const DAY = 86_400_000
const round1 = (n: number) => Math.round(n * 10) / 10
const mean = (list: number[]) => (list.length === 0 ? null : list.reduce((a, b) => a + b, 0) / list.length)
// 0.6.0 (hilo E, 2026-11-28): the 1-5 average maps to 0-100 through the seniority curve of baseline.ts, anchored
// Junior 25 · Semi-senior 45 · Senior 70 · Referente 90. It replaces 0.5.0's x·(1+x)/2 and stays acid, never
// optimistic: it is never above the straight line, but a raw 80 now reads 76 instead of 72.
export const toPercent = (levels: number[]) => {
  const avg = mean(levels)
  return avg === null ? null : Math.round(levelToPercent(avg))
}
// The tier name is the 0.6.1 display level of the score (LEVELS in rubric.ts). Seniority (seniorityOf, TIERS) stays
// for the rings, the segments and the areas; it no longer names the score.
export const tierOf = (score: number): string => levelName(score)
export const realTierOf = (score: number): string => levelName(score)

// The usage a given day saw: its own trailing 30 days.
const upTo = (usage: Usage, key: string) => {
  const from = dayKey(Date.parse(`${key}T12:00:00Z`) - 30 * DAY)
  return Object.fromEntries(Object.entries(usage).filter(([day]) => day <= key && day >= from))
}

// Each active day's level of every metric: code from that day's trailing usage, text from that day's readings.
const dailyLevels = (usage: Usage, dayText: DayText, days: string[]) =>
  days.map(key => {
    const values = codeValues(upTo(usage, key))
    const levels: Record<string, number | undefined> = {}
    const window = upTo(usage, key)
    for (const metric of CODE_METRICS) levels[metric.id] = isUnmeasured(metric.id, window) ? undefined : codeLevel(metric, values)
    for (const metric of TEXT_METRICS) levels[metric.id] = readingOf(dayText[key]?.[metric.id])
    return levels
  })

// The profile shown and sent: every metric averaged over the last 10 days of use.
const perfilDe = (
  email: string,
  usage: Usage,
  dayText: DayText,
  text: Record<string, TextLevel>,
  recommendations: Recommendation[],
  summary: string,
  now: number,
  memory: RealMemory = {},
): MastersProfile => {
  const at = new Date(now).toISOString()
  const kept = prune(usage, now, 30)
  const active = Object.keys(kept).filter(key => (kept[key]?.prompts ?? 0) > 0).sort().slice(-AVERAGE_DAYS)
  const daily = dailyLevels(kept, dayText, active)
  const values = codeValues(kept)
  // Adoption is a count of days, so it is judged on the whole period, not day by day.
  const adoption = CODE_METRICS.find(metric => metric.id === 'adopcion')
  const averaged = (id: string) =>
    id === 'adopcion' && adoption !== undefined && active.length > 0
      ? levelOf(values.adopcion ?? 0, adoption.cuts)
      : mean(daily.map(levels => levels[id]).filter((level): level is number => level !== undefined))
  const metrics: MetricResult[] = [
    ...CODE_METRICS.map(metric => {
      const level = averaged(metric.id)
      return { id: metric.id, category: metric.category, level: level === null ? null : round1(level), value: Math.round((values[metric.id] ?? 0) * 100) / 100, evaluator: 'codigo' as const, model: 'reglas-v4', at }
    }),
    ...TEXT_METRICS.map(metric => {
      // A text level stored on the older scale is not a fallback.
      const found = text[metric.id]?.v === SCALE_VERSION ? text[metric.id] : undefined
      const level = averaged(metric.id) ?? found?.level ?? null
      return { id: metric.id, category: metric.category, level: level === null ? null : round1(level), evaluator: found?.evaluator ?? 'haiku', model: found?.model ?? 'haiku', at: found?.at ?? at }
    }),
  ]
  const levelsOf = (category: Category, pick: (id: string) => number | null | undefined) =>
    ALL_METRICS.filter(metric => metric.category === category).map(metric => pick(metric.id)).filter((level): level is number => typeof level === 'number')
  const categories = Object.fromEntries(CATEGORIES.map(category => [category, toPercent(levelsOf(category, id => metrics.find(metric => metric.id === id)?.level))])) as Record<Category, number | null>
  const trend = Object.fromEntries(CATEGORIES.map(category => [category, daily.map(levels => toPercent(levelsOf(category, id => levels[id])))])) as Record<Category, (number | null)[]>
  const scored = CATEGORIES.filter(category => categories[category] !== null)
  const weight = scored.reduce((total, category) => total + WEIGHTS[category], 0)
  const score = weight === 0 ? 0 : Math.round(scored.reduce((total, category) => total + WEIGHTS[category] * (categories[category] as number), 0) / weight)
  const real = potentialLevels(usage, dayText, now, Object.fromEntries(metrics.map(metric => [metric.id, metric.level])), memory)
  for (const metric of metrics) metric.potential = real.levels[metric.id] ?? null
  const potential: Potential | null = real.days === 0 && Object.keys(memory).length === 0 ? null : { score: real.score, tier: real.tier, categories: real.categories, confidence: real.confidence, crack: real.crack, recurrent: real.recurrent }
  const realToday = real.today
  const used = active.reduce((total, key) => total + (kept[key]?.prompts ?? 0), 0)

  return {
    email,
    score,
    tier: tierOf(score),
    categories,
    metrics,
    recommendations,
    summary,
    prompts: used,
    days: active.length,
    trend,
    potential,
    realToday,
    escala: SCALE_VERSION,
    updatedAt: at,
  }
}

// 0.12: everything the person did in Claude: Claude Code plus Cowork and the chat (fuentes.ts), with the readings of all of it.
export type Todo = { uso: Usage; texto: DayText }
const mayor = (a: number | null | undefined, b: number | null | undefined): number | null => (typeof a !== 'number' ? (b ?? null) : typeof b !== 'number' ? a : Math.max(a, b))
// The profile is made twice, on Claude Code alone and on everything, and each figure keeps the better of the two. More evidence of the person
// can raise a figure and never lower it: a chat has no tools, files nor commands, and averaging it in would punish using more of Claude.
// Without other sources it is exactly the calculation of always, so people stay comparable.
export const buildProfile = (
  email: string,
  usage: Usage,
  dayText: DayText,
  text: Record<string, TextLevel>,
  recommendations: Recommendation[],
  summary: string,
  now: number,
  memory: RealMemory = {},
  todo: Todo | null = null,
): MastersProfile => {
  const solo = perfilDe(email, usage, dayText, text, recommendations, summary, now, memory)
  if (todo === null) return solo
  const con = perfilDe(email, todo.uso, todo.texto, text, recommendations, summary, now, memory)
  const metrics = solo.metrics.map((metric, i): MetricResult => {
    const other = con.metrics[i] as MetricResult
    return { ...((other.level ?? 0) > (metric.level ?? 0) ? other : metric), potential: mayor(metric.potential, other.potential) }
  })
  // A category is read again from the better figures; it is never below what Claude Code alone gave (a figure measured only by the other
  // sources can be low and enter the average).
  const reune = (pick: (metric: MetricResult) => number | null | undefined, base: (from: MastersProfile) => Record<Category, number | null> | undefined) => {
    const categories = Object.fromEntries(CATEGORIES.map(category => [category, mayor(base(solo)?.[category], toPercent(metrics.filter(metric => metric.category === category).map(pick).filter((level): level is number => typeof level === 'number')))])) as Record<Category, number | null>
    const scored = CATEGORIES.filter(category => categories[category] !== null)
    const weight = scored.reduce((total, category) => total + WEIGHTS[category], 0)
    return { categories, score: weight === 0 ? 0 : Math.round(scored.reduce((total, category) => total + WEIGHTS[category] * (categories[category] as number), 0) / weight) }
  }
  const hoy = reune(metric => metric.level, from => from.categories)
  const score = Math.max(solo.score, hoy.score)
  const real = reune(metric => metric.potential, from => from.potential?.categories)
  const realScore = Math.max(solo.potential?.score ?? 0, real.score)
  const confidence = Math.max(solo.potential?.confidence ?? 0, con.potential?.confidence ?? 0)
  const realToday: Record<string, number> = { ...con.realToday }
  for (const [id, level] of Object.entries(solo.realToday)) realToday[id] = Math.max(level, realToday[id] ?? 0)

  return {
    ...con,
    score,
    tier: tierOf(score),
    categories: hoy.categories,
    metrics,
    potential: solo.potential === null && con.potential === null ? null : { score: realScore, tier: realTierOf(realScore), categories: real.categories, confidence, crack: realScore >= REAL.crackScore && confidence >= REAL.crackConfidence, recurrent: Math.max(solo.potential?.recurrent ?? 0, con.potential?.recurrent ?? 0) },
    realToday,
  }
}

// The score log rebuilt on the current scale (0.8.0, after the one-time sweep): each past day read as if it were that day's close,
// with only the use and the readings up to it. Today is left to the live log. Days without prompts are skipped.
export const rebuildScoreLog = (usage: Usage, dayText: DayText, now: number, days: number = KEEP_DAYS, todo: Todo | null = null): ScoreLog => {
  const log: ScoreLog = {}
  const today = dayKey(now)
  const from = dayKey(now - days * DAY)
  const upTo = <T,>(record: Record<string, T>, key: string) => Object.fromEntries(Object.entries(record).filter(([item]) => item <= key))
  const visto = todo?.uso ?? usage
  for (const key of Object.keys(visto).sort()) {
    if (key < from || key >= today || (visto[key]?.prompts ?? 0) <= 0) continue
    // 23:59:59 of that day in Mexico City (UTC-6).
    const close = Date.parse(`${key}T00:00:00Z`) + 6 * 3_600_000 + DAY - 1
    const built = buildProfile('', upTo(usage, key), upTo(dayText, key), {}, [], '', close, {}, todo === null ? null : { uso: upTo(todo.uso, key), texto: upTo(todo.texto, key) })
    log[key] = { real: built.potential?.score ?? built.score, actual: built.score, escala: SCALE_VERSION }
  }

  return log
}

export const metricName = (id: string) => ALL_METRICS.find(metric => metric.id === id)?.name ?? id

// The first JSON object in a model answer, or undefined.
export const parseJson = (text: string): Record<string, unknown> | undefined => {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return undefined
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>
  } catch {
    return undefined
  }
}

// ── Nivel real ────────────────────────────────────────────────────────────────────────────────────────
// 0.8.0 (regla de Tomás 2026-11-30): the highest level a person reached on at least 10 DAYS of the last 60, with at least 3
// of those days inside one window of 15 calendar days. A «time» is a day on which the level was reached (once or ten times that
// day counts one). Once reached it is remembered for 180 days, so vacations or light weeks never pull it down. Light days (few
// prompts or tokens) never count. 0.5.0-0.7.x asked 4 times in 45 days, 2 of them within 10 days, memory 120.
export const REAL = {
  minPrompts: 8, // a day with fewer prompts is a light day
  minTokens: 50_000, // …and so is one under the first «consumo» cut
  window: 60, // days read
  times: 10, // days on which the level must be reached
  within: 15, // …and some `spread` of them inside this many calendar days
  spread: 3, // days that must fall inside one `within` window
  memory: 180, // days a reached level is remembered
  fullDays: MINIMUMS.realFullDays, // substantive days for full confidence (advisor table: 10, was 8)
  crackScore: MINIMUMS.crackScore, // the Referente band
  crackConfidence: MINIMUMS.crackConfidence, // advisor table: 1, was 0.75
} as const

// Counted over the whole period: one day alone says nothing about them.
const PERIOD_METRICS = new Set(['adopcion', 'variedad'])

export const isSubstantive = (day: Day | undefined): day is Day => day !== undefined && day.prompts >= REAL.minPrompts && day.tokens >= REAL.minTokens

// Each day's recurrent maximum, per metric, for the 180-day memory (kept in the store as `realMemory`).
export type RealMemory = Record<string, Record<string, number>>

// The Potential of types/index.d.ts plus what the spider, the memory and the audit need.
export type PotentialLevels = Potential & {
  // Level 1-5 per metric, never under the current one; null when nothing was ever seen. Goes to MetricResult.potential.
  levels: Record<string, number | null>
  // Today's recurrent maximum per metric (only the metrics that qualified): written into the memory.
  today: Record<string, number>
  // Substantive days with evidence behind each metric.
  evidence: Record<string, number>
  // Substantive days in the window.
  days: number
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n))
const noonOf = (key: string) => Date.parse(`${key}T12:00:00Z`)

// The highest level reached on `times` different days, `spread` of them inside one window of `within` calendar days (a window
// of 15 days spans day 1 to day 15: its ends are 14 days apart); null when none qualifies. A day counts once however many times
// the level was reached in it.
export const recurrentMax = (seen: readonly { key: string; level: number }[], times: number = REAL.times, within: number = REAL.within, spread: number = REAL.spread): number | null => {
  const candidates = [...new Set(seen.map(item => item.level))].sort((a, b) => b - a)
  for (const level of candidates) {
    const days = [...new Set(seen.filter(item => item.level >= level).map(item => item.key))].sort().map(noonOf)
    if (days.length < times) continue
    if (days.some((ms, i) => i + spread - 1 < days.length && (days[i + spread - 1] as number) - ms <= (within - 1) * DAY)) return level
  }
  return null
}

// What the store keeps under `realMemory`: the days plus the scale they were computed on. A memory of another scale (or the bare
// 0.7.x map) is forgotten: its levels were read on the softer scale and must not hold up the new one.
export type RealMemoryStore = { escala: string; dias: RealMemory }
export const memoryOf = (raw: unknown): RealMemory => {
  const found = raw as Partial<RealMemoryStore> | null | undefined
  return found !== null && typeof found === 'object' && found.escala === SCALE_VERSION && found.dias !== null && typeof found.dias === 'object' ? (found.dias as RealMemory) : {}
}
export const memoryStore = (dias: RealMemory): RealMemoryStore => ({ escala: SCALE_VERSION, dias })

// The memory's best level per metric over the last 180 days.
export const remembered = (memory: RealMemory, now: number): Record<string, number> => {
  const from = dayKey(now - REAL.memory * DAY)
  const best: Record<string, number> = {}
  for (const [key, levels] of Object.entries(memory)) {
    if (key < from) continue
    for (const [id, level] of Object.entries(levels)) best[id] = Math.max(best[id] ?? 0, level)
  }
  return best
}

// Adds today's recurrent maxima to the memory and drops what is older than 180 days.
export const remember = (memory: RealMemory, now: number, today: Record<string, number>): RealMemory => {
  const from = dayKey(now - REAL.memory * DAY)
  const kept: RealMemory = Object.fromEntries(Object.entries(memory).filter(([key]) => key >= from))
  const key = dayKey(now)
  const day = { ...(kept[key] ?? {}) }
  for (const [id, level] of Object.entries(today)) day[id] = Math.max(day[id] ?? 0, level)
  if (Object.keys(day).length > 0) kept[key] = day
  return kept
}

// `current` is the level of each metric in the «momento actual» web (profile.metrics), so the real web never falls inside it.
export const potentialLevels = (
  usage: Usage,
  dayText: DayText,
  now: number,
  current: Record<string, number | null | undefined> = {},
  memory: RealMemory = {},
): PotentialLevels => {
  const kept = prune(usage, now, REAL.window)
  const keys = Object.keys(kept).filter(key => isSubstantive(kept[key])).sort()
  const period = codeValues(prune(usage, now, 30))
  const best = remembered(memory, now)
  // Each substantive day on its own: code from that day's counters alone, text from that day's readings.
  const perDay = keys.map(key => {
    const values = codeValues({ [key]: kept[key] as Day })
    const levels: Record<string, number | undefined> = {}
    for (const metric of CODE_METRICS) if (!PERIOD_METRICS.has(metric.id)) levels[metric.id] = codeLevel(metric, values)
    for (const metric of TEXT_METRICS) levels[metric.id] = readingOf(dayText[key]?.[metric.id])
    return { key, levels }
  })
  const levels: Record<string, number | null> = {}
  const today: Record<string, number> = {}
  const evidence: Record<string, number> = {}
  let recurrent = 0

  for (const metric of ALL_METRICS) {
    const shown = current[metric.id] ?? null
    if (isUnmeasured(metric.id, kept)) {
      levels[metric.id] = null
      evidence[metric.id] = 0
      continue
    }
    if (PERIOD_METRICS.has(metric.id)) {
      const cuts = CODE_METRICS.find(item => item.id === metric.id)?.cuts ?? []
      const whole = Object.keys(kept).length === 0 ? null : levelOf(period[metric.id] ?? 0, cuts)
      if (whole !== null && keys.length >= REAL.times) today[metric.id] = whole
      const real = Math.max(whole ?? 0, best[metric.id] ?? 0, shown ?? 0)
      levels[metric.id] = real === 0 ? null : round1(real)
      evidence[metric.id] = keys.length
      continue
    }
    const seen = perDay.flatMap(day => {
      const level = day.levels[metric.id]
      return level === undefined ? [] : [{ key: day.key, level }]
    })
    const top = recurrentMax(seen)
    if (top !== null) {
      today[metric.id] = top
      recurrent += 1
    }
    evidence[metric.id] = seen.length
    const real = Math.max(top ?? 0, best[metric.id] ?? 0, shown ?? 0)
    levels[metric.id] = real === 0 ? null : round1(real)
  }

  const inCategory = (category: Category) =>
    ALL_METRICS.filter(metric => metric.category === category)
      .map(metric => levels[metric.id])
      .filter((level): level is number => typeof level === 'number')
  const categories = Object.fromEntries(CATEGORIES.map(category => [category, toPercent(inCategory(category))])) as Record<Category, number | null>
  const scored = CATEGORIES.filter(category => categories[category] !== null)
  const weight = scored.reduce((total, category) => total + WEIGHTS[category], 0)
  const score = weight === 0 ? 0 : Math.round(scored.reduce((total, category) => total + WEIGHTS[category] * (categories[category] as number), 0) / weight)
  const confidence = Math.round(clamp01(keys.length / REAL.fullDays) * 100) / 100

  return {
    levels,
    today,
    evidence,
    confidence,
    days: keys.length,
    categories,
    score,
    tier: realTierOf(score),
    crack: score >= REAL.crackScore && confidence >= REAL.crackConfidence,
    recurrent,
  }
}
