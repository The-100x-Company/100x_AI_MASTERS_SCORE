import { expect, test } from 'claude-code/testing'
import { CODE_METRICS, TEXT_METRICS, levelOf } from './rubric'
import { DIM_CUTS } from './baseline-table'
import { PERSONAS, PERSONA_NOW, personaText, personaUsage } from './baseline-personas'
import { KEEP_DAYS, REAL, SCALE_VERSION, addReading, buildProfile, dayKey, emptyDay, memoryOf, memoryStore, mergeLevel, potentialLevels, prune, rebuildScoreLog, recurrentMax, remember, remembered, scaleOfVersion } from './score'
import type { DayText, RealMemory, Usage } from './score'

const DAY = 86_400_000
const NOW = Date.parse('2026-11-30T18:00:00Z')
// A calendar day `n` days before NOW, as the store keys it.
const key = (n: number) => dayKey(NOW - n * DAY)
const seen = (days: number[], level = 4) => days.map(n => ({ key: key(n), level }))
const range = (from: number, count: number, step = 1) => Array.from({ length: count }, (_, i) => from + i * step)

// ── 0.8.0 · Nivel real: 10 days in 60, 3 of them inside 15 calendar days, 180 days of memory ──────────────
test('the window is 60 days and the rule is 10 days in 60 with 3 inside 15', () => {
  expect(KEEP_DAYS).toBe(60)
  expect(REAL.window).toBe(60)
  expect(REAL.times).toBe(10)
  expect(REAL.within).toBe(15)
  expect(REAL.spread).toBe(3)
  expect(REAL.memory).toBe(180)
  const usage: Usage = { [key(60)]: emptyDay(NOW), [key(61)]: emptyDay(NOW) }
  expect(Object.keys(prune(usage, NOW))).toEqual([key(60)])
})

test('9 days are not enough, 10 days are', () => {
  expect(recurrentMax(seen(range(0, 9)))).toBeNull()
  expect(recurrentMax(seen(range(0, 10)))).toBe(4)
})

test('10 days with no 3 inside 15 calendar days do not count', () => {
  // Every 8 days: three in a row span 16 days.
  expect(recurrentMax(seen(range(0, 10, 8)))).toBeNull()
  // Every 7 days: 0, 7 and 14 fit a window of 15 days.
  expect(recurrentMax(seen(range(0, 10, 7)))).toBe(4)
})

test('exactly 3 inside 15: the third day 14 days after the first fits, 15 days after does not', () => {
  // Seven loners 10 days apart (no three of them near each other), then a trio of days.
  const loners = [90, 80, 70, 60, 50, 40, 30]
  expect(loners.length).toBe(7)
  // 14, 7 and 0 days back: the last is 14 days after the first, so the three sit inside one window of 15 calendar days.
  expect(recurrentMax(seen([...loners, 14, 7, 0]))).toBe(4)
  // 16, 8 and 0: the ends are 16 days apart, a window of 17: no three inside 15.
  expect(recurrentMax(seen([...loners, 16, 8, 0]))).toBeNull()
  // 15 days after the first (a window of 16) is not inside either.
  expect(recurrentMax(seen([...loners, 15, 7, 0]))).toBeNull()
})

test('a day counts once however many times the level was reached in it', () => {
  const many = Array.from({ length: 40 }, () => ({ key: key(0), level: 5 }))
  expect(recurrentMax(many)).toBeNull()
  expect(recurrentMax([...many, ...seen(range(1, 9), 5)])).toBe(5)
})

test('a higher level also counts toward the lower one', () => {
  // 4 days at 5 and 6 days at 4, all close: 5 has only 4 days, 4 has 10.
  const mixed = [...seen(range(0, 4), 5), ...seen(range(4, 6), 4)]
  expect(recurrentMax(mixed)).toBe(4)
})

const substantive = (n: number): Usage => {
  const out: Usage = {}
  for (const back of range(0, n)) out[key(back)] = { ...emptyDay(NOW), prompts: 12, sessions: 2, tokens: 10_000_000, first: NOW - 5 * 3_600_000, last: NOW }
  return out
}

test('end to end: 9 substantive days give no real level for a metric, 10 do; days older than 60 do not count', () => {
  expect(potentialLevels(substantive(9), {}, NOW).levels.consumo).toBeNull()
  expect(potentialLevels(substantive(10), {}, NOW).levels.consumo).toBe(5)
  // Nine days inside the window and one 61 days back: nine count.
  const old = { ...substantive(9), [key(61)]: { ...emptyDay(NOW), prompts: 12, sessions: 2, tokens: 10_000_000, first: NOW - 5 * 3_600_000, last: NOW } }
  expect(potentialLevels(old, {}, NOW).levels.consumo).toBeNull()
  // The day that is exactly 60 days back is inside.
  const edge = { ...substantive(9), [key(60)]: { ...emptyDay(NOW), prompts: 12, sessions: 2, tokens: 10_000_000, first: NOW - 5 * 3_600_000, last: NOW } }
  expect(potentialLevels(edge, {}, NOW).levels.consumo).toBe(5)
})

test('180 days of permanence: 179 days back still holds, 181 is gone', () => {
  const memory: RealMemory = { [key(179)]: { consumo: 4 }, [key(181)]: { loops: 5 } }
  expect(remembered(memory, NOW)).toEqual({ consumo: 4 })
  const next = remember(memory, NOW, { memoria: 3 })
  expect(Object.keys(next).sort()).toEqual([key(179), key(0)].sort())
  // A reached level holds up the real one when the use stops (vacations): no substantive day, memory only.
  const built = potentialLevels({}, {}, NOW, {}, { [key(100)]: { consumo: 4 } })
  expect(built.levels.consumo).toBe(4)
  expect(potentialLevels({}, {}, NOW, {}, { [key(181)]: { consumo: 4 } }).levels.consumo).toBeNull()
})

// ── 0.8.0 · «Se recalcula todo»: the scale mark ────────────────────────────────────────────────────────
test('scale: readings, text levels and memory without the mark are old and count for nothing', () => {
  expect(SCALE_VERSION).toBe('0.8')
  const day = key(1)
  const usage: Usage = { [day]: { ...emptyDay(NOW), prompts: 10, tokens: 100_000 } }
  const old: DayText = { [day]: { objetivo: { sum: 5, n: 1 } } }
  const fresh: DayText = { [day]: { objetivo: { sum: 5, n: 1, v: SCALE_VERSION } } }
  const level = (text: DayText) => buildProfile('', usage, text, {}, [], '', NOW).metrics.find(metric => metric.id === 'objetivo')?.level
  expect(level(old)).toBeNull()
  expect(level(fresh)).toBe(5)
  // The Haiku fallback of a text level stored on the old scale is ignored too.
  const stored = { objetivo: { level: 5, evaluator: 'haiku' as const, model: 'haiku', at: '' } }
  expect(buildProfile('', usage, {}, stored, [], '', NOW).metrics.find(metric => metric.id === 'objetivo')?.level).toBeNull()
  expect(buildProfile('', usage, {}, { objetivo: { ...stored.objetivo, v: SCALE_VERSION } }, [], '', NOW).metrics.find(metric => metric.id === 'objetivo')?.level).toBe(5)
  // A reading of the old scale is replaced by the new one, never added to; Haiku does not blend with an old level.
  const days: DayText = { [day]: { objetivo: { sum: 5, n: 1 } } }
  addReading(days, day, { objetivo: 2 }, false)
  expect(days[day]?.objetivo).toEqual({ sum: 2, n: 1, v: SCALE_VERSION })
  expect(mergeLevel(stored.objetivo, 2, 'haiku', 'haiku', '').level).toBe(2)
  expect(Math.round(mergeLevel({ ...stored.objetivo, v: SCALE_VERSION }, 2, 'haiku', 'haiku', '').level * 10)).toBe(41)
  // The memory: the bare 0.7.x map is forgotten, the marked one is kept.
  const bare = { [key(3)]: { consumo: 5 } }
  expect(memoryOf(bare)).toEqual({})
  expect(memoryOf(null)).toEqual({})
  expect(memoryOf(memoryStore(bare))).toEqual(bare)
  expect(memoryOf({ escala: '0.7', dias: bare })).toEqual({})
})

test('scale: the profile and the rebuilt score log carry the scale; a plugin version tells its scale', () => {
  const spec = PERSONAS[2]
  if (spec === undefined) throw new Error('no persona')
  const usage = personaUsage(spec)
  const profile = buildProfile('', usage, personaText(spec), {}, [], '', PERSONA_NOW)
  expect(profile.escala).toBe('0.8')
  const log = rebuildScoreLog(usage, personaText(spec), PERSONA_NOW)
  const days = Object.keys(log)
  expect(days.length).toBeGreaterThan(5)
  expect(days.includes(dayKey(PERSONA_NOW))).toBe(false) // today stays with the live log
  for (const entry of Object.values(log)) {
    expect(entry.escala).toBe('0.8')
    expect(entry.actual).toBeGreaterThan(0)
  }
  expect(scaleOfVersion('0.7.1')).toBe('anterior')
  expect(scaleOfVersion('0.8.0')).toBe('0.8')
  expect(scaleOfVersion('1.0.0')).toBe('0.8')
})

// ── 0.8.0 · One level harder ───────────────────────────────────────────────────────────────────────────
// The code cuts of 2026-11-28 (mesa de asesores), before the recalibration.
const BEFORE: Record<string, readonly [number, number, number, number]> = {
  adopcion: [3, 8, 16, 22], frecuencia: [0.3, 0.5, 0.66, 0.81], jornada: [0.75, 2.25, 4, 6], profundidad: [2, 4, 8, 15], consumo: [75000, 300000, 1500000, 5000000],
  variedad: [9, 19, 31, 46.5], contexto: [0.02, 0.08, 0.18, 0.35], planificacion: [0.5, 1.5, 4, 8], skills: [0.2, 0.75, 2, 5], conectores: [5, 22.5, 110, 500],
  conduccion: [0.4, 1, 2.75, 6], escritorio: [0.25, 0.5, 0.75, 0.95], movil: [0.05, 0.15, 0.3, 0.5], artefactos: [0.05, 0.25, 0.7, 2], nube: [0.04, 0.15, 0.4, 1.5],
  delegacion: [0.1, 0.5, 2, 8], automatizacion: [0.075, 0.3, 1, 3], comandos: [0.01, 0.03, 0.08, 0.15], construccion: [0.05, 0.275, 1, 3.5], memoria: [0.1, 0.65, 2, 5],
}

test('code metrics: the value that read Senior (4) now reads Semi-senior (3), Referente (5) reads Senior (4), the 5 needs more than before', () => {
  for (const metric of CODE_METRICS) {
    const before = BEFORE[metric.id]
    if (before === undefined) throw new Error(metric.id)
    expect(`${metric.id}:${levelOf(before[1], metric.cuts)}`).toBe(`${metric.id}:2`) // old Semi-senior → Junior
    expect(`${metric.id}:${levelOf(before[2], metric.cuts)}`).toBe(`${metric.id}:3`) // old Senior → Semi-senior
    expect(`${metric.id}:${levelOf(before[3], metric.cuts)}`).toBe(`${metric.id}:4`) // old Referente → Senior
    expect(`${metric.id}:${(metric.cuts[3] as number) > (before[3] as number)}`).toBe(`${metric.id}:true`)
  }
  expect(levelOf(2, DIM_CUTS.jornada_sesiones as number[])).toBe(2)
})

test('text metrics: every cut needs a higher share of the prompts, and the evaluator rules ask for concrete, repeated evidence', () => {
  const OLD_TEXT_OBJETIVO = [40, 27.5, 17.5, 7.5]
  const now = DIM_CUTS.objetivo as readonly number[]
  now.forEach((cut, i) => expect(cut).toBeGreaterThan(OLD_TEXT_OBJETIVO[i] as number))
  for (const metric of TEXT_METRICS) {
    const cuts = DIM_CUTS[metric.id] as readonly number[]
    expect(cuts.every((cut, i) => i === 0 || cut < (cuts[i - 1] as number))).toBe(true)
  }
})

test('a typical person reads 2 to 3 of 5; a 5 needs the rare level on its own cuts', () => {
  // The Semi-senior reference person (the typical one) reads level 3 at most in every code dimension, never 4 or 5.
  const spec = PERSONAS[1]
  if (spec === undefined) throw new Error('no persona')
  const profile = buildProfile('', personaUsage(spec), personaText(spec), {}, [], '', PERSONA_NOW)
  for (const metric of profile.metrics) expect(`${metric.id}:${(metric.level ?? 0) <= 3.5}`).toBe(`${metric.id}:true`)
})
