import { expect, test } from 'claude-code/testing'
import { calculaMedias } from './equipo'
import { calculaGlobal } from './global'
import type { CopiaAbierta } from './global'
import { HASH_JS, equiposGlobal, parseHash, parseRank, serHash, serRank } from './global-portal'
import { levelName } from './rubric'
import { portalFiles, utf8Bytes } from './visuals'
import { syntheticCopias, syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'

// The portal's «100x» tab (0.7.1): the company's ranking one level up. Organizations → an organization's ranking →
// a person's sheet, all on the ranking's own pane and script.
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
const render = (g: ReturnType<typeof global> | null, of = team()) => portalFiles(syntheticProfile(of), of, syntheticTalent(), 'tu-ai-score', 1, null, g)
const all = (files: { content: string }[]) => files.map(file => file.content).join('\n')
const dataOf = (files: { name: string; content: string }[]) => files.filter(file => /\.g\d+\.js$/.test(file.name))

test('the organizations take the shape of the company ranking: each one a row with the mean of its active people', () => {
  const { raiz, orgs } = equiposGlobal(global())
  expect(raiz).toMatchObject({ ranking: 'Ranking 100x', admin: true, anonimo: true, organizaciones: true })
  // Ordered like the ranking: from the highest score.
  expect(raiz.personas.map(row => row.nombre)).toEqual(['Gamma Halcones', 'Beta Delfines', 'Acme Zorros'])
  expect(raiz.personas.map(row => row.puntaje)).toEqual([70.5, 58.5, 46.5])
  const acme = orgs.find(item => item.id === ORGS[0][0])
  expect(acme?.fila).toMatchObject({ nombre: 'Acme Zorros', org: ORGS[0][0], activos: 4, puntaje: 46.5, nivel: levelName(46.5), categorias: { herramienta: 47, estructura: 42, sistema: null, valor: 50 } })
  // Mean and «master» per metric and per category come from the company ranking's own function.
  expect({ metricas: raiz.metricas, categorias: raiz.categorias }).toEqual(calculaMedias(raiz.personas))
  expect(raiz.categorias.herramienta).toMatchObject({ media: 59, master: 'Gamma Halcones' })
  expect(raiz.metricas.criterios?.master).toBe('Gamma Halcones')
})

test('an organization opens as its own ranking: its people as «Usuario NN», with only what the anonymous copy carries', () => {
  const { orgs } = equiposGlobal(global())
  const acme = orgs.find(item => item.id === ORGS[0][0])?.team
  expect(acme).toMatchObject({ empresa: 'Acme Zorros', ranking: 'Ranking Acme Zorros', admin: true, anonimo: true })
  expect(acme?.organizaciones).toBe(undefined)
  expect(acme?.personas.map(person => [person.nombre, person.puntaje])).toEqual([['Usuario 04', 57], ['Usuario 03', 50], ['Usuario 02', 43], ['Usuario 01', 36]])
  expect({ metricas: acme?.metricas, categorias: acme?.categorias }).toEqual(calculaMedias(acme?.personas ?? []))
  expect(acme?.metricas.criterios).toEqual({ media: 2.8, master: 'Usuario 03', master_nivel: 4 })
  for (const person of acme?.personas ?? []) {
    expect(person.potencial).toBe(null)
    expect(person.dias).toBe(null)
    for (const field of ['resumen', 'recomendaciones', 'consumo', 'areas', 'licencia', 'combinado', 'seudo']) expect([field, field in person]).toEqual([field, false])
    for (const pair of Object.values(person.metricas ?? {})) expect(pair[1]).toBe(null)
  }
})

test('whoever has not scored in 30 days is in neither level, and an organization with nobody active is left out', () => {
  const old = (empresa: string, org: string, seudo: string, puntaje: number): CopiaAbierta => ({ empresa, org, seudo, puntaje, nivel: levelName(puntaje), categorias: { herramienta: puntaje, estructura: null, sistema: null, valor: null }, niveles: {}, dia: '2026-10-05' })
  const { raiz, orgs } = equiposGlobal(calculaGlobal([...copias(), old(ORGS[0][0], ORGS[0][1], 'f'.repeat(32), 99), old('00000000-0000-4000-8000-0000000000d4', 'Delta Lobos', 'e'.repeat(32), 80)], HOY))
  expect(raiz.personas.map(row => row.nombre)).toEqual(['Gamma Halcones', 'Beta Delfines', 'Acme Zorros'])
  const acme = orgs.find(item => item.id === ORGS[0][0])
  expect(acme?.fila.puntaje).toBe(46.5)
  expect(acme?.team.personas.length).toBe(4)
  expect(acme?.team.personas.some(person => person.puntaje === 99)).toBe(false)
})

test('with the global figures the page carries the third tab on the ranking pane, and the organizations in data files', () => {
  const files = render(global())
  const page = files[0]?.content ?? ''
  expect(page.includes('<a href="#100x" data-tab="x">100x</a>')).toBe(true)
  expect(page.indexOf('data-tab="me"')).toBeLessThan(page.indexOf('data-tab="rank"'))
  expect(page.indexOf('data-tab="rank"')).toBeLessThan(page.indexOf('data-tab="x"'))
  // One pane, one table, one script: the tab is the ranking, not a second screen.
  expect(page.includes('id="pane-x"')).toBe(false)
  expect((page.match(/id="pane-rank"/g) ?? []).length).toBe(1)
  expect((page.match(/<table/g) ?? []).length).toBe(1)
  expect(page.includes('id="rank-back"')).toBe(true)
  const frame = JSON.parse((page.match(/<script type="application\/json" id="g100x">([\s\S]*?)<\/script>/) ?? [])[1] ?? 'null')
  expect(frame).toMatchObject({ ranking: 'Ranking 100x', anonimo: true, organizaciones: true, admin: true, personas: [], n: 3 })
  const data = dataOf(files)
  expect(data.length).toBe(1)
  expect(page.includes(`src="${data[0]?.name}?v=1"`)).toBe(true)
  // Per organization: its frame and its row; per person: one piece under the organization's id.
  const pieces = JSON.parse((data[0]?.content ?? '').split('.concat(')[1]?.replace(/\)\s*$/, '') ?? '[]') as { o: string; f?: { ranking: string; n: number }; r?: { nombre: string; org: string; activos: number }; p?: { nombre: string; nn: string } }[]
  expect(pieces.filter(piece => piece.f !== undefined).map(piece => [piece.f?.ranking, piece.f?.n, piece.r?.nombre, piece.r?.org, piece.r?.activos])).toEqual([
    ['Ranking Gamma Halcones', 4, 'Gamma Halcones', ORGS[2][0], 4],
    ['Ranking Beta Delfines', 4, 'Beta Delfines', ORGS[1][0], 4],
    ['Ranking Acme Zorros', 4, 'Acme Zorros', ORGS[0][0], 4],
  ])
  expect(pieces.filter(piece => piece.o === ORGS[0][0] && piece.p !== undefined).map(piece => [piece.p?.nombre, piece.p?.nn])).toEqual([['Usuario 04', '04'], ['Usuario 03', '03'], ['Usuario 02', '02'], ['Usuario 01', '01']])
  // The pseudonym stays on the computer: the page names people only as «Usuario NN».
  expect(all(files).includes('1'.repeat(32))).toBe(false)
})

test('without the global figures there is no «100x» tab and no trace of other organizations', () => {
  const files = render(null)
  const text = all(files)
  for (const needle of ['#100x', 'id="pane-x"', 'id="rank-back"', '__x100g', 'g100x']) expect([needle, text.includes(needle)]).toEqual([needle, false])
  for (const [empresa, name] of ORGS) {
    expect([name, text.includes(name)]).toEqual([name, false])
    expect([empresa, text.includes(empresa)]).toEqual([empresa, false])
  }
  expect(dataOf(files).length).toBe(0)
})

test('a member of a company with the figures: the web and the bell exist for the «100x» tab, the company keeps none of its admin data', () => {
  const member = syntheticTeam(12, false)
  const page = render(global(), member)[0]?.content ?? ''
  expect(page.includes('id="team-web" class="teamweb adm"')).toBe(true)
  expect(page.includes('id="areas-team"')).toBe(false)
  expect(render(null, member)[0]?.content.includes('id="team-web"')).toBe(false)
})

test('a personal install with the figures shows only «Mi nivel» and «100x»', () => {
  const files = portalFiles(syntheticProfile(null), null, syntheticTalent(), 'tu-ai-score', 1, null, global())
  const page = files[0]?.content ?? ''
  expect(page.includes('data-tab="me"')).toBe(true)
  expect(page.includes('data-tab="x"')).toBe(true)
  expect(page.includes('data-tab="rank"')).toBe(false)
  expect(page.includes('href="#ranking"')).toBe(false)
  expect(page.includes('<h2>Ranking 100x</h2>')).toBe(true)
  expect(page.includes('<body class="solo">')).toBe(false)
})

test('the state of the tab is read from and written to the hash: level, organization, person, column and direction', () => {
  // The page runs the very text of these functions: it must be plain JavaScript (no types) and name its helper.
  expect(/:\s*(string|Estado100x)/.test(HASH_JS)).toBe(false)
  for (const name of ['xDirOf', 'parseHash', 'serHash', 'parseRank', 'serRank', 'etiquetaPerfil']) expect(HASH_JS.includes(`const ${name} =`)).toBe(true)
  const id = ORGS[1][0]
  expect(parseHash('#100x')).toEqual({ tab: '100x', org: null, persona: null, orden: null, dir: 'desc', nivel: null })
  expect(parseHash(`#100x?org=${id}&persona=03&orden=cat%3Avalor&dir=asc`)).toEqual({ tab: '100x', org: id, persona: '03', orden: 'cat:valor', dir: 'asc', nivel: null })
  // A name column starts A to Z, a number from the highest; a person needs its organization; junk is dropped.
  expect(parseHash('#100x?orden=nombre')).toMatchObject({ orden: 'nombre', dir: 'asc' })
  expect(parseHash('#100x?orden=now')).toMatchObject({ orden: 'now', dir: 'desc' })
  expect(parseHash('#100x?persona=03')).toMatchObject({ org: null, persona: null })
  expect(parseHash(`#100x?org=${id}&persona=<b>&orden=__proto__&dir=sideways`)).toEqual({ tab: '100x', org: id, persona: null, orden: null, dir: 'desc', nivel: null })
  // The level filter: a rank number from 1 to 10; anything else is dropped.
  expect(parseHash('#100x?nivel=7')).toMatchObject({ nivel: '7' })
  expect(parseHash('#100x?nivel=10')).toMatchObject({ nivel: '10' })
  for (const bad of ['0', '11', 'x', '7a', '']) expect(parseHash(`#100x?nivel=${bad}`).nivel).toBe(null)
  for (const state of [
    { tab: '100x', org: null, persona: null, orden: null, dir: 'desc', nivel: null },
    { tab: '100x', org: null, persona: null, orden: 'nombre', dir: 'desc', nivel: '3' },
    { tab: '100x', org: id, persona: null, orden: 'activos', dir: 'asc', nivel: '10' },
    { tab: '100x', org: id, persona: '12', orden: 'dim:criterios', dir: 'desc', nivel: null },
  ]) expect(parseHash(serHash(state))).toEqual(state)
  expect(serHash({ tab: '100x', org: null, persona: null, orden: null, dir: 'desc', nivel: null })).toBe('#100x')
  expect(serHash({ tab: '100x', org: null, persona: null, orden: null, dir: 'desc', nivel: '7' })).toBe('#100x?nivel=7')
  expect(serHash({ tab: '100x', org: id, persona: '03', orden: 'now', dir: 'desc', nivel: null })).toBe(`#100x?org=${id}&persona=03&orden=now`)
  // The company's own ranking keeps the same state: `#ranking?nivel=7&orden=real`, and a person's sheet `#ranking/m-3?nivel=7`.
  expect(parseRank('#ranking')).toEqual({ member: null, nivel: null, orden: null, dir: 'desc' })
  expect(parseRank('#ranking?nivel=7&orden=real&dir=asc')).toEqual({ member: null, nivel: '7', orden: 'real', dir: 'asc' })
  expect(parseRank('#ranking/m-3?nivel=7')).toMatchObject({ member: '3', nivel: '7' })
  for (const bad of ['#100x', '#rankings', '#ranking/m-x', '#ranking/m-3/extra', '']) expect(parseRank(bad)).toBe(null)
  expect(parseRank('#ranking?nivel=99&orden=__proto__')).toEqual({ member: null, nivel: null, orden: null, dir: 'desc' })
  for (const state of [
    { member: null, nivel: null, orden: null, dir: 'desc' },
    { member: null, nivel: '4', orden: 'perfil', dir: 'asc' },
    { member: '12', nivel: '10', orden: 'real', dir: 'desc' },
  ]) expect(parseRank(serRank(state))).toEqual(state)
  expect(serRank({ member: null, nivel: null, orden: null, dir: 'desc' })).toBe('#ranking')
  expect(serRank({ member: '3', nivel: '7', orden: null, dir: 'desc' })).toBe('#ranking/m-3?nivel=7')
})

test('without rows the tab is there with nothing to rank; rows that do not open travel as the padlock count', () => {
  const frameOf = (page: string) => JSON.parse((page.match(/<script type="application\/json" id="g100x">([\s\S]*?)<\/script>/) ?? [])[1] ?? 'null')
  const files = render(calculaGlobal([], HOY, 0))
  const page = files[0]?.content ?? ''
  expect(page.includes('data-tab="x"')).toBe(true)
  expect(frameOf(page)).toMatchObject({ n: 0, personas: [] })
  expect('omitidas' in frameOf(page)).toBe(false)
  expect(dataOf(files).length).toBe(0)
  const locked = render(calculaGlobal([], HOY, 4))[0]?.content ?? ''
  expect(frameOf(locked).omitidas).toBe(4)
  expect(locked.includes('Filas que no abren con la llave de este equipo')).toBe(true)
  expect(page.includes('Filas que no abren con la llave de este equipo')).toBe(false)
})

test('many organizations with many people split into data files, all under the limit and all loaded by the page', () => {
  const files = render(calculaGlobal(syntheticCopias(HOY, [['Acme Zorros', 1500], ['Beta Delfines', 1500], ['Gamma Halcones', 1500]]), HOY))
  const data = dataOf(files)
  expect(data.length).toBeGreaterThan(1)
  for (const file of files) expect(utf8Bytes(file.content)).toBeLessThan(3.5 * 1024 * 1024)
  for (const file of data) expect(files[0]?.content.includes(`src="${file.name}?v=1"`)).toBe(true)
  expect(data.reduce((total, file) => total + (file.content.match(/"nn":/g) ?? []).length, 0)).toBe(4500)
})

test('the private key never reaches the page', () => {
  const key = new Uint8Array(32).fill(91)
  const hex = Array.from(key, byte => byte.toString(16).padStart(2, '0')).join('')
  const b64 = btoa(String.fromCharCode(...key)).replace(/=+$/, '')
  const text = all(render(global()))
  for (const needle of [hex, b64, b64.replace(/\+/g, '-').replace(/\//g, '_'), 'X100_SCORE_PRIVATE']) expect(text.includes(needle)).toBe(false)
})

test('0.10: the portal tab shows the name a copy carries and marks the combined profile; the others stay «Usuario NN»', () => {
  const base = copias()
  const named = base.map(copia => (copia.empresa === ORGS[0][0] && copia.seudo === '4'.repeat(32) ? { ...copia, nombre: 'Ana Ruiz', combinado: { puntaje: 90, nivel: 'Transformador', categorias: copia.categorias, cuentas: 2 } } : copia))
  const acme = equiposGlobal(calculaGlobal(named, HOY)).orgs.find(item => item.id === ORGS[0][0])?.team
  const ana = acme?.personas.find(person => person.nombre === 'Ana Ruiz') as (typeof acme extends undefined ? never : NonNullable<typeof acme>['personas'][number]) & { nn?: string; nom?: string }
  expect(ana).toBeDefined()
  expect(ana.nn).toBe('04')
  expect(ana.nom).toBe('Ana Ruiz')
  expect(ana.combinado).toMatchObject({ puntaje: 90, cuentas: 2 })
  const others = (acme?.personas ?? []).filter(person => person.nombre !== 'Ana Ruiz')
  expect(others.map(person => person.nombre).sort()).toEqual(['Usuario 01', 'Usuario 02', 'Usuario 03'])
  expect(others.every(person => !('nom' in person) && !('combinado' in person))).toBe(true)
})
