import { expect, test } from 'claude-code/testing'
import { calculaGlobal } from './global'
import type { CopiaAbierta } from './global'
import { HASH_JS, parseHash, serHash } from './global-portal'
import { levelName } from './rubric'
import { portalFiles } from './visuals'
import { syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'

// The portal's «100x» tab (0.7.1). The figures come already computed (global.ts); here only what the page carries.
const HOY = '2026-11-29'
const ORGS = [
  ['00000000-0000-4000-8000-0000000000a1', 'Acme Zorros'],
  ['00000000-0000-4000-8000-0000000000b2', 'Beta Delfines'],
  ['00000000-0000-4000-8000-0000000000c3', 'Gamma Halcones'],
] as const
const copias = (): CopiaAbierta[] =>
  ORGS.flatMap(([empresa, org], o) =>
    [0, 1, 2, 3].flatMap(p => {
      const seudo = String(p + 1).repeat(32)
      return ['2026-10-20', '2026-11-27'].map((dia, d) => {
        const puntaje = 30 + o * 12 + p * 7 + d * 6

        return { empresa, org, seudo, puntaje, nivel: levelName(puntaje), categorias: { herramienta: puntaje, estructura: puntaje - 5, sistema: null, valor: puntaje + 3 }, niveles: { criterios: 2 + (p % 3) }, dia }
      })
    }),
  )
const global = (omitidas = 0) => calculaGlobal(copias(), HOY, omitidas)
const team = () => syntheticTeam(12, true)
const render = (g: ReturnType<typeof global> | null) => portalFiles(syntheticProfile(team()), team(), syntheticTalent(), 'tu-ai-score', 1, null, g)
const all = (files: { content: string }[]) => files.map(file => file.content).join('\n')

test('with the global figures the page carries the third tab, the pane and the organizations in data files', () => {
  const files = render(global())
  const page = files[0]?.content ?? ''
  expect(page.includes('<a href="#100x" data-tab="x">100x</a>')).toBe(true)
  expect(page.includes('id="pane-x"')).toBe(true)
  expect(page.indexOf('data-tab="me"')).toBeLessThan(page.indexOf('data-tab="rank"'))
  expect(page.indexOf('data-tab="rank"')).toBeLessThan(page.indexOf('data-tab="x"'))
  const data = files.filter(file => /\.g\d+\.js$/.test(file.name))
  expect(data.length).toBe(1)
  for (const [, name] of ORGS) expect(data[0]?.content.includes(name)).toBe(true)
  expect(page.includes(`src="${data[0]?.name}?v=1"`)).toBe(true)
  // Totals and histogram travel in the page; the people's table and the Spiderweb Charts in the data file.
  expect(page.includes('"o":"3"')).toBe(true)
  expect(data[0]?.content.includes('Usuario 01')).toBe(true)
  expect(data[0]?.content.includes('class=\\"viz\\"')).toBe(true)
})

test('without the global figures there is no «100x» tab and no trace of other organizations', () => {
  const files = render(null)
  const text = all(files)
  for (const needle of ['#100x', 'id="pane-x"', '__x100g', 'g100x']) expect([needle, text.includes(needle)]).toEqual([needle, false])
  for (const [empresa, name] of ORGS) {
    expect([name, text.includes(name)]).toEqual([name, false])
    expect([empresa, text.includes(empresa)]).toEqual([empresa, false])
  }
  expect(files.some(file => /\.g\d+\.js$/.test(file.name))).toBe(false)
})

test('a personal install with the figures shows only «Mi nivel» and «100x»', () => {
  const files = portalFiles(syntheticProfile(null), null, syntheticTalent(), 'tu-ai-score', 1, null, global())
  const page = files[0]?.content ?? ''
  expect(page.includes('data-tab="me"')).toBe(true)
  expect(page.includes('data-tab="x"')).toBe(true)
  expect(page.includes('data-tab="rank"')).toBe(false)
  expect(page.includes('id="pane-rank"')).toBe(false)
  expect(page.includes('<body class="solo">')).toBe(false)
})

test('the state of the tab is read from and written to the hash: tab, column, direction and open organization', () => {
  // The page runs the very text of these functions: it must be plain JavaScript (no types) and name its helpers.
  expect(/:\s*(string|Estado100x)/.test(HASH_JS)).toBe(false)
  for (const name of ['X_COLS', 'xDirOf', 'parseHash', 'serHash']) expect(HASH_JS.includes(`const ${name} =`)).toBe(true)
  const id = ORGS[1][0]
  expect(parseHash(`#100x?org=${id}&orden=media&dir=desc`)).toEqual({ tab: '100x', org: id, orden: 'media', dir: 'desc' })
  expect(parseHash('#100x')).toEqual({ tab: '100x', org: null, orden: 'org', dir: 'asc' })
  // A number column starts from the highest; an unknown column falls back to the names.
  expect(parseHash('#100x?orden=mejor')).toMatchObject({ orden: 'mejor', dir: 'desc' })
  expect(parseHash('#100x?orden=__proto__&dir=sideways')).toMatchObject({ orden: 'org', dir: 'asc' })
  for (const state of [
    { tab: '100x', org: null, orden: 'org', dir: 'asc' },
    { tab: '100x', org: null, orden: 'org', dir: 'desc' },
    { tab: '100x', org: id, orden: 'activos', dir: 'asc' },
    { tab: '100x', org: id, orden: 'cambio', dir: 'desc' },
  ]) expect(parseHash(serHash(state))).toEqual(state)
  expect(serHash({ tab: '100x', org: null, orden: 'org', dir: 'asc' })).toBe('#100x')
  expect(serHash({ tab: '100x', org: id, orden: 'media', dir: 'desc' })).toBe(`#100x?org=${id}&orden=media`)
})

test('without rows the tab keeps its totals empty (no table, no histogram); rows that do not open show the padlock', () => {
  const empty = calculaGlobal([], HOY, 0)
  const files = render(empty)
  const page = files[0]?.content ?? ''
  expect(page.includes('data-tab="x"')).toBe(true)
  expect(page.includes('"o":"–"')).toBe(true)
  expect(page.includes('"md":"–"')).toBe(true)
  expect(files.some(file => /\.g\d+\.js$/.test(file.name))).toBe(false)
  expect(page.includes('"lock":""')).toBe(true)
  const locked = render(calculaGlobal([], HOY, 4))[0]?.content ?? ''
  expect(locked.includes('"om":4')).toBe(true)
  expect(locked.includes('class=\\"lock\\"')).toBe(true)
})

test('the private key never reaches the page', () => {
  const key = new Uint8Array(32).fill(91)
  const hex = Array.from(key, byte => byte.toString(16).padStart(2, '0')).join('')
  const b64 = btoa(String.fromCharCode(...key)).replace(/=+$/, '')
  const text = all(render(global()))
  for (const needle of [hex, b64, b64.replace(/\+/g, '-').replace(/\//g, '_'), 'X100_SCORE_PRIVATE']) expect(text.includes(needle)).toBe(false)
})
