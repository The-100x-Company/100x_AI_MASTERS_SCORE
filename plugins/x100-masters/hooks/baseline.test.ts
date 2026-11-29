import { expect, test } from 'claude-code/testing'
import {
  BASELINE,
  DIMENSIONS,
  JUNIOR_VOLUME_BOUND,
  MINIMUMS,
  NOT_SEPARATING,
  SENIORITY,
  archetypeSeniority,
  categorySeniorityOf,
  levelToPercent,
  pairSeniority,
  percentToLevel,
  realSeniorityOf,
  segmentOf,
  seniorityOf,
  talentSeniority,
  textSeniority,
} from './baseline'
import { ARCHETYPE_CUTS, AREA_CUTS, CONSENSUS, DIM_CUTS, SUB_CUTS } from './baseline-table'
import { PERSONAS, PERSONA_NOW, personaRates, personaTalent, personaText, personaUsage } from './baseline-personas'
import { AREAS, AREA_CASES, AREA_PERSONAS, AREA_TOP_ANCHOR, EDGE_CASES, PERSON_CASES, SHAPE_CASES, SUB_CASES, areaExpertise, areaSeniority, shapeOf, subSeniority } from './baseline-areas-fixtures'
import { AREAS as AREA_LIST, SUBAREAS, areaScores, emptyAreas, expertiseOf, isDoctoral, occupationOf, perfilOf } from './areas'
import { dayKey } from './score'
import { ALL_METRICS, CATEGORIES, CODE_METRICS, TEXT_METRICS, TIERS, codeLevel, levelName } from './rubric'
import { buildProfile, codeValues, prune } from './score'
import { addTalent, emptyTalent, talentProfile } from './talent-score'

const run = (index: number) => {
  const spec = PERSONAS[index]
  if (spec === undefined) throw new Error('no persona')
  const usage = personaUsage(spec)
  const profile = buildProfile('persona@ejemplo.com', usage, personaText(spec), {}, [], '', PERSONA_NOW)
  return { spec, usage, profile, e1: spec.level - 1 }
}
const name = (level: number) => SENIORITY[level]?.id

test('E1: one scale, five levels, anchored 0 · 25 · 45 · 70 · 90', () => {
  expect(SENIORITY.map(item => item.name)).toEqual([...TIERS])
  expect(SENIORITY.map(item => item.anchor)).toEqual([0, 25, 45, 70, 90])
  for (const item of SENIORITY) {
    expect(item.examples.length).toBe(2)
    expect(seniorityOf(item.anchor).id).toBe(item.id)
    expect(realSeniorityOf(item.anchor).id).toBe(item.id)
  }
})

test('the curve goes through the anchors and is never above the straight line', () => {
  expect([1, 2, 3, 4, 5].map(levelToPercent)).toEqual([0, 25, 45, 70, 100])
  for (let level = 1; level <= 5; level += 0.1) {
    expect(levelToPercent(level)).toBeLessThanOrEqual(((level - 1) / 4) * 100 + 1e-9)
    expect(Math.abs(percentToLevel(levelToPercent(level)) - level)).toBeLessThan(1e-9)
  }
})

test('E3: 41 dimensions, 4 categories, Nivel momentáneo and Nivel real of each reference person', () => {
  PERSONAS.forEach((spec, index) => {
    const { usage, profile, e1 } = run(index)
    const junior = spec.id === 'junior'
    // Code dimensions: the rubric's cut over 30 days (jornada also checks its sessions cut).
    const values = codeValues(prune(usage, PERSONA_NOW, 30))
    for (const metric of CODE_METRICS) {
      if (junior && (JUNIOR_VOLUME_BOUND.period as readonly string[]).includes(metric.id)) continue
      expect(`${spec.id}:${metric.id}=${codeLevel(metric, values)}`).toBe(`${spec.id}:${metric.id}=${spec.level}`)
    }
    // Every dimension of the profile (Nivel momentáneo), code and text, reads inside the person's band.
    expect(profile.metrics.length).toBe(41)
    for (const metric of profile.metrics) {
      if (junior && (JUNIOR_VOLUME_BOUND.momento as readonly string[]).includes(metric.id)) continue
      expect(`${spec.id}:${metric.id}:${seniorityOf(levelToPercent(metric.level ?? 1)).id}`).toBe(`${spec.id}:${metric.id}:${spec.id}`)
    }
    // Text dimensions on their own unit: the observable rates per level.
    const rates = personaRates(spec)
    for (const metric of TEXT_METRICS) expect(`${metric.id}:${textSeniority(metric.id, rates[metric.id] ?? []).id}`).toBe(`${metric.id}:${spec.id}`)
    for (const category of CATEGORIES) expect(`${category}:${categorySeniorityOf(category, profile.categories[category] ?? 0).id}`).toBe(`${category}:${spec.id}`)
    expect(seniorityOf(profile.score).level).toBe(e1)
    expect(Math.abs(profile.score - (SENIORITY[e1]?.anchor ?? 0))).toBeLessThanOrEqual(5)
    // 0.6.1: the tier names the score with the display scale (LEVELS); the seniority above still sets the band.
    expect(profile.tier).toBe(levelName(profile.score))
    expect(realSeniorityOf(profile.potential?.score ?? 0).level).toBe(e1)
    expect(profile.potential?.tier).toBe(levelName(profile.potential?.score ?? 0))
  })
})

test('E3: the Junior volume limits are reported, never hidden', () => {
  const { usage, profile } = run(0)
  const values = codeValues(prune(usage, PERSONA_NOW, 30))
  const offPeriod = CODE_METRICS.filter(metric => codeLevel(metric, values) !== 2).map(metric => metric.id)
  const offNow = profile.metrics.filter(metric => seniorityOf(levelToPercent(metric.level ?? 1)).id !== 'junior').map(metric => metric.id)
  for (const id of offPeriod) expect(JUNIOR_VOLUME_BOUND.period as readonly string[]).toContain(id)
  for (const id of offNow) expect(JUNIOR_VOLUME_BOUND.momento as readonly string[]).toContain(id)
})

test('E3: 11 archetypes, the pair, the co-created share and the evidence minimum of each reference person', () => {
  for (const spec of PERSONAS) {
    const profile = talentProfile(personaTalent(spec))
    const e1 = spec.level - 1
    expect(profile.ready).toBe(true)
    expect(profile.days).toBeGreaterThanOrEqual(MINIMUMS.adnDays)
    for (const id of Object.keys(ARCHETYPE_CUTS)) expect(`${id}:${archetypeSeniority(id, profile.points[id as keyof typeof profile.points] ?? 0).id}`).toBe(`${id}:${spec.id}`)
    const second = profile.points[profile.top[1].id] ?? 0
    expect(`par:${pairSeniority(second).id}`).toBe(`par:${spec.id}`)
    expect(`adn:${profile.seniority.id}`).toBe(`adn:${name(e1)}`)
  }
  // Under the minimum, the DNA is «Sin evidencia».
  const thin = talentProfile(addTalent(emptyTalent(), [{ t: 'c', a: ['data'] }], [PERSONA_NOW], PERSONA_NOW))
  expect(thin.ready).toBe(false)
  expect(thin.seniority.id).toBe('sin_evidencia')
  expect(talentSeniority({ ready: true, named: true, cocreation: 90, second: 1 }).id).toBe('senior')
})

test('E3: segments anchored to the Nivel real', () => {
  const expected = ['low', 'mid', 'top', 'top']
  PERSONAS.forEach((_, index) => expect(segmentOf(run(index).profile.potential?.score ?? 0)).toBe(expected[index]))
})

test('E3: 41 subareas, 8 areas and the specialist / generalist shape', () => {
  expect(Object.values(AREAS).flat().length).toBe(41)
  expect(new Set(SUB_CASES.map(item => item[0])).size).toBe(41)
  expect(SUB_CASES.length).toBe(41 * 4)
  for (const [sub, level, hist, score] of SUB_CASES) {
    expect(`${sub}:${expertiseOf(hist)}`).toBe(`${sub}:${score}`)
    expect(`${sub}:${subSeniority(sub, score)}`).toBe(`${sub}:${level}`)
  }
  expect(AREA_CASES.length).toBe(8 * 4)
  for (const [area, level, top, second, score] of AREA_CASES) {
    expect(`${area}:${areaExpertise(top, second)}`).toBe(`${area}:${score}`)
    expect(`${area}:${areaSeniority(area, score)}`).toBe(`${area}:${level}`)
  }
  for (const [areas, shape] of SHAPE_CASES) expect(shapeOf(areas)).toBe(shape)
  expect(AREA_PERSONAS.map(item => item.id)).toEqual(PERSONAS.map(item => item.id))
  for (const persona of AREA_PERSONAS) {
    for (const item of persona.cases) {
      expect(AREAS[item.area]).toContain(item.subarea)
      expect(item.anchor >= 0 && item.anchor <= 4).toBe(true)
    }
    expect(Math.max(...Object.values(persona.expected))).toBe(AREA_TOP_ANCHOR[persona.id])
  }
})

test('coverage: every element of the advisor table has cuts and a case', () => {
  const covered = new Set<string>([
    ...ALL_METRICS.map(metric => `dim:${metric.id}`),
    'dim:jornada_sesiones',
    ...CATEGORIES.map(category => `cat:${category}`),
    'score:momento',
    'score:real',
    ...Object.keys(ARCHETYPE_CUTS).map(id => `adn:${id}`),
    'adn:par',
    'adn:cocreacion',
    ...Object.keys(SUB_CUTS).map(id => `area:${id}`),
    ...Object.keys(AREA_CUTS).map(id => `area:${id}`),
  ])
  expect(Object.keys(CONSENSUS).length).toBe(110)
  for (const id of Object.keys(CONSENSUS)) expect(`${id}:${covered.has(id)}`).toBe(`${id}:true`)
  for (const id of covered) expect(`${id}:${id in CONSENSUS}`).toBe(`${id}:true`)
  expect(Object.keys(DIM_CUTS).length).toBe(42)
})

test('E3: every dimension separates the Junior from the Senior reference person; the real data is reported', () => {
  const junior = run(0).profile
  const senior = run(2).profile
  for (const metric of ALL_METRICS) {
    const low = junior.metrics.find(item => item.id === metric.id)?.level ?? 0
    const high = senior.metrics.find(item => item.id === metric.id)?.level ?? 0
    expect(`${metric.id}:${high > low}`).toBe(`${metric.id}:true`)
  }
  expect(NOT_SEPARATING.length).toBeGreaterThan(0)
  for (const id of NOT_SEPARATING) expect(ALL_METRICS.some(metric => metric.id === id)).toBe(true)
})

test('E2: every dimension has its cuts, its source and a reason; code cuts go up', () => {
  expect(DIMENSIONS.length).toBe(41)
  for (const item of DIMENSIONS) {
    expect(item.why.length).toBeGreaterThan(10)
    expect(['conteo', 'regex', 'modelo']).toContain(item.source)
    expect(['Sí', 'Parcial', 'No']).toContain(item.consensus)
    if (item.source !== 'modelo') expect(item.cuts.junior < item.cuts.semi && item.cuts.semi < item.cuts.senior && item.cuts.senior < item.cuts.referente).toBe(true)
  }
})

test('E4: BASELINE has the Junior and Senior rings and every cut of the table', () => {
  expect(Object.keys(BASELINE.dimensions).length).toBe(41)
  for (const ring of Object.values(BASELINE.dimensions)) {
    expect(ring.junior).toEqual({ level: 2, percent: 25 })
    expect(ring.senior).toEqual({ level: 4, percent: 70 })
  }
  for (const category of CATEGORIES) expect(BASELINE.categories[category].senior.percent).toBe(70)
  expect(Object.keys(BASELINE.talent.archetypes).length).toBe(11)
  expect(Object.keys(BASELINE.areas.subs).length).toBe(41)
  expect(Object.keys(BASELINE.areas.areas).length).toBe(8)
  expect(JSON.stringify(BASELINE).length).toBeLessThan(40_000)
})

// docs/0B_REVISION_CRITERIOS_X100_MASTERS.md §4 with the real expertiseOf, occupationOf and perfilOf of areas.ts.
const NOW = Date.UTC(2026, 10, 28, 18)
const personStore = (item: (typeof PERSON_CASES)[number]) => ({ ...emptyAreas(), deep: true, x: item.x, occ: Object.keys(item.occ).length === 0 ? {} : { [dayKey(NOW)]: { ...item.occ } } })

test('0.6.2: the six people of §4 read their Ocupación, Expertise and profile with the real formula', () => {
  const area = (sub: string) => SUBAREAS.find(item => item.id === sub)?.area
  for (const item of PERSON_CASES) {
    const store = personStore(item)
    const occ = occupationOf(store, NOW)
    const scores = areaScores(store, NOW)
    for (const [sub, [o, e]] of Object.entries(item.want.subs)) {
      expect(`${item.id}·${sub}·o:${o === null ? (occ.ready ? 'listo' : '–') : occ.subs[sub]}`).toBe(`${item.id}·${sub}·o:${o === null ? '–' : o}`)
      expect(`${item.id}·${sub}·e:${expertiseOf(store.x[sub])}`).toBe(`${item.id}·${sub}·e:${e}`)
      // The area: Expertise = its best subarea; Ocupación = the sum of its subareas.
      const id = area(sub)
      if (id !== undefined) expect(scores.areas[id][1] >= e).toBe(true)
    }
    expect(`${item.id}:${perfilOf(scores).perfil}`).toBe(`${item.id}:${item.want.perfil}`)
    for (const sub of SUBAREAS) expect(isDoctoral(scores.subs[sub.id]?.[1] ?? 0)).toBe(item.want.doctoral === sub.id)
  }
  // The two bars are independent: a full-time basic analyst fills Ocupación and stays Junior in Expertise.
  const analyst = areaScores(personStore(PERSON_CASES[0] as (typeof PERSON_CASES)[number]), NOW)
  expect(analyst.areas.rd).toEqual([80, 28])
  expect(analyst.areas.ingenieria).toEqual([10, 25])
  for (const a of AREA_LIST) expect(analyst.areas[a.id][0] <= 100).toBe(true)
})

test('0.6.2: the edge cases of §4 stay low with the real expertiseOf', () => {
  for (const [label, hist, max, exact] of EDGE_CASES) {
    expect(`${label}:${expertiseOf(hist) <= max}`).toBe(`${label}:true`)
    expect(`${label}:${expertiseOf(hist)}`).toBe(`${label}:${exact}`)
  }
})
