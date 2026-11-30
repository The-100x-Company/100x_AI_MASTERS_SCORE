import { expect, test } from 'claude-code/testing'
import { b64u, parseLlave, publicaDe } from './cripto'
import type { Llave } from './cripto'
import { abreCombinado, armaSobre, clavePublica } from './sobres'
import type { Contexto, Entrada } from './sobres'
import { SCALE_VERSION, buildProfile, emptyDay } from './score'
import type { DayText, TextLevel, Usage } from './score'
import { calculaCombinados, combina, mejorTexto, sumaDiasTexto, sumaUso } from './combinado'
import type { RespuestaAportes } from './combinado'

// Keys made for the test: one company key per account, 100x's pair. No real key is in the repo.
const K1: Llave = parseLlave(`k1.${b64u(new Uint8Array(32).fill(11))}`)!
const K2: Llave = parseLlave(`k1.${b64u(new Uint8Array(32).fill(22))}`)!
const PRIVATE = new Uint8Array(32).fill(99)
const E1 = '00000000-0000-4000-8000-0000000000e1'
const E2 = '00000000-0000-4000-8000-0000000000e2'
const P1 = '1'.repeat(64)
const P2 = '2'.repeat(64)
const NOW = Date.parse('2026-11-29T18:00:00Z')
const DIAS = [0, 1, 2, 3, 4, 5, 6, 7].map(d => new Date(NOW - d * 86_400_000 - 6 * 3_600_000).toISOString().slice(0, 10))

const day = (extra: Partial<ReturnType<typeof emptyDay>>) => ({ ...emptyDay(NOW), ...extra })
// Account 1 works in the morning with few prompts; account 2 in the afternoon with many and other tools.
const uso1 = (): Usage => Object.fromEntries(DIAS.map(key => [key, day({ prompts: 6, sessions: 1, quick: 2, gaps: 4, tokens: 20_000, files: 1, plans: 0, first: NOW - 9 * 3_600_000, last: NOW - 7 * 3_600_000, tools: { Read: 3, Skill: 1 } })]))
const uso2 = (): Usage => Object.fromEntries(DIAS.map(key => [key, day({ prompts: 14, sessions: 2, quick: 6, gaps: 10, tokens: 80_000, files: 5, plans: 2, auto: 1, first: NOW - 6 * 3_600_000, last: NOW - 2 * 3_600_000, tools: { Read: 5, Agent: 2, 'mcp:bitrix': 3 } })]))
const nivel = (level: number): TextLevel => ({ level, evaluator: 'haiku', model: 'haiku', at: '', v: SCALE_VERSION })
const texto1 = (): Record<string, TextLevel> => ({ criterios: nivel(2), contexto: nivel(4) })
const texto2 = (): Record<string, TextLevel> => ({ criterios: nivel(4), contexto: nivel(3), objetivo: nivel(5) })
const dayText1 = (): DayText => Object.fromEntries(DIAS.map(key => [key, { criterios: { sum: 4, n: 2, v: SCALE_VERSION } }]))
const dayText2 = (): DayText => Object.fromEntries(DIAS.map(key => [key, { criterios: { sum: 9, n: 3, v: SCALE_VERSION }, objetivo: { sum: 5, n: 1, sonnet: 5, v: SCALE_VERSION } }]))

const built = () => buildProfile('x@y.com', uso1(), {}, {}, [], '', NOW)
const ctx = (llave: Llave, empresaId: string, persona: string): Contexto => ({ llave, empresaId, empresa: 'Acme', persona, perfil: true, version: '0.7.0', para: publicaDe(PRIVATE) })
const entrada = (uso: Usage, texto: Record<string, TextLevel>, dayText: DayText): Entrada => ({
  nombre: 'Persona',
  rol: 'user',
  licencia: null,
  built: built(),
  talento: { listo: false, par: null, top: ['builder', 'data'], puntajes: {} },
  areas: null,
  consumo: { entrada: 0, salida: 0, cache_leida: 0, cache_escrita: 0, llamadas: 0, dias: 0 },
  combinado: null,
  aporte: { uso, texto, dayText },
})
const DIA = DIAS[0] as string
const aporte = (llave: Llave, empresa: string, persona: string, uso: Usage, texto: Record<string, TextLevel>, dayText: DayText) => armaSobre(ctx(llave, empresa, persona), DIA, '', entrada(uso, texto, dayText)).aporte_100x as string

const respuesta = (): RespuestaAportes => ({
  perfiles: [
    {
      perfil: 'p-1',
      cuentas: [
        { empresa: E1, persona: P1, clave_publica: clavePublica(K1, P1), aportes: [{ dia: DIA, herramienta: 'claude-code', aporte_100x: aporte(K1, E1, P1, uso1(), texto1(), dayText1()) }] },
        { empresa: E2, persona: P2, clave_publica: clavePublica(K2, P2), aportes: [{ dia: DIA, herramienta: 'claude-code', aporte_100x: aporte(K2, E2, P2, uso2(), texto2(), dayText2()) }] },
      ],
    },
  ],
})

test('usage adds up per day: counters, earliest first, latest last, tool maps by key', () => {
  const sum = sumaUso([uso1(), uso2()])
  const today = sum[DIA]
  expect(Object.keys(sum).length).toBe(DIAS.length)
  expect(today).toMatchObject({ prompts: 20, sessions: 3, quick: 8, gaps: 14, tokens: 100_000, files: 6, plans: 2, auto: 1 })
  expect(today?.first).toBe(NOW - 9 * 3_600_000)
  expect(today?.last).toBe(NOW - 2 * 3_600_000)
  expect(today?.tools).toEqual({ Read: 8, Skill: 1, Agent: 2, 'mcp:bitrix': 3 })
  // A day only one account has stays as it is; a zero «first» never wins.
  const lonely = sumaUso([{ '2026-11-01': day({ prompts: 3, first: 0, last: 5 }) }, { '2026-11-01': day({ prompts: 1, first: 7, last: 3 }) }])
  expect(lonely['2026-11-01']).toMatchObject({ prompts: 4, first: 7, last: 5 })
  // The inputs are not changed.
  expect(uso1()[DIA]?.prompts).toBe(6)
})

test('text takes the best level per metric; the day readings add up sum and n', () => {
  const best = mejorTexto([texto1(), texto2()])
  expect(Object.fromEntries(Object.entries(best).map(([id, item]) => [id, item.level]))).toEqual({ criterios: 4, contexto: 4, objetivo: 5 })
  const days = sumaDiasTexto([dayText1(), dayText2()])
  expect(days[DIA]?.criterios).toEqual({ sum: 13, n: 5, v: SCALE_VERSION })
  expect(days[DIA]?.objetivo).toEqual({ sum: 5, n: 1, sonnet: 5, v: SCALE_VERSION })
})

test('the combined profile is what buildProfile gives over the added usage and the best text, and it needs two accounts', () => {
  const calculated = combina(
    [
      { persona: P1, uso: uso1(), texto: texto1(), dayText: dayText1() },
      { persona: P2, uso: uso2(), texto: texto2(), dayText: dayText2() },
    ],
    NOW,
  )
  // The same figures written by hand, not through sumaUso.
  const byHand: Usage = Object.fromEntries(DIAS.map(key => [key, day({ prompts: 20, sessions: 3, quick: 8, gaps: 14, tokens: 100_000, files: 6, plans: 2, auto: 1, first: NOW - 9 * 3_600_000, last: NOW - 2 * 3_600_000, tools: { Read: 8, Skill: 1, Agent: 2, 'mcp:bitrix': 3 } })]))
  const expected = buildProfile('', byHand, Object.fromEntries(DIAS.map(key => [key, { criterios: { sum: 13, n: 5, v: SCALE_VERSION }, objetivo: { sum: 5, n: 1, sonnet: 5, v: SCALE_VERSION } }])), { criterios: nivel(4), contexto: nivel(4), objetivo: nivel(5) }, [], '', NOW)
  expect(calculated).toEqual({ puntaje: expected.score, nivel: expected.tier, categorias: expected.categories, cuentas: 2, calculado: '2026-11-29T18:00:00.000Z' })
  // More use and better text than the first account alone.
  expect(calculated?.puntaje ?? 0).toBeGreaterThan(built().score)
  expect(combina([{ persona: P1, uso: uso1(), texto: texto1(), dayText: dayText1() }], NOW)).toBeNull()
  expect(combina([], NOW)).toBeNull()
})

test('each account gets the result sealed to its own install: it opens there and nowhere else', () => {
  const done = calculaCombinados(respuesta(), PRIVATE, NOW)
  expect(done).toMatchObject({ perfiles: 1, cuentas: 2, omitidas: 0 })
  expect(done.filas.map(fila => [fila.empresa, fila.persona])).toEqual([[E1, P1], [E2, P2]])
  const [first, second] = done.filas
  // 0.8 (S3): authenticated boxes; the install opens them with 100x's public key.
  expect(done.filas.every(fila => fila.cifrado.startsWith('c1.'))).toBe(true)
  const X100 = publicaDe(PRIVATE)
  const mine = abreCombinado(K1, E1, P1, first?.cifrado, X100)
  const yours = abreCombinado(K2, E2, P2, second?.cifrado, X100)
  expect(mine).not.toBeNull()
  expect(mine).toMatchObject({ cuentas: 2 })
  expect(mine?.puntaje).toBe(yours?.puntaje)
  expect(mine?.puntaje).toBe(combina([{ persona: P1, uso: uso1(), texto: texto1(), dayText: dayText1() }, { persona: P2, uso: uso2(), texto: texto2(), dayText: dayText2() }], NOW)?.puntaje)
  // Only its own install opens it: not the other account, not the other key, not the other row.
  expect(abreCombinado(K2, E2, P2, first?.cifrado, X100)).toBeNull()
  expect(abreCombinado(K1, E1, P1, second?.cifrado, X100)).toBeNull()
  expect(abreCombinado(K2, E1, P1, first?.cifrado, X100)).toBeNull()
  expect(abreCombinado(K1, E2, P2, second?.cifrado, X100)).toBeNull()
  // Nor with another «100x» public key.
  expect(abreCombinado(K1, E1, P1, first?.cifrado, publicaDe(new Uint8Array(32).fill(100)))).toBeNull()
  // The server sees sealed text only.
  const plain = JSON.stringify(done.filas)
  for (const secret of ['puntaje', 'nivel', 'categorias', 'cuentas', b64u(PRIVATE)]) expect(plain.includes(secret)).toBe(false)
})

test('a profile with a single account that opens makes no combined profile; a contribution that does not open is skipped', () => {
  const full = respuesta()
  const second = full.perfiles?.[0]?.cuentas?.[1]
  if (second === undefined) throw new Error('fixture')
  const broken: RespuestaAportes = { perfiles: [{ perfil: 'p-1', cuentas: [full.perfiles?.[0]?.cuentas?.[0] as never, { ...second, aportes: [{ dia: DIA, aporte_100x: 'p1.AAAA.BBBB' }] }] }] }
  expect(calculaCombinados(broken, PRIVATE, NOW)).toEqual({ filas: [], perfiles: 0, cuentas: 0, omitidas: 1 })
  // Another AAD (the row moved to another day) does not open either.
  const moved: RespuestaAportes = { perfiles: [{ perfil: 'p-1', cuentas: (full.perfiles?.[0]?.cuentas ?? []).map(cuenta => ({ ...cuenta, aportes: cuenta.aportes?.map(item => ({ ...item, dia: '2026-01-01' })) })) }] }
  expect(calculaCombinados(moved, PRIVATE, NOW)).toMatchObject({ filas: [], perfiles: 0, omitidas: 2 })
  // The wrong private key: nothing opens.
  expect(calculaCombinados(full, new Uint8Array(32).fill(100), NOW)).toMatchObject({ filas: [], omitidas: 2 })
  // The newest contribution is used; when it does not open, the previous one is.
  const old = full.perfiles?.[0]?.cuentas?.[0]
  if (old === undefined) throw new Error('fixture')
  const fallback: RespuestaAportes = { perfiles: [{ perfil: 'p-1', cuentas: [{ ...old, aportes: [...(old.aportes ?? []), { dia: '2026-12-01', herramienta: 'claude-code', aporte_100x: 'p1.AAAA.BBBB' }] }, second] }] }
  expect(calculaCombinados(fallback, PRIVATE, NOW)).toMatchObject({ perfiles: 1, cuentas: 2, omitidas: 0 })
  expect(calculaCombinados({}, PRIVATE, NOW)).toEqual({ filas: [], perfiles: 0, cuentas: 0, omitidas: 0 })
})

test('an account without a public key still counts its usage but gets no sealed result', () => {
  const full = respuesta()
  const cuentas = (full.perfiles?.[0]?.cuentas ?? []).map((cuenta, i) => (i === 1 ? { ...cuenta, clave_publica: 'no-es-una-llave' } : cuenta))
  const done = calculaCombinados({ perfiles: [{ perfil: 'p-1', cuentas }] }, PRIVATE, NOW)
  expect(done).toMatchObject({ perfiles: 1, cuentas: 1 })
  expect(done.filas.map(fila => fila.persona)).toEqual([P1])
})
