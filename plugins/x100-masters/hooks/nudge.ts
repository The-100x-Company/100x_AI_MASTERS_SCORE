// The nudge beside «Tu AI Score» in the band: a celebration when something went up, otherwise one thing to try.
// Celebrations are counted here; the «intenta esto» tips come from Sonnet once a day (yesterday's use) and, until
// then, from fixed rules that push hardest on done criteria, verification, artifacts, schedules and automations.
import type { MastersProfile, Team } from '../types'
import type { Usage } from './score'
import { SCALE_VERSION, dayKey } from './score'
import { fmt, nombreParaModelo, t } from './i18n'

export type Nudge = { icon: string; text: string; tip?: boolean }
// `escala` (0.8.0): the scale that day's scores were read on (score.ts SCALE_VERSION); a day without it is of the older scale.
export type ScoreLog = Record<string, { real: number; actual: number; escala?: string; propio?: number }>

const level = (profile: MastersProfile, id: string) => profile.metrics.find(metric => metric.id === id)?.level ?? null
const value = (profile: MastersProfile, id: string) => profile.metrics.find(metric => metric.id === id)?.value ?? 0

// Tools worth celebrating the first time, in plain words (the words live in the dictionary: nudge.herramientas).

const isWeekend = (key: string) => {
  const weekday = new Date(`${key}T12:00:00Z`).getUTCDay()
  return weekday === 0 || weekday === 6
}

// Working days in a row with Claude, ending today or the last working day; weekends never break it.
export const streak = (usage: Usage, now: number) => {
  let count = 0
  let missed = 0
  for (let back = 0; back < 60; back++) {
    const key = dayKey(now - back * 86_400_000)
    const used = (usage[key]?.prompts ?? 0) > 0
    if (used) {
      count += 1
      continue
    }
    if (isWeekend(key)) continue
    // Today may simply not have started yet.
    if (back === 0 && missed === 0) {
      missed = 1
      continue
    }
    break
  }
  return count
}

const rankOf = (team: Team | null) => {
  const people = team?.personas ?? []
  const at = people.findIndex(person => person.yo)
  return at < 0 ? null : at + 1
}

export const celebrations = (profile: MastersProfile, usage: Usage, log: ScoreLog, team: Team | null, lastRank: number | null, now: number): Nudge[] => {
  const out: Nudge[] = []
  const today = dayKey(now)
  // Only a day read on the current scale compares: a rise across the change of scale is not a rise.
  const before = Object.keys(log).filter(key => key < today && log[key]?.escala === SCALE_VERSION).sort().pop()
  const prev = before === undefined ? undefined : log[before]
  const real = profile.potential?.score ?? profile.score
  if (prev !== undefined && real > prev.real) out.push({ icon: '🎉', text: fmt(real - prev.real === 1 ? t().nudge.subisteUno : t().nudge.subiste, { n: real - prev.real }) })
  else if (prev !== undefined && profile.score > prev.actual) out.push({ icon: '📈', text: fmt(profile.score - prev.actual === 1 ? t().nudge.momentoUno : t().nudge.momento, { n: profile.score - prev.actual }) })
  const rank = rankOf(team)
  if (rank !== null && lastRank !== null && rank < lastRank) out.push({ icon: '🏆', text: fmt(t().nudge.lugar, { lugar: rank, ranking: team?.ranking ?? t().nudge.rankingGenerico }) })
  const days = streak(usage, now)
  if (days >= 3) out.push({ icon: '🔥', text: fmt(t().nudge.racha, { n: days }) })
  const todayTools = Object.keys(usage[today]?.tools ?? {})
  const earlier = new Set(Object.entries(usage).filter(([key]) => key < today).flatMap(([, day]) => Object.keys(day.tools)))
  const fresh = todayTools.find(tool => t().nudge.herramientas[tool] !== undefined && !earlier.has(tool))
  if (fresh !== undefined) out.push({ icon: '✨', text: fmt(t().nudge.estrenaste, { algo: t().nudge.herramientas[fresh] ?? '' }) })
  if (profile.potential?.crack === true) out.push({ icon: '💎', text: t().nudge.crack })
  return out
}

// Until Sonnet writes today's tips: the weakest of the habits we push most, in that order.
export const ruleTips = (profile: MastersProfile): Nudge[] => {
  const tips: Nudge[] = []
  const low = (id: string, under = 3) => {
    const found = level(profile, id)
    return found === null || found < under
  }
  if (low('criterios')) tips.push({ icon: '✅', text: t().nudge.reglas.criterios })
  if (low('verificacion')) tips.push({ icon: '🔍', text: t().nudge.reglas.verificacion })
  if (value(profile, 'artefactos') === 0) tips.push({ icon: '🧩', text: t().nudge.reglas.artefactos })
  if (low('memoria')) tips.push({ icon: '🧠', text: t().nudge.reglas.memoria })
  if (low('automatizacion')) tips.push({ icon: '⏰', text: t().nudge.reglas.automatizacion })
  if (low('loops')) tips.push({ icon: '🎯', text: t().nudge.reglas.loops })
  if (value(profile, 'nube') === 0) tips.push({ icon: '☁️', text: t().nudge.reglas.nube })
  if (value(profile, 'movil') === 0) tips.push({ icon: '📱', text: t().nudge.reglas.movil })
  if (low('precision')) tips.push({ icon: '🎯', text: t().nudge.reglas.precision })
  if (low('edge_cases')) tips.push({ icon: '🧪', text: t().nudge.reglas.edgeCases })
  return tips
}

// 0.12 (Tomás, 2026-12-30): the once-a-day evaluation leaves this many messages written; the band turns through them without another call.
export const CONSEJOS_DIA = 12
export const parseNudges = (raw: unknown): Nudge[] =>
  (Array.isArray(raw) ? raw : [])
    .map(item => item as { icono?: unknown; texto?: unknown })
    .filter(item => typeof item.texto === 'string' && item.texto.trim() !== '')
    .map(item => ({ icon: typeof item.icono === 'string' && item.icono !== '' ? item.icono.slice(0, 4) : '💡', text: String(item.texto).trim().slice(0, 90) }))
    .slice(0, CONSEJOS_DIA)

// One message at a time, a new one every 20 minutes. The turn comes from the clock, so every open session shows the same one and a
// reload does not start over. Celebrations and tips alternate while there are both: a rise is seen soon and often, and never hides the tips.
export const TURNO_MS = 20 * 60_000
export const mezcla = (celebra: readonly Nudge[], consejos: readonly Nudge[]): Nudge[] =>
  consejos.length === 0 ? [...celebra] : consejos.flatMap((consejo, i) => (i < celebra.length ? [celebra[i] as Nudge, consejo] : [consejo])).concat(celebra.slice(consejos.length))
export const pickNudge = (list: readonly Nudge[], now: number): Nudge | null => (list.length === 0 ? null : (list[Math.floor(now / TURNO_MS) % list.length] ?? null))
export const faltaTurno = (now: number): number => TURNO_MS - (now % TURNO_MS)

// What the model is told so the text people read (advice, summary, nudges) comes back in their language. The prompts
// themselves stay in Spanish; only this closing line names the language.
export const instruccionConsejos = () => `Escribe los consejos en ${nombreParaModelo()}.`
export const instruccionDiaria = () => `Escribe el resumen, las recomendaciones y los empujones en ${nombreParaModelo()}.`
