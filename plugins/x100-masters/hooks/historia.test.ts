import { expect, test } from 'claude-code/testing'
import { PUNTOS_SOBRE, aclara, agrega, completa, deDias, enDia, historiaVacia, junta, mediaDe, mismo, parseHistoria, puntoDe, reconstruye, serieDe, soloPuntajes } from './historia'
import type { Historia } from './historia'
import { evoSwitch } from './evolucion'
import { emptyTalent } from './talent-score'
import { SCALE_VERSION, dayKey, emptyDay } from './score'
import type { Usage } from './score'
import { portalFiles } from './visuals'
import { syntheticCopias, syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'
import { calculaGlobal } from './global'

const NOW = Date.parse('2026-12-30T18:00:00Z')
const DAY = 86_400_000
const dia = (back: number) => dayKey(NOW - back * DAY)
const larga = (n: number): Historia => { let h = historiaVacia(); for (let k = n - 1; k >= 0; k--) h = agrega(h, dia(k), { n: 100 - (k % 100), 'm:criterios': 37 }); return h }

test('a figure is read back as it was written; a day without it is a gap, never a zero', () => {
  let h = agrega(historiaVacia(), dia(2), { n: 61, 'm:criterios': 37 })
  h = agrega(h, dia(1), { n: 0 })
  h = agrega(h, dia(0), { n: 63, 'm:criterios': 41 })
  expect(serieDe(h, 'n')).toEqual([61, 0, 63])
  expect(serieDe(h, 'm:criterios')).toEqual([3.7, null, 4.1])
  expect(serieDe(h, 'c:valor')).toEqual([null, null, null])
  expect(enDia(h.d, serieDe(h, 'm:criterios'), dia(1))).toBe(3.7)
  expect(enDia(h.d, serieDe(h, 'n'), dia(9))).toBeNull()
  // The same day again replaces its point.
  expect(serieDe(agrega(h, dia(0), { n: 70 }), 'n')).toEqual([61, 0, 70])
})

test('two years: a point per day for 60 days, one per week before, and the first day on record never leaves', () => {
  const h = larga(700)
  expect(h.d[0]).toBe(dia(699))
  expect(h.d.filter(d => d >= dia(60)).length).toBe(61)
  expect(h.d.length).toBeLessThan(160)
  const corta = aclara(h)
  expect(corta.d.length).toBeLessThanOrEqual(PUNTOS_SOBRE)
  expect([corta.d[0], corta.d[corta.d.length - 1]]).toEqual([dia(699), dia(0)])
})

test('100x receives the scores over time, never the dimensions, the areas nor the DNA', () => {
  const h = deDias({ [dia(1)]: { n: 5, r: 6, 'c:valor': 7, 'C:valor': 8, 'm:criterios': 9, 'o:ventas': 1, 'e:ventas': 2, a: 3, i: 4 } })
  expect(Object.keys(soloPuntajes(h).s).sort()).toEqual(['c:valor', 'n', 'r'])
})

test('a history from outside is checked: days out of order, wrong lengths and unknown keys do not enter', () => {
  const buena = larga(3)
  expect(parseHistoria(JSON.parse(JSON.stringify(buena)))).toMatchObject({ d: buena.d, s: buena.s })
  expect(parseHistoria({ ...buena, d: [...buena.d].reverse() })).toBeNull()
  expect(parseHistoria({ ...buena, d: ['<b>', '<c>', '<d>'] })).toBeNull()
  expect(parseHistoria({ ...buena, s: { n: '01', '__proto__x': '010101', 'c:<b>': '010101', r: '01"<01' } })?.s).toEqual({})
  for (const raw of [null, 'x', {}, { d: [], s: {} }]) expect(parseHistoria(raw)).toBeNull()
})

test('the past days are read again as each one closed: nothing later weighs in them, and a second reading keeps what cannot be read again', () => {
  const usage: Usage = Object.fromEntries(Array.from({ length: 30 }, (_, k) => [dia(k), { ...emptyDay(NOW), prompts: k > 15 ? 4 : 40, sessions: 2, tokens: 90_000, files: 6, tools: { Read: 5, ...(k < 5 ? { Agent: 3, Skill: 2 } : {}) } }]))
  const h = reconstruye(usage, {}, emptyTalent(), {} as never, NOW)
  expect(h.d[h.d.length - 1]).toBe(dia(1))
  const corte = dia(16)
  const solos = Object.fromEntries(Object.entries(usage).filter(([k]) => k <= corte))
  const visto = reconstruye(solos, {}, emptyTalent(), {} as never, NOW)
  expect(serieDe(h, 'n').slice(0, visto.d.length)).toEqual(serieDe(visto, 'n'))
  const conExperto = agrega(h, dia(1), { n: 9, 'e:ventas': 44 })
  const otra = junta(conExperto, deDias({ [dia(1)]: { n: 20 } }), true)
  expect([serieDe(otra, 'n').pop(), serieDe(otra, 'e:ventas').pop()]).toEqual([20, 44])
  expect(serieDe(junta(conExperto, deDias({ [dia(1)]: { n: 20 } }), false), 'n').pop()).toBe(9)
})

test('use cut at the 60-day limit: the line starts where a day has its 30 days whole, never with a false rise', () => {
  const igual = (n: number): Usage => Object.fromEntries(Array.from({ length: n }, (_, k) => [dia(k), { ...emptyDay(NOW), prompts: 30, sessions: 2, tokens: 90_000, files: 6, tools: { Read: 5 } }]))
  const h = reconstruye(igual(61), {}, emptyTalent(), {} as never, NOW)
  expect(h.d[0]).toBe(dia(30))
  // The same work every day is a flat line.
  expect(new Set(serieDe(h, 'm:adopcion')).size).toBe(1)
  // Who began 40 days ago has everything: from the first day.
  expect(reconstruye(igual(40), {}, emptyTalent(), {} as never, NOW).d[0]).toBe(dia(39))
})

test('the same point is not written twice; a change of scale is marked', () => {
  const h = agrega(historiaVacia(), dia(0), { n: 50 })
  expect(mismo(h, dia(0), { n: 50 })).toBe(true)
  expect(mismo(h, dia(0), { n: 51 })).toBe(false)
  expect(agrega({ ...h, v: '0.1' }, dia(-1), { n: 52 })).toMatchObject({ v: SCALE_VERSION, x: [dia(-1)] })
})

test('the mean of several people counts, on each day, only who already had a figure', () => {
  const m = mediaDe([deDias({ [dia(3)]: { n: 10, 'm:criterios': 20 }, [dia(1)]: { n: 30, 'm:criterios': 20 } }), deDias({ [dia(2)]: { n: 50, 'm:criterios': 40 } })])
  expect(m?.d).toEqual([dia(3), dia(2), dia(1)])
  expect(serieDe(m, 'n')).toEqual([10, 30, 40])
  expect(serieDe(m, 'm:criterios')).toEqual([2, 3, 3])
  expect(mediaDe([])).toBeNull()
})

test('every chart keeps its place and carries its own selector, in both languages; the person\'s history travels in the page', () => {
  const team = syntheticTeam(6, true)
  team.personas = team.personas.map((p, k) => (k === 0 ? { ...p, yo: true, historia: larga(5) } : { ...p, yo: false }))
  const page = portalFiles(syntheticProfile(team), team, syntheticTalent())[0]?.content ?? ''
  for (const id of ['herramienta', 'estructura', 'sistema', 'valor', 'adn', 'tabla', 'equipo', 'campana']) expect(page).toContain(`data-evo="${id}"`)
  // Always in its place (nothing appears later and pushes what is beside it), and off until the page finds two days on record.
  expect(evoSwitch('adn')).not.toContain('hidden')
  expect(evoSwitch('adn')).toMatch(/data-e="1" aria-disabled="true"/)
  expect(page).toContain(`"d":["${dia(4)}"`)
  expect(page).toContain('Evolución')
})

test('100x: the line of a person and of an organization reaches the page, from the copies the server hands over', () => {
  const hoy = '2026-12-30'
  // As the server answers: the latest copy and one a month old, at most.
  const g = calculaGlobal(syntheticCopias(hoy, [['Acme', 4]]), hoy)
  expect(g.organizaciones[0]?.historia?.d.length).toBe(2)
  const p = g.organizaciones[0]?.personas.find(x => x.activa)
  expect(serieDe(p?.historia, 'n').pop()).toBe(p?.puntaje)
  const paginas = (global: typeof g) => portalFiles(syntheticProfile(null), null, null, 'x', 1, null, global).map(f => f.content).join('')
  const veces = (text: string) => (text.match(/"historia":\{"v"/g) ?? []).length
  expect(veces(paginas(g))).toBe(5)
  // With one copy per person there is no line, and the page draws no selector over nothing.
  const una = calculaGlobal(syntheticCopias(hoy, [['Acme', 4]]).filter(c => c.dia > '2026-12-01'), hoy)
  expect(veces(paginas(una))).toBe(0)
  // Once a person sends with this version, their one copy brings the whole line.
  const larga24 = deDias(Object.fromEntries(Array.from({ length: 24 }, (_, k) => [dia(k * 5 + 1), { n: 40 + k, r: 50, 'c:valor': 30 }])))
  const conLinea = calculaGlobal(syntheticCopias(hoy, [['Acme', 1]]).filter(c => c.dia > '2026-12-01').map(c => ({ ...c, historia: larga24 })), hoy)
  expect(conLinea.organizaciones[0]?.personas[0]?.historia?.d.length).toBe(25)
})

test('the past the server keeps: whole days before this computer\'s first one, then only the Expertise; nothing on record is replaced', () => {
  const mia = deDias({ [dia(3)]: { n: 40, 'o:ventas': 100 }, [dia(1)]: { n: 50, 'e:ventas': 70 } })
  const vieja = deDias({ [dia(9)]: { n: 20, 'e:ventas': 10 }, [dia(2)]: { n: 99, 'e:ventas': 30 }, [dia(1)]: { n: 99, 'e:ventas': 99 }, [dia(-3)]: { n: 99 } })
  const h = completa(mia, vieja)
  expect(h?.d).toEqual([dia(9), dia(3), dia(2), dia(1)])
  expect(serieDe(h, 'n')).toEqual([20, 40, null, 50])
  expect(serieDe(h, 'e:ventas')).toEqual([10, null, 30, 70])
  expect(completa(null, vieja)).toBe(vieja)
  expect(completa(mia, undefined)).toBe(mia)
})

test('areas all in zero are an install that read nothing: no point, so the last known figure stays', () => {
  const medido = { score: 5, categories: {}, metrics: [], potential: null } as never
  const areas = (o: number, e: number) => ({ v: 'r4.b4', listo: true, perfil: 'generalista', fuertes: [], a: { ventas: [o, e], growth: [0, 0] }, s: { revops: [o, e] }, frases: 9 }) as never
  expect(puntoDe(medido, null, areas(0, 0))).toEqual({ n: 5 })
  expect(puntoDe(medido, null, areas(0, 40))).toEqual({ n: 5, 'e:ventas': 40, 'e:growth': 0, 'E:revops': 40 })
})
