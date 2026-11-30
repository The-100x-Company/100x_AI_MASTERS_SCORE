import { expect, test } from 'claude-code/testing'
import { AREAS, AREA_BASELINE } from './areas'
import { BASE_ANCHA, BASE_MIN, GENERALISTA_MIN, PILAR_MIN, diccionarioPerfil, etiquetaPerfil, nivelesDe, perfilDe } from './perfil'
import type { DiccionarioPerfil } from './perfil'
import type { AreasPayload } from '../types'

const PERFIL_ES = diccionarioPerfil('es')

test('the cuts are the documented ones', () => {
  expect([PILAR_MIN, BASE_MIN, BASE_ANCHA, GENERALISTA_MIN]).toEqual([3, 2, 2, 3])
})

test('one pillar and no broad base is an I', () => {
  expect(perfilDe({ finanzas: 4 })).toEqual({ forma: 'I', areas: ['finanzas'] })
  // One base area is not a broad base; low areas do not count.
  expect(perfilDe({ finanzas: 3, ventas: 2, growth: 1, rd: 1 })).toEqual({ forma: 'I', areas: ['finanzas'] })
  expect(etiquetaPerfil(perfilDe({ finanzas: 4 }), PERFIL_ES)).toBe('Especialista en Finanzas')
})

test('one pillar with a broad base is a T with the pillar and the best base', () => {
  const found = perfilDe({ ventas: 3, ingenieria: 2, operaciones: 2, talento: 1 }, { ingenieria: 40, operaciones: 50 })
  expect(found).toEqual({ forma: 'T', areas: ['ventas', 'operaciones'] })
  expect(etiquetaPerfil(found, PERFIL_ES)).toBe('T: Ventas + Operaciones')
})

test('two pillars are a Pi, three or more a comb', () => {
  expect(perfilDe({ ventas: 3, ingenieria: 5, talento: 1 })).toEqual({ forma: 'Pi', areas: ['ingenieria', 'ventas'] })
  expect(etiquetaPerfil(perfilDe({ ventas: 3, ingenieria: 5 }), PERFIL_ES)).toBe('Pi: Ingeniería + Ventas')
  const comb = perfilDe({ growth: 3, ventas: 4, finanzas: 3, rd: 2 })
  expect(comb).toEqual({ forma: 'Peine', areas: ['ventas', 'growth', 'finanzas'] })
  expect(etiquetaPerfil(comb, PERFIL_ES)).toBe('Peine: Ventas + Growth + Finanzas')
  // A pillar's own base does not matter once there are two or more pillars.
  expect(perfilDe({ ventas: 3, growth: 3, rd: 2, talento: 2 }).forma).toBe('Pi')
})

test('no pillar: several middle areas make a generalist, fewer have no shape', () => {
  expect(perfilDe({ ventas: 2, growth: 2, rd: 2 })).toEqual({ forma: 'Generalista', areas: ['growth', 'ventas', 'rd'] })
  expect(etiquetaPerfil(perfilDe({ ventas: 2, growth: 2, rd: 2 }), PERFIL_ES)).toBe('Generalista')
  expect(perfilDe({ ventas: 2, growth: 2 })).toEqual({ forma: null, areas: [] })
  expect(perfilDe({ ventas: 1, growth: 1, rd: 1, finanzas: 1 })).toEqual({ forma: null, areas: [] })
})

test('without evidence there is no shape and the label is the dash', () => {
  expect(perfilDe({})).toEqual({ forma: null, areas: [] })
  expect(perfilDe({ ventas: 0 })).toEqual({ forma: null, areas: [] })
  expect(etiquetaPerfil(null, PERFIL_ES)).toBe('—')
  expect(etiquetaPerfil({ forma: null, areas: [] }, PERFIL_ES)).toBe('—')
})

test('the edges: level 3 is a pillar and 2 is not; ties break by the finer score, then by the order of the areas; garbage is level 0', () => {
  expect(perfilDe({ ventas: 2.9 }).forma).toBe(null)
  expect(perfilDe({ ventas: 3 }).forma).toBe('I')
  expect(perfilDe({ growth: 3, ventas: 3 }, { ventas: 70, growth: 60 }).areas).toEqual(['ventas', 'growth'])
  expect(perfilDe({ growth: 3, ventas: 3 }).areas).toEqual(['growth', 'ventas'])
  expect(perfilDe({ ventas: 9, growth: Number.NaN, rd: -3 })).toEqual({ forma: 'I', areas: ['ventas'] })
})

test('a dictionary of another language builds its own label with no Spanish in the logic', () => {
  const en: DiccionarioPerfil = { areas: { finanzas: 'Finance', ventas: 'Sales' }, formas: { I: 'Specialist in {areas}', T: 'T: {areas}', Pi: 'Pi: {areas}', Peine: 'Comb: {areas}', Generalista: 'Generalist' }, union: ' & ', sin: 'n/a' }
  expect(etiquetaPerfil({ forma: 'Pi', areas: ['finanzas', 'ventas'] }, en)).toBe('Pi: Finance & Sales')
  expect(etiquetaPerfil({ forma: 'I', areas: ['finanzas'] }, en)).toBe('Specialist in Finance')
  expect(etiquetaPerfil({ forma: null, areas: [] }, en)).toBe('n/a')
  // An area without a name shows its id instead of failing.
  expect(etiquetaPerfil({ forma: 'I', areas: ['rd'] }, en)).toBe('Specialist in rd')
})

test('levels come from the Expertise of the sent payload, with the bands in force, and the doctoral mark is a fifth level', () => {
  const pair = (apto: number): [number, number] => [0, apto]
  const payload = (listo: boolean): AreasPayload => ({ v: 'r3.b3', listo, perfil: 'especialista', fuertes: [], a: { finanzas: pair(96), ventas: pair(60), growth: pair(40), rd: pair(10), talento: pair(2) }, s: {}, frases: 100 })
  const { niveles, puntajes } = nivelesDe(payload(true))
  const bands = AREA_BASELINE.bands
  expect(niveles.finanzas).toBe(5)
  expect(niveles.ventas).toBe(bands.findIndex(([lo, hi], i) => 60 >= lo && (60 < hi || i === 4)))
  expect(niveles.talento).toBe(0)
  expect(puntajes.finanzas).toBe(96)
  expect(Object.keys(niveles).length).toBe(5)
  // Not ready: nothing, so no shape.
  expect(nivelesDe(payload(false)).niveles).toEqual({})
  expect(nivelesDe(null).niveles).toEqual({})
  expect(perfilDe(niveles, puntajes).forma).not.toBe(null)
  // Every area is known to the dictionary.
  for (const area of AREAS) expect(PERFIL_ES.areas[area.id]).toBe(area.short)
})
