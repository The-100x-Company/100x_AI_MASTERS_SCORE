import { expect, test } from 'claude-code/testing'
import './register'
import { AREA_BASELINE, SUBAREAS, levelOf, scoreOf } from './areas'
import type { Tally } from './areas'
import { AREA_PROFILE, subSeniority } from './baseline-areas-fixtures'
import { BASELINE, SEGMENTS } from './baseline'
import { SUB_CUTS } from './baseline-table'
import { ALL_METRICS } from './rubric'
import { buildProfile } from './score'
import { portalFiles, spider, tierName } from './visuals'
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

test('the page lends the rings, the segments and the new tier names to the team and member charts', () => {
  const team = syntheticTeam(17, true)
  const files = portalFiles(syntheticProfile(team), team, syntheticTalent())
  const page = files[0]?.content ?? ''
  const data = JSON.parse(page.match(/<script type="application\/json" id="base">([\s\S]*?)<\/script>/)?.[1] ?? 'null')
  expect(data.segments).toEqual({ top: SEGMENTS.top, low: SEGMENTS.low })
  for (const id of Object.keys(BASELINE.dimensions)) expect(data.dims[id]).toEqual([BASELINE.dimensions[id]?.junior.level, BASELINE.dimensions[id]?.senior.level])
  for (const category of ['herramienta', 'estructura', 'sistema', 'valor'] as const) expect(data.cats[category]).toEqual([BASELINE.categories[category].junior.percent, BASELINE.categories[category].senior.percent])
  expect(page).toMatch(/RING_ATTR/)
  expect(page).not.toMatch(/P80|P20/)
  const all = files.map(file => file.content).join(' ')
  for (const old of ['Inicial', 'Básico', 'Competente', 'Avanzado', 'Experto']) expect(all.includes(`"nivel":"${old}"`)).toBe(false)
  expect(all).toMatch(/"nivel":"(Sin evidencia|Junior|Semi-senior|Senior|Referente)"/)
})

test('old tier names map by position to the new ones', () => {
  expect(['Inicial', 'Básico', 'Competente', 'Avanzado', 'Experto'].map(tierName)).toEqual(['Sin evidencia', 'Junior', 'Semi-senior', 'Senior', 'Referente'])
  expect(tierName('Senior')).toBe('Senior')
  expect(tierName(undefined)).toBe('')
})

test('the business areas run with the cuts of hilo E, applied by register.tsx', () => {
  expect(AREA_BASELINE.id).toBe('b2')
  expect(AREA_BASELINE.strong).toBe(AREA_PROFILE.strong)
  expect(AREA_BASELINE.strong).toBe(41)
  for (const sub of SUBAREAS) {
    const cuts = SUB_CUTS[sub.id]
    const bands = AREA_BASELINE.subareas[sub.id]?.bands
    expect(cuts).toBeDefined()
    expect(bands?.map(([lo]) => lo).slice(1)).toEqual([...(cuts ?? [])])
  }
})

test('a subarea reaches the level of its anchor with the real scoreOf, read by the E cuts', () => {
  for (const sub of SUBAREAS) {
    for (const anchor of [1, 2, 3, 4] as const) {
      const tally = [0, 0, 0, 0] as Tally as unknown as number[]
      tally[anchor - 1] = AREA_BASELINE.repeat[anchor - 1] ?? 3
      const score = scoreOf(tally as unknown as Tally, sub.id)
      expect(subSeniority(sub.id, score)).toBe(anchor)
      expect(levelOf(score, sub.id)).toBe(anchor)
    }
  }
})
