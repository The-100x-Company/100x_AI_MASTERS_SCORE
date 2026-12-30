import { expect, test } from 'claude-code/testing'
import { publicaDe, sellaPara } from './cripto'
import { aadCopia } from './sobres'
import { abreFilas, calculaGlobal } from './global'
import type { CopiaAbierta, PuntoDia } from './global'
import { equiposGlobal } from './global-portal'
import { evolucion } from './global-view'
import { portalFiles } from './visuals'
import { LEVELS } from './rubric'
import { syntheticCopias, syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'

const HOY = '2026-11-30'
const global = () => calculaGlobal(syntheticCopias(HOY), HOY)
const render = () => {
  const team = syntheticTeam(24, true)
  return portalFiles(syntheticProfile(team), team, syntheticTalent(), 'tu-ai-score', 1, null, global())
}

test('the copies /6 reach the tab with the real level, the DNA column and a profile of every shape', () => {
  const { orgs, raiz } = equiposGlobal(global())
  expect(orgs.length).toBe(3)
  const people = orgs.flatMap(item => item.team.personas)
  const shapes = new Set(people.map(person => person.perfil?.forma ?? null))
  for (const forma of ['I', 'T', 'Pi', 'Peine', 'Generalista', null]) expect([forma, shapes.has(forma)]).toEqual([forma, true])
  expect(people.filter(person => person.potencial !== null).length).toBe(people.length)
  expect(people.some(person => person.talento?.listo === true)).toBe(true)
  expect(people.some(person => person.talento === null)).toBe(true)
  // The anonymous copy never carries free text, a name or the areas' Ocupación: the tab holds levels, a pair name and ids.
  for (const person of people) {
    expect('areas' in person).toBe(false)
    expect(person.talento === null || Object.keys(person.talento.puntajes).length === 0).toBe(true)
  }
  // An organization's row carries the mean real level of its active people.
  for (const item of orgs) expect(typeof item.fila.potencial?.puntaje).toBe('number')
  expect(raiz.personas.length).toBe(3)
})

test('a copy /5 (no real level, DNA nor areas) opens with those columns empty, and one /6 next to it fills its own', () => {
  const key = new Uint8Array(32).fill(91)
  const seed = new Uint8Array(32).fill(7)
  const empresa = '00000000-0000-4000-8000-0000000000a1'
  const copia = (seudo: string, extra: object) => ({
    empresa,
    herramienta: 'claude-code',
    dia: '2026-11-28',
    copia_100x: sellaPara(publicaDe(key), seed, aadCopia(empresa, 'claude-code', '2026-11-28'), JSON.stringify({ org: 'Acme', seudo, puntaje: 55, nivel: 'x', categorias: {}, niveles: {}, dia: '2026-11-28', ...extra })),
  })
  const opened = abreFilas(key, [
    copia('a'.repeat(32), {}),
    copia('b'.repeat(32), { potencial: { puntaje: 66, nivel: 'Avanzado', confianza: 0.8 }, talento: { listo: true, par: 'Par', top: ['builder', 'data'] }, areas: { v: 'r3.b3', a: { finanzas: 4, '<b>': 3, ventas: 9 }, s: { fpa: 3 } } }),
  ]).copias
  const old = opened.find(row => row.seudo.startsWith('a')) as CopiaAbierta
  const fresh = opened.find(row => row.seudo.startsWith('b')) as CopiaAbierta
  expect([old.potencial, old.talento, old.areas]).toEqual([null, null, null])
  expect(fresh.potencial?.puntaje).toBe(66)
  expect(fresh.talento?.top).toEqual(['builder', 'data'])
  // Junk is dropped: an id with markup, a level out of 1-5.
  expect(fresh.areas?.a).toEqual({ finanzas: 4 })
  const people = equiposGlobal(calculaGlobal(opened, '2026-11-29')).orgs[0]?.team.personas ?? []
  expect(people.map(person => person.perfil?.forma ?? null).sort()).toEqual(['I', null])
})

test('the ranking page: level filter, URL state, the columns in order, the score in front of the rank and the day of the row', () => {
  const files = render()
  const page = files[0]?.content ?? ''
  expect(page.includes('id="f-lvl"')).toBe(true)
  // Default columns, in this order; the rest stays available in the column chooser.
  const at = (key: string) => page.indexOf(`{ key: '${key}'`)
  expect([at('real'), at('now'), at('adn'), at('ocupa'), at('conoce'), at('perfil')].every(index => index > 0)).toBe(true)
  expect(at('real') < at('adn') && at('adn') < at('ocupa') && at('ocupa') < at('conoce')).toBe(true)
  const defs = [...page.matchAll(/\{ key: '([a-z]+)'[^\n]*?def: true/g)].map(match => match[1])
  // «Personas» (how many people stand behind a row) is on only among organizations.
  // 0.12 (Tomás, 2026-12-30): real level, DNA, strongest area by occupation and by knowledge, then the four categories; the rest is optional.
  expect(defs).toEqual(['real', 'adn', 'ocupa', 'conoce', 'activos'])
  expect(page).toMatch(/\.\.\.CAT_IDS\.map\(c => \(\{ key: 'cat:' \+ c, [^\n]*?def: true/)
  // The cell is the number; the name of the level shows on hover.
  const celda = /const tipCell = [^\n]+/.exec(page)?.[0] ?? ''
  expect(celda).toMatch(/data-tip="' \+ esc\(tip\) \+ '">' \+ Math\.round\(v\)/)
  expect(celda).toContain('v == null ?')
  expect(page.includes("tipCell(realOf(p), levelOnly(realOf(p)), 'real')")).toBe(true)
  expect(page.includes('barCell')).toBe(false)
  expect(page.includes("levelLabel(realOf(p)")).toBe(false)
  // The dictionary of the profile travels apart from the logic; the ten ranks are the filter's options.
  expect(page.includes('"Especialista en {areas}"')).toBe(true)
  for (const rank of LEVELS) expect(page.includes(rank)).toBe(true)
  // The URL carries the filter and the order for both rankings.
  expect(page.includes('serRank({')).toBe(true)
  expect(page.includes('parseRank(location.hash)')).toBe(true)
  // Every person travels with the shape of the profile.
  const data = files.filter(file => /\.e\d+\.js$/.test(file.name)).map(file => file.content).join('')
  expect((data.match(/"perfil":\{"forma":/g) ?? []).length).toBe(24)
  // No arrows on the buttons of the table.
  expect(page.includes('cue-ic')).toBe(false)
})

test('the evolution marks a change of scale discreetly, and only when a point names one', () => {
  const day = (n: number, escala?: string): PuntoDia => ({ dia: `2026-11-${String(n).padStart(2, '0')}`, media: 40 + n, categorias: { herramienta: 40, estructura: 40, sistema: 40, valor: 40 }, ...(escala === undefined ? {} : { escala }) })
  const plain = evolucion([day(10), day(11), day(12)])
  expect(plain.includes('escala')).toBe(false)
  const marked = evolucion([day(10, '0.7'), day(11, '0.7'), day(12, '0.8'), day(13, '0.8')])
  expect((marked.match(/escala 0\.8/g) ?? []).length).toBe(1)
  expect((marked.match(/escala 0\.7/g) ?? []).length).toBe(1)
  expect(evolucion([day(10, '0.8')]).includes('escala 0.8')).toBe(true)
})
