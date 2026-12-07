import { expect, test } from 'claude-code/testing'
import { b64u, parseLlave, personaK } from './cripto'
import { personaOf } from './hash'
import { enmascara, parseVisores, personasVisores } from './visores'

// 0.10 (D21): the viewers' list. Every key is made for the test.
const K = `k1.${b64u(new Uint8Array(32).fill(5))}`

test('emails are masked to the first letter of each part and the domain ending', () => {
  expect(enmascara('Ana.Perez@Acme.com')).toBe('a•••@a•••.com')
  expect(enmascara(' x@y.co.mx ')).toBe('x•••@y•••.mx')
})

test('parsing: no argument is the count, `ninguno` empties, emails split on spaces, commas and semicolons, once each, lowercase', () => {
  expect(parseVisores('  ')).toEqual({ modo: 'cuenta' })
  expect(parseVisores('ninguno')).toEqual({ modo: 'borra' })
  expect(parseVisores('None')).toEqual({ modo: 'borra' })
  expect(parseVisores('A@x.com, b@x.com;"A@X.com" <c@x.com>')).toEqual({ modo: 'fija', correos: ['a@x.com', 'b@x.com', 'c@x.com'], invalidos: [] })
})

test('parsing: a word that is not an email is reported masked and nothing is sent', () => {
  const parsed = parseVisores('ok@x.com mal@sinpunto nada')
  expect(parsed.modo).toBe('fija')
  if (parsed.modo !== 'fija') return
  expect(parsed.correos).toEqual(['ok@x.com'])
  expect(parsed.invalidos).toEqual(['m•••@s•••', 'n•••@x•••.x'])
})

test('persona_k of an email is the one the client computes for the person: lowercase and trimmed, sorted, no repeats', () => {
  const llave = parseLlave(K)!
  const list = personasVisores(llave, ['Rosa@x.com', 'rosa@x.com', 'luis@x.com'])
  expect(list.length).toBe(2)
  expect(list).toEqual([...list].sort())
  expect(list).toContain(personaK(llave, personaOf('rosa@x.com')))
  expect(list.every(persona => /^[0-9a-f]{64}$/.test(persona))).toBe(true)
  // Another organization key gives other values: nothing comparable between companies.
  const otra = personasVisores(parseLlave(`k1.${b64u(new Uint8Array(32).fill(6))}`)!, ['rosa@x.com'])
  expect(list).not.toContain(otra[0])
})
