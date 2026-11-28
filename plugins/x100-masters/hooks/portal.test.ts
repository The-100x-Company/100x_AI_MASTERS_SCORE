import { expect, test } from 'claude-code/testing'
import { PORTAL_FILTERS, portalFiles, registerPortalFilter, utf8Bytes } from './visuals'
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
