import { expect, test } from 'claude-code/testing'
import './register'
import { AREA_BASELINE, SUBAREAS, expertiseOf, isDoctoral, levelOf } from './areas'
import type { Hist } from './areas'
import { EXPERTISE_VALUES } from './areas-rubric'
import { AREA_PROFILE, LEVEL_HISTS, subSeniority } from './baseline-areas-fixtures'
import { BASELINE, SEGMENTS } from './baseline'
import { DOCTORAL_CUT, SUB_CUTS } from './baseline-table'
import { ALL_METRICS } from './rubric'
import { buildProfile } from './score'
import { portalFiles, spider } from './visuals'
import { LEVELS, levelLabel, levelName, levelNumber } from './rubric'
import { syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'

test('every Spiderweb of the portal carries the Junior and Senior rings at the radius of the baseline', () => {
  const profile = buildProfile('', {}, {}, {}, [], '', Date.now(), {})
  for (const category of ['herramienta', 'estructura', 'sistema', 'valor'] as const) {
    const svg = spider(profile, category)
    expect(svg).toMatch(/class="ring-junior"/)
    expect(svg).toMatch(/class="ring-senior"/)
    expect(svg).toMatch(/stroke-dasharray="1.5 3"/)
    expect(svg).toMatch(/Junior · Senior/)
  }
  // Radius level / 5: the first axis of «herramienta» (r = 150, centre y = 330, axis 0 points up) sits at 330 - 150 * level / 5.
  const first = ALL_METRICS.filter(metric => metric.category === 'herramienta')[0]
  const ring = BASELINE.dimensions[first?.id ?? '']
  const svg = spider(profile, 'herramienta')

  for (const [name, level] of [['junior', ring?.junior.level ?? 0], ['senior', ring?.senior.level ?? 0]] as const) {
    const polygon = svg.match(new RegExp(`class="ring-${name}" points="([^"]+)"`))?.[1] ?? ''
    expect(Math.abs(Number(polygon.split(" ")[0]?.split(",")[1]) - (330 - (150 * level) / 5)) < 0.06).toBe(true)
  }
})

test('the page lends the rings, the segments and the level names to the team and member charts', () => {
  const team = syntheticTeam(17, true)
  const files = portalFiles(syntheticProfile(team), team, syntheticTalent())
  const page = files[0]?.content ?? ''
  const data = JSON.parse(page.match(/<script type="application\/json" id="base">([\s\S]*?)<\/script>/)?.[1] ?? 'null')
  expect(data.segments).toEqual({ top: SEGMENTS.top, low: SEGMENTS.low })
  for (const id of Object.keys(BASELINE.dimensions)) expect(data.dims[id]).toEqual([BASELINE.dimensions[id]?.junior.level, BASELINE.dimensions[id]?.senior.level])
  for (const category of ['herramienta', 'estructura', 'sistema', 'valor'] as const) expect(data.cats[category]).toEqual([BASELINE.categories[category].junior.percent, BASELINE.categories[category].senior.percent])
  expect(page).toMatch(/RING_ATTR/)
  expect(page).not.toMatch(/P80|P20/)
  // 0.6.1: no stored level name travels (the base holds three generations); the page draws it from the number.
  for (const file of files.slice(1)) expect(file.content.includes('"nivel":')).toBe(false)
  expect(JSON.parse(page.match(/<script type="application\/json" id="levels">([\s\S]*?)<\/script>/)?.[1] ?? 'null')).toEqual([...LEVELS])
  expect(page).not.toMatch(/tierName|OLD_TIERS/)
})

test('the ten display levels: level = min(10, floor(score / 10) + 1), named from the number', () => {
  expect(LEVELS.length).toBe(10)
  expect([0, 9, 10, 19, 59, 60, 69, 89, 90, 100, 120, -3].map(levelNumber)).toEqual([1, 1, 2, 2, 6, 7, 7, 9, 10, 10, 10, 1])
  expect(levelName(5)).toBe('John Connor viene por ti')
  expect(levelName(95)).toBe('Elon Musk viene por ti')
  expect(levelLabel(64)).toBe('Nivel 7 · AI Master nivel 1')
  expect(levelLabel(null)).toBe('–')
  expect(['En prueba', 'Aprendiz', 'Aventurero', 'Talento en acción', 'Avanzado', 'AI Architect', 'Transformador'].map(name => LEVELS.indexOf(name as (typeof LEVELS)[number]) + 1)).toEqual([2, 3, 4, 5, 6, 8, 9])
})

test('the hero names both scores with the display level, whatever name the profile carries', () => {
  const team = syntheticTeam(17, true)
  const profile = { ...syntheticProfile(team), tier: 'Competente' }
  const page = portalFiles(profile, team, null)[0]?.content ?? ''
  expect(page.includes(`<span class="tier">${levelLabel(profile.score)}</span>`)).toBe(true)
  expect(page.includes(`<span class="tier">${levelLabel(profile.potential?.score ?? 0)}</span>`)).toBe(true)
  expect(page.includes('>Competente<')).toBe(false)
})

test('the business areas run with the b3 cuts of hilo E, applied by register.tsx', () => {
  expect(AREA_BASELINE.id).toBe('b3')
  expect(AREA_BASELINE.strong).toBe(AREA_PROFILE.strong)
  expect(AREA_BASELINE.strong).toBe(20)
  expect(AREA_BASELINE.doctoral).toBe(DOCTORAL_CUT)
  for (const sub of SUBAREAS) {
    const cuts = SUB_CUTS[sub.id]
    const bands = AREA_BASELINE.subareas[sub.id]?.bands
    expect(cuts).toEqual([5, 35, 57.5, 80])
    expect(bands?.map(([lo]) => lo).slice(1)).toEqual([...(cuts ?? [])])
  }
})

test('a subarea reaches the level of its typical history with the real expertiseOf, read by the E cuts', () => {
  for (const sub of SUBAREAS) {
    for (const [level, hist] of LEVEL_HISTS) {
      const score = expertiseOf(hist)
      expect(subSeniority(sub.id, score)).toBe(level)
      expect(levelOf(score, sub.id)).toBe(level)
    }
  }
  // Each reading value alone lands in its band: 10 and 25 Junior, 45 Semi-senior, 70 Senior, 90 and 100 Referente.
  const one = (e: number): Hist => [0, 1, 2, 3, 4, 5].map(i => (i === e - 1 ? 30 : 0)) as Hist
  expect([1, 2, 3, 4, 5, 6].map(e => levelOf(expertiseOf(one(e))))).toEqual([1, 1, 2, 3, 4, 4])
  expect([1, 2, 3, 4, 5, 6].map(e => expertiseOf(one(e)))).toEqual([...EXPERTISE_VALUES.slice(1)])
  expect(isDoctoral(expertiseOf(one(6)))).toBe(true)
  expect(isDoctoral(expertiseOf(one(5)))).toBe(false)
})
