import { expect, test } from 'claude-code/testing'
import { publicaDe, sellaPara } from './cripto'
import { aadCopia } from './sobres'
import { abreFilas, calculaGlobal, construyeGlobal, histograma } from './global'
import type { FilaGlobal, Memo } from './global'
import { cambio, decimal, entero, miniLinea, orderedOrgs, perfilPromedio } from './global-view'
import { levelName } from './rubric'

// Keys made for the test: 100x's pair and a stranger's. No real key is in the repo.
const PRIVATE = new Uint8Array(32).fill(91)
const OTHER = new Uint8Array(32).fill(92)
const SEED = new Uint8Array(32).fill(7)
const HOY = '2026-11-29'
const EA = '00000000-0000-4000-8000-0000000000a1'
const EB = '00000000-0000-4000-8000-0000000000b2'
const SEUDO = { a: 'a'.repeat(32), b: 'b'.repeat(32), c: 'c'.repeat(32), d: 'd'.repeat(32), e: 'e'.repeat(32), f: 'f'.repeat(32) }

type Seed = { empresa: string; org: string; seudo: string; dia: string; puntaje: number; niveles?: Record<string, number> }
// 0.8: the organization's name comes from the server (`nombre`); the copy says another one, which must be ignored.
const fila = (item: Seed, para: Uint8Array = publicaDe(PRIVATE), aadEmpresa = item.empresa): FilaGlobal => ({
  empresa: item.empresa,
  nombre: item.org,
  herramienta: 'claude-code',
  dia: item.dia,
  copia_100x: sellaPara(para, SEED, aadCopia(aadEmpresa, 'claude-code', item.dia), JSON.stringify({ org: `<b>Falsa ${item.org}</b>`, seudo: item.seudo, puntaje: item.puntaje, nivel: levelName(item.puntaje), categorias: { herramienta: item.puntaje, estructura: null, sistema: null, valor: null }, niveles: item.niveles ?? {}, dia: item.dia })),
})

// Acme: three people, two of them with a score from before 30 days ago. Beta: two active and one gone quiet.
const SEEDS: Seed[] = [
  { empresa: EA, org: 'Acme', seudo: SEUDO.c, dia: '2026-11-20', puntaje: 30 },
  { empresa: EA, org: 'Acme', seudo: SEUDO.a, dia: '2026-10-20', puntaje: 40, niveles: { criterios: 2 } },
  { empresa: EA, org: 'Acme', seudo: SEUDO.a, dia: '2026-11-28', puntaje: 60, niveles: { criterios: 3 } },
  { empresa: EA, org: 'Acme', seudo: SEUDO.b, dia: '2026-10-25', puntaje: 50 },
  { empresa: EA, org: 'Acme', seudo: SEUDO.b, dia: '2026-11-27', puntaje: 70 },
  { empresa: EA, org: 'Acme', seudo: SEUDO.b, dia: '2026-11-29', puntaje: 80, niveles: { criterios: 5 } },
  { empresa: EB, org: 'Beta', seudo: SEUDO.d, dia: '2026-11-28', puntaje: 90 },
  { empresa: EB, org: 'Beta', seudo: SEUDO.e, dia: '2026-11-01', puntaje: 20 },
  { empresa: EB, org: 'Beta', seudo: SEUDO.f, dia: '2026-10-10', puntaje: 10 },
]
const rows = () => SEEDS.map(seed => fila(seed))

test('two organizations: active people, mean, median, best, change at 30 days and the daily series', () => {
  const global = construyeGlobal({ filas: rows() }, PRIVATE, HOY)
  expect(global.omitidas).toBe(0)
  const [acme, beta] = global.organizaciones
  expect([acme?.org, beta?.org]).toEqual(['Acme', 'Beta'])
  // Acme: latest scores 60 (a), 80 (b), 30 (c); the change compares only those who have a score from before the cut (a: 40→60, b: 50→80).
  expect(acme).toMatchObject({ id: EA, activos: 3, mejor: 80, mediana: 60 })
  expect(Math.round((acme?.media ?? 0) * 1000)).toBe(56667)
  expect(acme?.cambio).toBe(25)
  // Beta: d and e are active; f stopped before the cut and is neither counted nor the base of anything.
  expect(beta).toMatchObject({ activos: 2, mejor: 90, mediana: 55, media: 55, cambio: null })
  // The series: one point per day with scores in the last 30 days, the day's mean.
  expect(acme?.serie.map(point => [point.dia, point.media])).toEqual([['2026-11-20', 30], ['2026-11-27', 70], ['2026-11-28', 60], ['2026-11-29', 80]])
  expect(beta?.serie.map(point => point.dia)).toEqual(['2026-11-01', '2026-11-28'])
  // Category averages are whole numbers and a category nobody has is null; metric levels average the people who have them.
  expect(acme?.categorias).toEqual({ herramienta: 57, estructura: null, sistema: null, valor: null })
  expect(acme?.niveles.criterios).toBe(4)
  // The distribution counts active people by level, and adds up.
  expect(acme?.distribucion.reduce((total, item) => total + item.n, 0)).toBe(3)
  expect(acme?.distribucion.find(item => item.nivel === levelName(60))?.n).toBe(1)
  // Totals and the global histogram, over the latest score of every active person (60, 80, 30, 90, 20).
  expect(global.totales).toEqual({ organizaciones: 2, personas: 5, media: 56, mediana: 60 })
  expect(global.histograma.map(bin => bin.n)).toEqual([0, 0, 1, 1, 0, 0, 1, 0, 1, 1])
  expect(global.histograma[0]).toEqual({ desde: 0, hasta: 9, n: 0 })
  expect(global.histograma[9]).toEqual({ desde: 90, hasta: 100, n: 1 })
})

test('people are «Usuario 01…NN» sorted by pseudonym, stable between runs and with the order of the rows', () => {
  const one = construyeGlobal({ filas: rows() }, PRIVATE, HOY)
  const two = construyeGlobal({ filas: [...rows()].reverse() }, PRIVATE, HOY)
  expect(two.organizaciones).toEqual(one.organizaciones)
  const acme = one.organizaciones[0]
  expect(acme?.personas.map(person => [person.usuario, person.seudo[0], person.puntaje])).toEqual([['Usuario 01', 'a', 60], ['Usuario 02', 'b', 80], ['Usuario 03', 'c', 30]])
  const beta = one.organizaciones[1]
  // The one who went quiet keeps their number and is marked inactive.
  expect(beta?.personas.map(person => [person.usuario, person.activa])).toEqual([['Usuario 01', true], ['Usuario 02', true], ['Usuario 03', false]])
  // The numbering never carries the pseudonym or anything of the person.
  expect(JSON.stringify(one.organizaciones.map(org => org.personas.map(person => person.usuario))).includes('aaaa')).toBe(false)
})

test('rows that do not open are counted and ignored: another key, another row, a corrupt envelope, not a copy', () => {
  const good = rows()
  const stranger = fila(SEEDS[0] as Seed, publicaDe(OTHER))
  const moved = fila(SEEDS[0] as Seed, publicaDe(PRIVATE), EB)
  const corrupt: FilaGlobal = { empresa: EA, dia: '2026-11-20', copia_100x: 'p1.AAAA.BBBB' }
  const notCopy: FilaGlobal = { empresa: EA, dia: '2026-11-21', copia_100x: sellaPara(publicaDe(PRIVATE), SEED, aadCopia(EA, 'claude-code', '2026-11-21'), JSON.stringify({ hola: 1 })) }
  const global = construyeGlobal({ filas: [...good, stranger, moved, corrupt, notCopy] }, PRIVATE, HOY)
  expect(global.omitidas).toBe(4)
  expect(global.totales.personas).toBe(5)
  expect(construyeGlobal({ filas: [] }, PRIVATE, HOY)).toMatchObject({ organizaciones: [], totales: { organizaciones: 0, personas: 0, media: null, mediana: null }, omitidas: 0 })
  expect(construyeGlobal({}, PRIVATE, HOY).totales.personas).toBe(0)
  // With the wrong private key nothing opens.
  expect(construyeGlobal({ filas: good }, OTHER, HOY).omitidas).toBe(good.length)
})

test('opened copies are remembered in memory: a second pass opens nothing new', () => {
  const memo: Memo = new Map()
  const all = rows()
  abreFilas(PRIVATE, all, memo)
  expect(memo.size).toBe(all.length)
  const again = abreFilas(PRIVATE, all, memo)
  expect(memo.size).toBe(all.length)
  expect(again.copias.length).toBe(all.length)
  // A new row adds one entry.
  abreFilas(PRIVATE, [...all, fila({ empresa: EA, org: 'Acme', seudo: SEUDO.a, dia: '2026-11-29', puntaje: 61 })], memo)
  expect(memo.size).toBe(all.length + 1)
})

test('formats: integers without decimals, the mean with one, empty as «–», es-MX, signed change', () => {
  expect([entero(56.6), entero(null), entero(undefined), entero(1234)]).toEqual(['57', '–', '–', (1234).toLocaleString('es-MX')])
  expect([decimal(56.667), decimal(null), decimal(60)]).toEqual([(56.7).toLocaleString('es-MX', { minimumFractionDigits: 1 }), '–', (60).toLocaleString('es-MX', { minimumFractionDigits: 1 })])
  expect([cambio(25), cambio(-2.4), cambio(0.2), cambio(null)]).toEqual(['+25', '−2', '0', '–'])
  expect(histograma([0, 9, 10, 100, 99.5]).map(bin => bin.n)).toEqual([2, 1, 0, 0, 0, 0, 0, 0, 0, 2])
})

test('the table orders by a column, names A to Z, empty values last, in either direction', () => {
  const global = calculaGlobal(abreFilas(PRIVATE, rows()).copias, HOY)
  const names = (col: string, desc: boolean) => orderedOrgs(global.organizaciones, col, desc).map(org => org.org)
  expect(names('org', false)).toEqual(['Acme', 'Beta'])
  expect(names('org', true)).toEqual(['Beta', 'Acme'])
  expect(names('media', true)).toEqual(['Acme', 'Beta'])
  expect(names('mejor', true)).toEqual(['Beta', 'Acme'])
  // Beta has no change: it goes last in both directions.
  expect(names('cambio', false)).toEqual(['Acme', 'Beta'])
  expect(names('cambio', true)).toEqual(['Acme', 'Beta'])
})

test('the mini line needs two days; the average profile carries the mean level of each metric', () => {
  const global = calculaGlobal(abreFilas(PRIVATE, rows()).copias, HOY)
  const [acme, beta] = global.organizaciones
  expect(miniLinea(acme?.serie ?? [])).toMatch(/^<svg/)
  expect(miniLinea((acme?.serie ?? []).slice(0, 1))).toBe('')
  expect(miniLinea(beta?.serie ?? [])).toMatch(/<path d="M[\d. ]+L[\d. ]+"/)
  const profile = acme === undefined ? null : perfilPromedio(acme)
  expect(profile?.metrics.find(metric => metric.id === 'criterios')?.level).toBe(4)
  expect(profile?.metrics.find(metric => metric.id === 'skills')?.level).toBeNull()
  expect(profile?.categories.herramienta).toBe(57)
})

test('0.8: the organization is named by the server, never by the copy (whoever holds a company key could seal any name)', () => {
  const global = construyeGlobal({ filas: rows() }, PRIVATE, HOY)
  expect(global.organizaciones.map(org => org.org).sort()).toEqual(['Acme', 'Beta'])
  expect(JSON.stringify(global).includes('Falsa')).toBe(false)
  // No name from the server: the uuid stands in, never the sealed one.
  const nameless = construyeGlobal({ filas: rows().map(row => ({ ...row, nombre: null })) }, PRIVATE, HOY)
  expect(nameless.organizaciones.map(org => org.org).sort()).toEqual([EA, EB])
})

// 0.10 (D2, D4): a copy may carry the person's name and a combined profile; anything else of the same fields is cleaned or dropped.
const conExtras = (extra: Record<string, unknown>, dia = '2026-11-28'): FilaGlobal => ({
  empresa: EA,
  nombre: 'Acme',
  herramienta: 'claude-code',
  dia,
  copia_100x: sellaPara(publicaDe(PRIVATE), SEED, aadCopia(EA, 'claude-code', dia), JSON.stringify({ org: 'x', seudo: SEUDO.a, puntaje: 61, nivel: levelName(61), categorias: { herramienta: 61, estructura: null, sistema: null, valor: null }, niveles: {}, dia, ...extra })),
})

test('0.10: the tab shows the name a copy carries instead of «Usuario NN», and marks a combined profile', () => {
  const sin = construyeGlobal({ filas: [conExtras({})] }, PRIVATE, HOY).organizaciones[0]?.personas[0]
  expect(sin?.nombre).toBeUndefined()
  expect(sin?.combinado).toBeUndefined()
  expect(sin?.usuario).toMatch(/^Usuario 01$/)
  const con = construyeGlobal({ filas: [conExtras({ nombre: '  Ana <b>Ruiz</b> ', combinado: { puntaje: 74, nivel: 'Transformador', categorias: { herramienta: 80, estructura: 70, sistema: null, valor: 'x' }, cuentas: 2 } })] }, PRIVATE, HOY).organizaciones[0]?.personas[0]
  // Markup characters never reach the tab; the numbering stays under it.
  expect(con?.nombre).toBe('Ana bRuiz/b')
  expect(con?.usuario).toBe('Usuario 01')
  expect(con?.combinado).toEqual({ puntaje: 74, nivel: 'Transformador', categorias: { herramienta: 80, estructura: 70, sistema: null, valor: null }, cuentas: 2 })
  // A combined profile with no score is not one.
  expect(construyeGlobal({ filas: [conExtras({ combinado: { nivel: 'x', cuentas: 2 } })] }, PRIVATE, HOY).organizaciones[0]?.personas[0]?.combinado).toBeUndefined()
  // A name that is not text is ignored.
  expect(construyeGlobal({ filas: [conExtras({ nombre: 7 })] }, PRIVATE, HOY).organizaciones[0]?.personas[0]?.nombre).toBeUndefined()
})

// 0.10 (D17): the server hands back `empresa: null` and `nombre: null` for an `anonimo` organization; its copies are sealed with an empty
// company in the AAD, and every such row groups under one «Anónimas» organization.
const anonima = (seudo: string, puntaje: number, dia = '2026-11-28'): FilaGlobal => ({
  empresa: null,
  nombre: null,
  herramienta: 'claude-code',
  dia,
  copia_100x: sellaPara(publicaDe(PRIVATE), SEED, aadCopia('', 'claude-code', dia), JSON.stringify({ org: '', seudo, puntaje, nivel: levelName(puntaje), categorias: { herramienta: puntaje, estructura: null, sistema: null, valor: null }, niveles: {}, dia })),
})

test('0.10 (D17): rows with no company open with an empty AAD and group under «Anónimas»; the named organizations stay apart', () => {
  const global = construyeGlobal({ filas: [anonima(SEUDO.c, 40), anonima(SEUDO.d, 80), ...rows().filter(row => row.empresa === EB)] }, PRIVATE, HOY)
  expect(global.omitidas).toBe(0)
  const anonimas = global.organizaciones.find(org => org.id === '')
  expect(anonimas?.org).toBe('Anónimas')
  expect(anonimas).toMatchObject({ activos: 2, mejor: 80, media: 60 })
  expect(anonimas?.personas.map(persona => persona.usuario)).toEqual(['Usuario 01', 'Usuario 02'])
  expect(global.organizaciones.find(org => org.id === EB)?.org).toBe('Beta')
  expect(global.organizaciones.length).toBe(2)
  // A copy sealed for a real company does not open when the server says there is none.
  const cruzada: FilaGlobal = { ...fila({ empresa: EA, org: 'Acme', seudo: SEUDO.a, dia: '2026-11-28', puntaje: 60 }), empresa: null, nombre: null }
  expect(construyeGlobal({ filas: [cruzada] }, PRIVATE, HOY)).toMatchObject({ omitidas: 1, organizaciones: [] })
})
