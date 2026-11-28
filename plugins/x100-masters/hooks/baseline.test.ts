import { expect, test } from 'claude-code/testing'
import { BASELINE, DIMENSIONS, NOT_SEPARATING, SENIORITY, levelToPercent, percentToLevel, seniorityOf, talentSeniority } from './baseline'
import { PERSONAS, PERSONA_NOW, personaTalent, personaText, personaUsage } from './baseline-personas'
import { AREAS, AREA_PERSONAS, AREA_TOP_ANCHOR } from './baseline-areas-fixtures'
import { ALL_METRICS, CATEGORIES, CODE_METRICS, TIERS, codeLevel } from './rubric'
import { buildProfile, codeValues, prune } from './score'
import { talentProfile } from './talent-score'

const run = (index: number) => {
  const spec = PERSONAS[index]
  if (spec === undefined) throw new Error('no persona')
  const usage = personaUsage(spec)
  const profile = buildProfile('persona@ejemplo.com', usage, personaText(spec), {}, [], '', PERSONA_NOW)
  return { spec, usage, profile }
}

test('E1: one scale, five levels, anchored 0 · 25 · 45 · 70 · 90', () => {
  expect(SENIORITY.map(item => item.name)).toEqual([...TIERS])
  expect(SENIORITY.map(item => item.anchor)).toEqual([0, 25, 45, 70, 90])
  for (const item of SENIORITY) {
    expect(item.examples.length).toBe(2)
    expect(seniorityOf(item.anchor).id).toBe(item.id)
  }
})

test('the curve goes through the anchors and is never above the straight line', () => {
  expect(levelToPercent(1)).toBe(0)
  expect(levelToPercent(2)).toBe(25)
  expect(levelToPercent(3)).toBe(45)
  expect(levelToPercent(4)).toBe(70)
  expect(levelToPercent(5)).toBe(100)
  for (let level = 1; level <= 5; level += 0.1) {
    expect(levelToPercent(level)).toBeLessThanOrEqual(((level - 1) / 4) * 100 + 1e-9)
    expect(Math.abs(percentToLevel(levelToPercent(level)) - level)).toBeLessThan(1e-9)
  }
})

test('E3: each reference person lands in its band on all 41 dimensions, the score and the real level', () => {
  PERSONAS.forEach((spec, index) => {
    const { usage, profile } = run(index)
    const seniority = SENIORITY.find(item => item.id === spec.id)
    if (seniority === undefined) throw new Error(spec.id)
    // Code dimensions: the rubric's cut over the period lands exactly on the persona's level.
    const values = codeValues(prune(usage, PERSONA_NOW, 30))
    for (const metric of CODE_METRICS) expect(`${metric.id}=${codeLevel(metric, values)}`).toBe(`${metric.id}=${spec.code}`)
    // Every dimension of the profile, code and text, reads inside the persona's band.
    expect(profile.metrics.length).toBe(41)
    for (const metric of profile.metrics) expect(`${metric.id}:${seniorityOf(levelToPercent(metric.level ?? 1)).id}`).toBe(`${metric.id}:${spec.id}`)
    for (const category of CATEGORIES) expect(`${category}:${seniorityOf(profile.categories[category] ?? 0).id}`).toBe(`${category}:${spec.id}`)
    expect(seniorityOf(profile.score).id).toBe(spec.id)
    expect(Math.abs(profile.score - seniority.anchor)).toBeLessThanOrEqual(5)
    expect(profile.tier).toBe(seniority.name)
    expect(seniorityOf(profile.potential?.score ?? 0).id).toBe(spec.id)
  })
})

test('E3: the talent DNA of each reference person reads its seniority', () => {
  for (const spec of PERSONAS) {
    const profile = talentProfile(personaTalent(spec))
    expect(profile.ready).toBe(true)
    expect(profile.seniority.id).toBe(spec.id)
  }
  expect(talentSeniority({ ready: false, named: true, cocreation: 80 }).id).toBe('sin_evidencia')
  expect(talentSeniority({ ready: true, named: false, cocreation: 80 }).id).toBe('senior')
})

test('E3: every dimension separates the Junior from the Senior reference person', () => {
  const junior = run(0).profile
  const senior = run(2).profile
  for (const metric of ALL_METRICS) {
    const low = junior.metrics.find(item => item.id === metric.id)?.level ?? 0
    const high = senior.metrics.find(item => item.id === metric.id)?.level ?? 0
    expect(`${metric.id}:${high > low}`).toBe(`${metric.id}:true`)
  }
  // In the real data some do not: they are reported, never hidden.
  expect(NOT_SEPARATING.length).toBeGreaterThan(0)
  for (const id of NOT_SEPARATING) expect(ALL_METRICS.some(metric => metric.id === id)).toBe(true)
})

test('E2: every dimension has its cuts, its source and a reason', () => {
  expect(DIMENSIONS.length).toBe(41)
  for (const item of DIMENSIONS) {
    expect(item.why.length).toBeGreaterThan(10)
    expect(['conteo', 'regex', 'modelo']).toContain(item.source)
    if (item.source === 'modelo') expect(item.expected?.length).toBe(4)
    const cuts = [item.cuts.junior, item.cuts.semi, item.cuts.senior, item.cuts.referente]
    if (typeof cuts[0] === 'number') for (let i = 1; i < 4; i++) expect((cuts[i] as number) > (cuts[i - 1] as number)).toBe(true)
  }
})

test('E4: BASELINE has the Junior and Senior rings for 41 dimensions and 4 categories', () => {
  expect(Object.keys(BASELINE.dimensions).length).toBe(41)
  for (const ring of Object.values(BASELINE.dimensions)) {
    expect(ring.junior).toEqual({ level: 2, percent: 25 })
    expect(ring.senior).toEqual({ level: 4, percent: 70 })
  }
  for (const category of CATEGORIES) expect(BASELINE.categories[category].senior.percent).toBe(70)
  expect(JSON.stringify(BASELINE).length).toBeLessThan(20_000)
})

test('the area fixtures use the checklist areas and the E1 anchors', () => {
  expect(Object.values(AREAS).flat().length).toBe(41)
  expect(AREA_PERSONAS.map(item => item.id)).toEqual(PERSONAS.map(item => item.id))
  for (const persona of AREA_PERSONAS) {
    for (const item of persona.cases) {
      expect(AREAS[item.area]).toContain(item.subarea)
      expect(item.anchor >= 0 && item.anchor <= 4).toBe(true)
    }
    expect(Math.max(...Object.values(persona.expected))).toBe(AREA_TOP_ANCHOR[persona.id])
  }
})
