import { expect, test } from 'claude-code/testing'
import { b64u } from './cripto'
import { abreOtros, abreResumen, aadResumen, codigoDe, combinaGrupo, generaEnlace, grupoDe, parseCodigo, sellaResumen } from './enlace'
import type { Resumen } from './enlace'
import { mejorTexto, sumaDiasTexto, sumaUso } from './combinado'
import { SCALE_VERSION, buildProfile, emptyDay } from './score'
import type { DayText, TextLevel, Usage } from './score'
import { almacenDe, conEnlace, conLlave, conOculto, enlaceDe } from './llaves'
import { cleanPromptText } from './prompt-text'

// The account link: the key P, its code, the group id, the sealed summaries and the combined profile. Every key is made for the test.
const SEMILLA = { k: new Uint8Array(32).fill(7), persona: 'a'.repeat(64), instalacion: 'install-1', azar: Array.from({ length: 48 }, (_, i) => i / 48), hora: 1_700_000_000_000 }
const P = generaEnlace(SEMILLA)
const GRUPO = grupoDe(P)
const E1 = '00000000-0000-4000-8000-0000000000e1'
const E2 = '00000000-0000-4000-8000-0000000000e2'
const P1 = '1'.repeat(64)
const P2 = '2'.repeat(64)
const NOW = Date.parse('2026-12-07T18:00:00Z')
const DIAS = [0, 1, 2, 3, 4, 5, 6, 7].map(d => new Date(NOW - d * 86_400_000 - 6 * 3_600_000).toISOString().slice(0, 10))

const day = (extra: Partial<ReturnType<typeof emptyDay>>) => ({ ...emptyDay(NOW), ...extra })
const uso1 = (): Usage => Object.fromEntries(DIAS.map(key => [key, day({ prompts: 6, sessions: 1, quick: 2, gaps: 4, tokens: 20_000, files: 1, first: NOW - 9 * 3_600_000, last: NOW - 7 * 3_600_000, tools: { Read: 3, Skill: 1 } })]))
const uso2 = (): Usage => Object.fromEntries(DIAS.map(key => [key, day({ prompts: 14, sessions: 2, quick: 6, gaps: 10, tokens: 80_000, files: 5, plans: 2, auto: 1, first: NOW - 6 * 3_600_000, last: NOW - 2 * 3_600_000, tools: { Read: 5, Agent: 2, 'mcp:bitrix': 3 } })]))
const nivel = (level: number): TextLevel => ({ level, evaluator: 'haiku', model: 'haiku', at: '', v: SCALE_VERSION })
const texto1 = (): Record<string, TextLevel> => ({ criterios: nivel(2), contexto: nivel(4) })
const texto2 = (): Record<string, TextLevel> => ({ criterios: nivel(4), contexto: nivel(3), objetivo: nivel(5) })
const dayText1 = (): DayText => Object.fromEntries(DIAS.map(key => [key, { criterios: { sum: 4, n: 2, v: SCALE_VERSION } }]))
const dayText2 = (): DayText => Object.fromEntries(DIAS.map(key => [key, { criterios: { sum: 9, n: 3, v: SCALE_VERSION } }]))
const resumen1 = (): Resumen => ({ uso: uso1(), texto: texto1(), dayText: dayText1() })
const resumen2 = (): Resumen => ({ uso: uso2(), texto: texto2(), dayText: dayText2() })

test('the code is e1. plus 43 characters; it parses back to P, with quotes around it too; anything else does not parse', () => {
  expect(P.length).toBe(32)
  const code = codigoDe(P)
  expect(code).toMatch(/^e1\.[A-Za-z0-9_-]{43}$/)
  expect(parseCodigo(code)).toEqual(P)
  expect(parseCodigo(`  "${code}" `)).toEqual(P)
  expect(parseCodigo(`\`${code}\``)).toEqual(P)
  expect(parseCodigo(undefined)).toBeNull()
  expect(parseCodigo('')).toBeNull()
  expect(parseCodigo(code.slice(0, -1))).toBeNull()
  expect(parseCodigo(`${code}A`)).toBeNull()
  expect(parseCodigo(`k1.${b64u(new Uint8Array(32))}`)).toBeNull()
  expect(parseCodigo(`e1.${'*'.repeat(43)}`)).toBeNull()
})

test('P depends on every source: the key bytes, the person, the install, the draws and the clock; the group id is derived from P alone', () => {
  expect(generaEnlace(SEMILLA)).toEqual(P)
  const other = (change: Partial<typeof SEMILLA>) => generaEnlace({ ...SEMILLA, ...change })
  expect(other({ k: new Uint8Array(32).fill(8) })).not.toEqual(P)
  expect(other({ k: null })).not.toEqual(P)
  expect(other({ persona: 'b'.repeat(64) })).not.toEqual(P)
  expect(other({ instalacion: 'install-2' })).not.toEqual(P)
  expect(other({ azar: SEMILLA.azar.map(n => Number(n) + 0.001) })).not.toEqual(P)
  expect(other({ hora: SEMILLA.hora + 1 })).not.toEqual(P)
})

test('the group id is deterministic, 32 hex characters, differs per P and does not contain P', () => {
  expect(grupoDe(P)).toBe(GRUPO)
  expect(GRUPO).toMatch(/^[0-9a-f]{32}$/)
  expect(grupoDe(generaEnlace({ ...SEMILLA, hora: 1 }))).not.toBe(GRUPO)
  expect(GRUPO).not.toContain(b64u(P))
})

test('a summary seals under P and opens only with P, the group, the organization and the person it was sealed for', () => {
  const sobre = sellaResumen(P, GRUPO, E1, P1, resumen1())
  expect(sobre).toMatch(/^s1\.e1\./)
  // Same input, same envelope.
  expect(sellaResumen(P, GRUPO, E1, P1, resumen1())).toBe(sobre)
  const opened = abreResumen(P, GRUPO, E1, P1, sobre)
  expect(opened?.uso[DIAS[0] as string]?.prompts).toBe(6)
  expect(opened?.texto.criterios?.level).toBe(2)
  expect(opened?.dayText[DIAS[0] as string]?.criterios?.n).toBe(2)
  // A wrong AAD (group, organization or person) does not open; neither does another P.
  expect(aadResumen(GRUPO, E1, P1)).toBe(`${GRUPO}|${E1}|${P1}|resumen`)
  expect(abreResumen(P, '0'.repeat(32), E1, P1, sobre)).toBeNull()
  expect(abreResumen(P, GRUPO, E2, P1, sobre)).toBeNull()
  expect(abreResumen(P, GRUPO, E1, P2, sobre)).toBeNull()
  expect(abreResumen(generaEnlace({ ...SEMILLA, hora: 2 }), GRUPO, E1, P1, sobre)).toBeNull()
  // Not an envelope.
  expect(abreResumen(P, GRUPO, E1, P1, 'x')).toBeNull()
  expect(abreResumen(P, GRUPO, E1, P1, null)).toBeNull()
})

test('the sealed summary carries no email hash and no name: only usage, text levels and day readings', () => {
  const sobre = sellaResumen(P, GRUPO, E1, P1, resumen1())
  const opened = abreResumen(P, GRUPO, E1, P1, sobre) as unknown as Record<string, unknown>
  expect(Object.keys(opened).sort()).toEqual(['dayText', 'texto', 'uso'])
})

test('the other accounts open; this one is not read back; one that does not open is left out', () => {
  const respuesta = {
    grupo: GRUPO,
    max: 2,
    cuentas: [
      { empresa: E1, persona: P1, yo: true, dia: DIAS[0], sobre: sellaResumen(P, GRUPO, E1, P1, resumen1()) },
      { empresa: E2, persona: P2, yo: false, dia: DIAS[0], sobre: sellaResumen(P, GRUPO, E2, P2, resumen2()) },
      { empresa: E2, persona: '3'.repeat(64), yo: false, dia: DIAS[0], sobre: sellaResumen(generaEnlace({ ...SEMILLA, hora: 3 }), GRUPO, E2, '3'.repeat(64), resumen2()) },
      { empresa: E2, persona: '4'.repeat(64), yo: false, dia: DIAS[0], sobre: null },
    ],
  }
  const others = abreOtros(P, GRUPO, respuesta)
  expect(others.length).toBe(1)
  expect(others[0]?.uso[DIAS[0] as string]?.prompts).toBe(14)
  expect(abreOtros(P, GRUPO, {})).toEqual([])
})

test('the combined profile of two accounts is the rule of §6: usage added per day, the best text level, the same buildProfile', () => {
  const a = resumen1()
  const b = resumen2()
  const got = combinaGrupo(a, [b], NOW)
  const built = buildProfile('', sumaUso([a.uso, b.uso]), sumaDiasTexto([a.dayText, b.dayText]), mejorTexto([a.texto, b.texto]), [], '', NOW)
  expect(got).toMatchObject({ puntaje: built.score, nivel: built.tier, categorias: built.categories, cuentas: 2 })
  // It is neither of the two alone: the combined score is not the first account's.
  expect(got?.puntaje).not.toBe(buildProfile('', a.uso, a.dayText, a.texto, [], '', NOW).score)
  // The order of the accounts does not change the result.
  expect(combinaGrupo(b, [a], NOW)).toMatchObject({ puntaje: built.score, cuentas: 2 })
  // With fewer than two summaries there is no combined profile.
  expect(combinaGrupo(a, [], NOW)).toBeNull()
})

test('the key file keeps the link key and its flag next to the keys; a new company key does not drop them; forgetting takes both', () => {
  const code = codigoDe(P)
  const k = `k1.${b64u(new Uint8Array(32).fill(1))}`
  let file = almacenDe({ 'org-a': { X100_SCORE_KEY: k } })
  expect(enlaceDe(file, 'org-a')).toEqual({ codigo: null, oculto: false })
  file = conEnlace(file, 'org-a', code)
  expect(enlaceDe(file, 'org-a')).toEqual({ codigo: code, oculto: false })
  // Read back from disk text.
  expect(enlaceDe(almacenDe(JSON.stringify(file)), 'org-a')).toEqual({ codigo: code, oculto: false })
  // Hidden flag: only with a link key; it survives a new key and a new code.
  expect(conOculto(file, 'org-b', true)).toBeNull()
  file = conOculto(file, 'org-a', true) as typeof file
  expect(enlaceDe(file, 'org-a').oculto).toBe(true)
  file = conLlave(file, 'org-a', `k2.${b64u(new Uint8Array(32).fill(2))}`).almacen
  expect(enlaceDe(file, 'org-a')).toEqual({ codigo: code, oculto: true })
  file = conEnlace(file, 'org-a', codigoDe(generaEnlace({ ...SEMILLA, hora: 5 })))
  expect(enlaceDe(file, 'org-a').oculto).toBe(true)
  file = conOculto(file, 'org-a', false) as typeof file
  expect(enlaceDe(file, 'org-a').oculto).toBe(false)
  // Forgetting: no key, no flag; the company key stays.
  file = conOculto(file, 'org-a', true) as typeof file
  file = conEnlace(file, 'org-a', null)
  expect(enlaceDe(file, 'org-a')).toEqual({ codigo: null, oculto: false })
  expect(file['org-a']).toMatchObject({ X100_SCORE_KEY: `k2.${b64u(new Uint8Array(32).fill(2))}`, X100_SCORE_KEY_PREV: k })
  // An entry that held only the link key goes away with it.
  expect(conEnlace(conEnlace({}, 'org-c', code), 'org-c', null)).toEqual({})
  // A code that is not one is not read.
  expect(enlaceDe(almacenDe({ 'org-a': { enlace: 'e1.corto' } }), 'org-a').codigo).toBeNull()
})

test('the scrubber masks link codes in a prompt and drops the /masters-enlazar line, like the key command', () => {
  const code = codigoDe(P)
  expect(cleanPromptText(`mi código es ${code} gracias`)).toBe('mi código es [enlace] gracias')
  expect(cleanPromptText(`/masters-enlazar ${code}`)).toBe('')
  expect(cleanPromptText('  /masters-enlazar')).toBe('')
  expect(cleanPromptText('/masters-enlazar salir')).toBe('')
  expect(cleanPromptText(`/masters-llave k1.${b64u(new Uint8Array(32))}`)).toBe('')
  expect(cleanPromptText('explica /masters-enlazarx')).toBe('explica /masters-enlazarx')
})
