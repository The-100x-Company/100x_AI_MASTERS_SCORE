import { expect, test } from 'claude-code/testing'
import { EVO_CSS, evoSwitch, EVO_JS } from './evolucion'
import { capas } from './pila'
import type { Linea } from './pila'

const D = ['2026-12-01', '2026-12-10', '2026-12-20']
const gente = (series: Record<string, (number | null)[]>, d = D): Linea => ({ d, get: clave => series[clave] ?? d.map(() => null) })
const redondo = (v: (number | null)[]) => v.map(x => (x === null ? null : Math.round(x * 1000) / 1000))

test('the top edge is the figure already shown; each band is its part, by weight', () => {
  const p = gente({ 'c:a': [50, 60, 80], 'c:b': [20, null, 40], n: [38, 44, 64] })
  const s = capas([p], D, ['c:a', 'c:b'], { tope: 'n', pesos: [0.6, 0.4] })
  expect(redondo(s.top)).toEqual([38, 44, 64])
  expect(redondo(s.v[2] as number[])).toEqual([48, 16])
  // A gap keeps the last figure known.
  expect(s.raw[1]).toEqual([60, 20])
})

test('a dimension counts from its lowest level: level 1 takes no room', () => {
  const s = capas([gente({ 'm:a': [1, 1, 3], 'm:b': [1, 3, 3], 'c:x': [0, 25, 50] })], D, ['m:a', 'm:b'], { tope: 'c:x', resta: 1 })
  expect(s.v.map(v => redondo(v as number[]))).toEqual([[0, 0], [0, 25], [25, 25]])
})

test('Ocupación is always the whole work: rounded parts add up to 100; a team adds one per person, and nothing measured is no person', () => {
  const p = gente({ 'o:a': [33, 50, 70], 'o:b': [33, 25, 20], 'o:c': [33, 24, 12] })
  expect(redondo(capas([p], D, ['o:a', 'o:b', 'o:c'], { tope: 100 }).top)).toEqual([100, 100, 100])
  const tarde = gente({ 'o:a': [0, null, 40], 'o:b': [0, null, 60], 'o:c': [0, null, 0] })
  const equipo = capas([p, tarde, gente({})], D, ['o:a', 'o:b', 'o:c'], { tope: 1, suma: true })
  expect(redondo(equipo.top)).toEqual([1, 1, 2])
  expect(equipo.n).toEqual([1, 1, 2])
})

test('inside an area, its subareas add up to that area\'s part, also when they round to zero', () => {
  const s = capas([gente({ 'o:a': [25, 50, 1], 'o:b': [75, 50, 99], 'O:x': [10, 30, 0], 'O:y': [15, 20, 0] })], D, ['O:x', 'O:y'], { tope: 100, grupo: ['o:a', 'o:b'], cual: 'o:a' })
  expect(redondo(s.top)).toEqual([25, 50, 1])
  expect(redondo(s.v[1] as number[])).toEqual([30, 20])
  expect(redondo(s.v[2] as number[])).toEqual([0.5, 0.5])
})

test('Expertise is the points of every area added up, past 100, and of every person of a team; a day with no figure is a gap, never a zero', () => {
  const s = capas([gente({ 'e:a': [null, null, 80], 'e:b': [null, null, 40] })], D, ['e:a', 'e:b'], { tope: 'suma' })
  expect(s.top).toEqual([null, null, 120])
  const dos = [gente({ 'e:a': [10, 20, 80] }), gente({ 'e:a': [null, 40, 50] })]
  expect(capas(dos, D, ['e:a'], { tope: 'suma', suma: true }).top).toEqual([10, 60, 130])
  expect(s.raw[2]).toEqual([80, 40])
})

test('several people: the mean of each one\'s stack, from the day each one begins', () => {
  const s = capas([gente({ 'c:a': [40, 40, 40], n: [40, 40, 40] }), gente({ 'c:a': [80, 80], n: [80, 80] }, D.slice(1))], D, ['c:a'], { tope: 'n' })
  expect(redondo(s.top)).toEqual([40, 60, 60])
})

test('a mean starts when half of the people have a figure: one early arrival is not the team', () => {
  const uno = (desde: number, v: number) => gente({ n: D.map((_, i) => (i >= desde ? v : null)) })
  const equipo = [uno(0, 90), uno(1, 30), uno(2, 30), uno(2, 30)]
  expect(capas(equipo, D, ['n'], { tope: 'n' }).top).toEqual([null, 60, 45])
  // Added up, everybody counts from their first day.
  expect(capas(equipo, D, ['n'], { tope: 1, suma: true }).top).toEqual([1, 2, 4])
})

test('the evolution lies over a box that keeps its place; the real level is one line over the bands', () => {
  expect(EVO_CSS).toContain('.evo{position:absolute;inset:0')
  for (const oculta of ['.viz.ev>.spot{display', '.ar-list{display', '.g-paint{display', '.ar-tools{display']) expect(EVO_CSS.includes(oculta)).toBe(false)
  expect(EVO_JS).not.toContain('minHeight')
  expect(EVO_JS).not.toContain('pl-l')
  expect(EVO_JS).toContain('class="lr"')
})

test('the page gets the same calculation and keeps the opened area in its address', () => {
  expect(EVO_JS).toContain('const capas = function capas(')
  expect(EVO_JS).not.toContain('evoLine')
  expect(evoSwitch('areas')).toContain('data-evo="areas"')
  // A click on a band writes the area it opens beside the chart's name.
  expect(EVO_JS).toContain("id + (EVO.get(id) ? '.' + EVO.get(id) : '')")
  expect(EVO_JS).toContain('/[?&]evo=([a-z0-9_.,]*)/')
})
