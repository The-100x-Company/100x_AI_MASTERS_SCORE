import { expect, test } from 'claude-code/testing'
import { PORTAL_FILTERS, STRONG_FILTER, categoryRings, dimensionRings, portalFiles, registerPortalFilter, utf8Bytes } from './visuals'
import { ALL_METRICS, CATEGORIES, CATEGORY_ABOUT } from './rubric'
import { GUIDE } from './guide'
import { ARCHETYPES } from './talent'
import { syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'

// The host refuses writes over 4 194 304 bytes; the portal keeps every file well under it.
const LIMIT = 3.5 * 1024 * 1024
const people = (files: { content: string }[]) => files.reduce((t, file) => t + (file.content.match(/"nombre":/g) ?? []).length, 0)

test('with 300 people no portal file passes 3.5 MB, for admins and for members', () => {
  for (const admin of [true, false]) {
    const team = syntheticTeam(300, admin)
    const files = portalFiles(syntheticProfile(team), team, syntheticTalent())
    for (const file of files) expect(utf8Bytes(file.content)).toBeLessThan(LIMIT)
    expect(people(files.slice(1))).toBe(300)
  }
})

test('a very large team splits into several data files, all under the limit and all loaded by the page', () => {
  const team = syntheticTeam(3000, true)
  const files = portalFiles(syntheticProfile(team), team, null, 'tu-claude-score', 7)
  expect(files.length).toBeGreaterThan(2)
  for (const file of files) expect(utf8Bytes(file.content)).toBeLessThan(LIMIT)
  const page = files[0]?.content ?? ''
  for (const file of files.slice(1)) expect(page.includes(`src="${file.name}?v=7"`)).toBe(true)
  expect(people(files.slice(1))).toBe(3000)
})

test('a personal install has no tabs and no ranking', () => {
  const files = portalFiles(syntheticProfile(null), null, syntheticTalent())
  expect(files.length).toBe(1)
  const page = files[0]?.content ?? ''
  expect(page.includes('class="tabs"')).toBe(false)
  expect(page.includes('id="pane-rank"')).toBe(false)
  expect(page.includes('Tu ADN de talento')).toBe(true)
})

test('the charts carry their new titles and the talent box its superpower and kryptonite', () => {
  const team = syntheticTeam(17, true)
  const page = portalFiles(syntheticProfile(team), team, syntheticTalent())[0]?.content ?? ''
  for (const title of ['CUÁNTO Y CÓMO USAS CLAUDE', 'CÓMO ESTRUCTURAS Y ELABORAS', 'SISTEMATIZACIÓN, AUTOMATIZACIÓN Y RECURSIVIDAD', '¿SABES ENCONTRAR VALOR DE NEGOCIO?']) expect(page.includes(title)).toBe(true)
  expect(page.includes('SPIDERWEB CHART ·')).toBe(false)
  expect(page.includes('Tu superpoder')).toBe(true)
  expect(page.includes('Tu kriptonita')).toBe(true)
  expect(page.includes('Radiografía de talento <i')).toBe(false)
})

test('a registered filter reaches the page and each person with its hierarchy', () => {
  registerPortalFilter({
    id: 'prueba',
    label: 'Área de prueba',
    all: 'Todas las áreas',
    measure: true,
    options: () => [{ id: 'a', label: 'Área A', children: [{ id: 'a1', label: 'Subárea A1' }] }],
    values: (person): Record<string, number> => (person.yo ? { a1: 80 } : {}),
  })
  try {
    const team = syntheticTeam(17, true)
    const files = portalFiles(syntheticProfile(team), team, null)
    expect(files[0]?.content.includes('"label":"Subárea A1"')).toBe(true)
    expect(files[1]?.content.includes('"prueba":{"a1":80}')).toBe(true)
  } finally {
    PORTAL_FILTERS.splice(PORTAL_FILTERS.findIndex(filter => filter.id === 'prueba'), 1)
  }
})

test('bytes are counted in UTF-8', () => {
  expect(utf8Bytes('a')).toBe(1)
  expect(utf8Bytes('ñ')).toBe(2)
  expect(utf8Bytes('—')).toBe(3)
  expect(utf8Bytes('👑')).toBe(4)
})

// 0.6.1: everyone opens everyone's full sheet; only summary and advice stay with owners and admins.
test('a member opens any sheet: webs, talent DNA, partners and areas of that person, without summary or advice', () => {
  const team = syntheticTeam(18, false)
  const files = portalFiles(syntheticProfile(team), team, syntheticTalent())
  const page = files[0]?.content ?? ''
  expect(page).toMatch(/const hasMember = k => !!team && k >= 0 && k < people\.length/)
  expect(page).not.toMatch(/team\.admin && k >= 0/)
  for (const piece of ['talentHtml(p) + memberBuddies(k) + memberAreas(p)', 'buddiesOf({ k, name: p.nombre, own: false', 'X100_AREAS.person(p.areas']) expect(page.includes(piece)).toBe(true)
  // The archetypes' fixed texts travel once in the page; per person only { listo, par, top, puntajes }.
  const arch = JSON.parse(page.match(/<script type="application\/json" id="arch">([\s\S]*?)<\/script>/)?.[1] ?? '{}')
  expect(Object.values(arch).every(item => Array.isArray(item) && item.length === 10 && Array.isArray((item as unknown[])[8]))).toBe(true)
  const data = files.slice(1).map(file => file.content).join('')
  expect(data.includes('"talento":{"listo":true')).toBe(true)
  expect(data.includes('"areas":{')).toBe(true)
  expect(data.includes('Recomendación sintética')).toBe(false)
  expect(data.includes('Resumen sintético')).toBe(false)
  expect(data.includes('evidence')).toBe(false)
  // The inline detail row is gone: a row opens the sheet.
  expect(page.includes("tr.insertAdjacentHTML('afterend', detail(")).toBe(false)
})

test('the ranking starts at 10 rows with Mostrar más / todo / menos and no #team-web link', () => {
  const team = syntheticTeam(18, true)
  const page = portalFiles(syntheticProfile(team), team, null)[0]?.content ?? ''
  expect(page).toMatch(/const STEP = 10/)
  expect(page).not.toMatch(/limit = 50|limit \+ 50/)
  for (const label of ['Mostrar más', 'Mostrar todo', 'Mostrar menos']) expect(page.includes(label)).toBe(true)
  expect(page.includes('href="#team-web"')).toBe(false)
  expect(page.includes('class="dcue"')).toBe(false)
})

// 0.6.1: owners and admins slice the team by every family: scope, measure and color.
test('every family is a scope, a measure and a color: categories, dimensions, archetypes, areas and subareas', () => {
  const team = syntheticTeam(18, true)
  const files = portalFiles(syntheticProfile(team), team, null)
  const page = files[0]?.content ?? ''
  const filters = JSON.parse(page.match(/<script type="application\/json" id="filters">([\s\S]*?)<\/script>/)?.[1] ?? '[]') as { id: string; measure: boolean; options: { id: string; children?: unknown[] }[] }[]
  const byId = Object.fromEntries(filters.map(filter => [filter.id, filter]))
  // Scopes: archetype (11), area › subárea (8 › 41) and «Fuerte en» categoría › dimensión (4 › 41).
  expect(byId.arquetipo?.options.length).toBe(11)
  expect(byId.area?.options.length).toBe(8)
  expect(byId.area?.options.reduce((n, o) => n + (o.children?.length ?? 0), 0)).toBe(41)
  expect(byId.fuerte?.options.length).toBe(4)
  expect(byId.fuerte?.options.reduce((n, o) => n + (o.children?.length ?? 0), 0)).toBe(ALL_METRICS.length)
  expect(byId.fuerte?.measure).toBe(false)
  // Measures: total + 4 categories + every dimension + 11 archetypes + 8 areas + 41 subareas (the page builds them from these lists).
  const names = JSON.parse(page.match(/<script type="application\/json" id="names">([\s\S]*?)<\/script>/)?.[1] ?? '{}')
  expect(Object.keys(names).sort()).toEqual(ALL_METRICS.map(metric => metric.id).sort())
  const measurable = filters.filter(filter => filter.measure).reduce((n, filter) => n + filter.options.length + filter.options.reduce((m, o) => m + (o.children?.length ?? 0), 0), 0)
  expect(1 + 4 + Object.keys(names).length + measurable).toBe(1 + 4 + ALL_METRICS.length + 11 + 8 + 41)
  // The archetype measure reads every intensity, not only the top two.
  const data = files.slice(1).map(file => file.content).join('')
  expect(data).toMatch(/"mx":\{"arquetipo":\{("[a-z]+":\d+,){10}"[a-z]+":\d+\}\}/)
  // Colors and axes: every grouping on the team's web and on the bell, four kinds of axes, clickable axes.
  for (const pf of ['person', 'arch', 'area', 'seg', 'cat', 'dim', 'sub']) expect(page.includes(`data-pf="${pf}"`) || page.includes(`value="${pf}"`)).toBe(true)
  for (const ax of ['cat', 'dim', 'arch', 'area']) expect(page.includes(`data-ax="${ax}"`)).toBe(true)
  expect(page).toMatch(/class="tw-ax" data-axk=/)
  // The team's business areas follow the scope.
  expect(page.includes('window.X100_AREAS.team(people.filter(inScope))')).toBe(true)
})

test('«Fuerte en» keeps only the real level at or above the Senior ring', () => {
  const team = syntheticTeam(18, true)
  const person = team.personas[0]!
  const values = STRONG_FILTER.values(person)
  for (const category of CATEGORIES) {
    const v = person.potencial?.categorias?.[category] ?? person.categorias[category] ?? 0
    expect(category in values).toBe(v >= (categoryRings(category)?.[1] ?? 101))
  }
  for (const metric of ALL_METRICS) {
    const pair = person.metricas?.[metric.id]
    const level = pair?.[1] ?? pair?.[0] ?? 0
    expect(`${metric.category}/${metric.id}` in values).toBe(level >= (dimensionRings(metric.id)?.[1] ?? 6))
  }
})

// 0.6.1: every hover of the portal is a short list. One line = one bullet, never longer than ~110 characters.
const TIP_MAX = 110
const unescape = (text: string) => text.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const bubbleLines = (html: string) => Array.from(html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)).map(m => unescape((m[1] ?? '').replace(/<[^>]+>/g, '')))

test('every hover is a list of short bullets: no line over 110 characters, every ⓘ bubble a real list', () => {
  const lines: string[] = []
  const bubbles: string[] = []
  for (const admin of [true, false]) {
    const team = syntheticTeam(40, admin)
    for (const files of [portalFiles(syntheticProfile(team), team, syntheticTalent()), portalFiles(syntheticProfile(null), null, syntheticTalent())]) {
      const all = files.map(file => file.content).join('\n')
      // Static tips only: a tip built by the page script (with ' + ...) is checked by its source texts below.
      for (const m of all.matchAll(/data-tip="([^"]*)"/g)) if (!(m[1] ?? '').includes("' +")) lines.push(...unescape(m[1] ?? '').split('\n'))
      for (const m of all.matchAll(/class="info"[^>]*>i<em[^>]*>([\s\S]*?)<\/em>/g)) if (!(m[1] ?? '').includes("' +") && (m[1] ?? '') !== '') bubbles.push(m[1] ?? '')
      // Text bubbles written in the page script: their lines are joined by a literal backslash-n.
      for (const m of all.matchAll(/(?:infoT\(|info: )'((?:[^'\\]|\\.)*)'/g)) lines.push(...(m[1] ?? '').split('\\n'))
    }
  }
  expect(bubbles.length).toBeGreaterThan(10)
  for (const bubble of bubbles) {
    expect(bubble).toMatch(/<ul class="tb">/)
    lines.push(...bubbleLines(bubble))
  }
  for (const metric of ALL_METRICS) lines.push(`${metric.name}: ${GUIDE[metric.id]?.how[0] ?? ''}`)
  for (const guide of Object.values(GUIDE)) lines.push(guide.measure, ...guide.how, ...guide.examples.map(example => `«${example}»`))
  for (const item of ARCHETYPES) lines.push(item.xray, item.talent, item.signal, item.genius, item.kryptonite)
  for (const about of Object.values(CATEGORY_ABOUT)) lines.push(...about.split('\n'))
  for (const filter of PORTAL_FILTERS) lines.push(...(filter.info ?? '').split('\n'))
  const long = lines.filter(line => line.length > TIP_MAX)
  expect(long).toEqual([])
})
