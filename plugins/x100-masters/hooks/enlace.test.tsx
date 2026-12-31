import { expect, test, mock } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import { abre, b64u, parseLlave, personaK } from './cripto'
import { codigoDe, generaEnlace, grupoDe, parseCodigo, sellaResumen } from './enlace'
import type { Resumen } from './enlace'
import { personaOf } from './hash'
import { SCALE_VERSION, dayKey, emptyDay } from './score'
import type { TextLevel, Usage } from './score'
import { aadDe } from './sobres'

// The account link in the send cycle, against a pretend server that keeps groups: join, upload, read, the combined profile in the envelope.
const KEY_TEXT = `k1.${b64u(new Uint8Array(32).fill(5))}`
const KEY = parseLlave(KEY_TEXT)!
const EMPRESA = '00000000-0000-4000-8000-0000000000cc'
const COMUNIDAD = '00000000-0000-4000-8000-0000000000dd'
const OTRA = '00000000-0000-4000-8000-0000000000e2'
const OTRA_PERSONA = '2'.repeat(64)
const EMAIL = 'ana.ruiz@acme.com'
const PERSONA = personaOf(EMAIL)
const PK = personaK(KEY, PERSONA)
const P = generaEnlace({ k: new Uint8Array(32).fill(3), persona: 'otra', instalacion: 'otro-equipo', azar: [0.1, 0.2], hora: 1_700_000_000_000 })
const CODIGO = codigoDe(P)
const GRUPO = grupoDe(P)
const HORA = 60 * 60_000

type Options = { key?: boolean; combina?: boolean; max?: number; lleno?: boolean; falta?: boolean; pausa?: boolean; maxEnLleno?: number }
type Sealed = { dia: string; cifrado: string }
type Ultimo = { enviado: string; claro: { cifrado: { combinado?: { puntaje: number; nivel: string; cuentas: number } }; copia_100x?: { combinado?: { cuentas: number } } } }
type Call = { url: string; body: Record<string, unknown> }

const reply = (value: unknown) => ({ value: { ok: true, status: 200, text: JSON.stringify(value), headers: {} } }) as never
const fail = (status: number, text: string) => ({ value: { ok: false, status, text, headers: {} } }) as never
const wait = async (until: () => boolean) => {
  for (let i = 0; i < 600 && !until(); i++) await new Promise(resolve => setTimeout(resolve, 5))
}
const baseName = (path: string) => /[^\\/]+$/.exec(path)?.[0] ?? path

// What the other account of the group uploaded (made on its own computer with the same P).
const nivel = (level: number): TextLevel => ({ level, evaluator: 'haiku', model: 'haiku', at: '', v: SCALE_VERSION })
const usoOtro = (): Usage => Object.fromEntries([0, 1, 2, 3, 4, 5].map(d => [dayKey(Date.now() - d * 86_400_000), { ...emptyDay(Date.now()), prompts: 30, sessions: 3, tokens: 90_000, files: 6, plans: 2, tools: { Read: 5, Agent: 2 } }]))
const resumenOtro = (): Resumen => ({ uso: usoOtro(), texto: { criterios: nivel(4), objetivo: nivel(5) }, dayText: {} })

const harness = ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], options: Options = {}) => {
  // 0.11: the person has used Claude today (an install with no day of use sends nothing).
  const mem = new Map<string, unknown>([['usage', { [dayKey(Date.now())]: { ...emptyDay(Date.now()), prompts: 3, sessions: 1, tokens: 9_000, tools: { Read: 1 } } }], ['barrido', `v4-${SCALE_VERSION}`], ['areasFallo', Date.now()], ['avisoVisto', 1], ...(options.pausa === true ? ([['pausa', true]] as [string, unknown][]) : [])])
  const files = new Map<string, string>()
  const calls: Call[] = []
  const sobres: Sealed[] = []
  // The server's groups: group -> (organization|person -> sealed summary). 0.10's `x100_masters_*` link functions, as 0015 defines them.
  const grupos = new Map<string, Map<string, string | null>>()
  let soloPersona = ''
  const yo = (token: string) => (token === 'tok-solo' ? `${COMUNIDAD}|${soloPersona}` : `${EMPRESA}|${PK}`)
  const grupoDe_ = (token: string) => [...grupos.entries()].find(([, members]) => members.has(yo(token)))
  const max = options.max ?? 2
  on('ui.toast', () => ({ value: undefined }) as never)
  on('store.get', (_$, e) => ({ value: mem.get(e.key) }))
  on('store.set', (_$, e) => {
    mem.set(e.key, e.value)

    return { value: undefined }
  })
  on('session.identity', () => ({ value: { kind: 'claude.ai', email: EMAIL, organizationId: 'org-acme', isVerified: true } }))
  on('fs.exists', (_$, e) => ({ value: files.has(baseName(e.path)) }))
  on('fs.read', (_$, e) => (options.key !== false && /remote-settings\.json$/.test(e.path) ? { value: JSON.stringify({ env: { X100_SCORE_KEY: KEY_TEXT } }) } : files.has(baseName(e.path)) ? { value: files.get(baseName(e.path)) as string } : { deny: 'no file' }))
  on('fs.write', (_$, e) => {
    files.set(baseName(e.path), e.text)

    return { value: undefined }
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('prompt.submit', (_$, e) => ({ text: e.text }) as never)
  on('model.complete', () => ({ value: { isAnswered: true, text: '{"niveles":{"criterios":4}}', usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } }) as never)
  on('http.fetch', (_$, e) => {
    const body = JSON.parse(String(e.init?.body ?? '{}')) as Record<string, unknown>
    calls.push({ url: e.url, body })
    const token = String(body.p_llave ?? '')
    if (/x100_masters_registro3/.test(e.url)) return reply({ llave: 'tok-r3', empresa: 'Acme SA', empresa_id: EMPRESA, ranking: 'Ranking Acme SA', perfil: false, interna: false, ve_100x: 'nombres', combina: options.combina !== false })
    if (/registro_solo/.test(e.url)) {
      soloPersona = String(body.p_persona)

      return reply({ llave: 'tok-solo', empresa: 'Comunidad', empresa_id: COMUNIDAD, ranking: null, perfil: false, interna: false, solo: true })
    }
    if (/x100_masters_retira_solo/.test(e.url)) return reply({ retirada: true })
    if (/x100_masters_envia/.test(e.url)) {
      sobres.push(...(body.p_sobres as Sealed[]))

      return reply({ guardados: 1 })
    }
    if (/equipo2/.test(e.url)) return reply({ empresa: 'Acme SA', empresa_id: EMPRESA, admin: false, corte: '2026-12-07T10:00:00Z', filas: [], combinado: null })
    if (/x100_masters_(enlaza|desenlaza|resumen|grupo)$/.test(e.url) && options.falta === true) return fail(404, '{"code":"PGRST202","message":"Could not find the function public.x100_masters_enlaza in the schema cache"}')
    if (/x100_masters_enlaza$/.test(e.url)) {
      if (options.lleno === true) return fail(400, JSON.stringify({ message: 'grupo lleno', ...(options.maxEnLleno === undefined ? {} : { max: options.maxEnLleno }) }))
      const group = String(body.p_grupo)
      const members = grupos.get(group) ?? new Map<string, string | null>()
      for (const other of grupos.values()) other.delete(yo(token))
      members.set(yo(token), null)
      grupos.set(group, members)

      return reply({ grupo: group, cuentas: members.size, max })
    }
    if (/x100_masters_desenlaza$/.test(e.url)) {
      for (const members of grupos.values()) members.delete(yo(token))

      return reply({ desenlazada: true })
    }
    if (/x100_masters_resumen$/.test(e.url)) {
      const found = grupoDe_(token)
      if (found === undefined) return fail(400, '{"message":"sin grupo"}')
      found[1].set(yo(token), String(body.p_sobre))

      return reply({ guardado: true })
    }
    if (/x100_masters_grupo$/.test(e.url)) {
      const found = grupoDe_(token)
      if (found === undefined) return reply({ grupo: null, max })
      const cuentas = [...found[1].entries()].map(([who, sobre]) => ({ empresa: who.split('|')[0], persona: who.split('|')[1], yo: who === yo(token), dia: dayKey(Date.now()), sobre }))

      return reply({ grupo: found[0], max, cuentas })
    }

    return { deny: 'unexpected' }
  })
  const submit = (text: string) => $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } } as never)
  const tenPrompts = async () => {
    for (let i = 0; i < 10; i++) await submit(`revisa el error ${i} del formulario de registro y dime cómo quedó`)
  }
  const comando = async (command: string, args: string) => (await $.command.run({ command, args } as Parameters<typeof $.command.run>[0])) as { text: string; isTextDisplayOnly?: boolean }
  const enlazar = (args: string) => comando('masters-enlazar', args)
  const ultimo = () => mem.get('ultimoEnvio') as Ultimo | undefined
  // The other account of the group uploads its summary.
  const otroSube = (resumen: Resumen = resumenOtro(), group = GRUPO) => {
    const members = grupos.get(group) ?? new Map<string, string | null>()
    members.set(`${OTRA}|${OTRA_PERSONA}`, sellaResumen(P, group, OTRA, OTRA_PERSONA, resumen))
    grupos.set(group, members)
  }
  const llamadas = (name: string) => calls.filter(call => new RegExp(`x100_masters_${name}$`).test(call.url))
  const archivo = () => JSON.parse(files.get('x100-score-keys.json') ?? '{}') as Record<string, { enlace?: string; enlaceOculto?: boolean; X100_SCORE_KEY?: string }>
  // The next send comes an hour later: only the stored rhythm changes.
  const pasaUnaHora = () => mem.set('enlace', { ...(mem.get('enlace') as object), intentoAt: 0 })
  const sellado = (): Record<string, unknown> | null => {
    const last = sobres[sobres.length - 1]
    if (last === undefined) return null
    const text = abre([KEY], aadDe(EMPRESA, PK, 'claude-code', last.dia, 'cifrado'), last.cifrado)

    return text === null ? null : (JSON.parse(text) as Record<string, unknown>)
  }

  return { mem, files, calls, sobres, grupos, comando, enlazar, tenPrompts, ultimo, otroSube, llamadas, archivo, pasaUnaHora, sellado }
}

test('/masters-enlazar with no argument makes the code once, shows it with one line of use and the state, and keeps it only in the key file', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on)
  const first = await h.enlazar('')
  expect(first.isTextDisplayOnly).toBe(true)
  const code = /e1\.[A-Za-z0-9_-]{43}/.exec(first.text)?.[0] ?? ''
  expect(parseCodigo(code)).not.toBeNull()
  expect(first.text).toMatch(/\/masters-enlazar <código>/)
  expect(first.text).toMatch(/Cuentas enlazadas: 1\/2 · visible\./)
  expect(h.archivo()['org-acme']?.enlace).toBe(code)
  // The same code every time.
  expect((await h.enlazar('')).text).toContain(code)
  // The server only ever sees the group id; the code is nowhere but the key file (and the answer to the person).
  await wait(() => h.llamadas('resumen').length > 0)
  const everything = JSON.stringify([...h.mem.entries()]) + h.calls.map(call => JSON.stringify(call.body)).join('')
  expect(everything.includes(code.slice(3))).toBe(false)
  expect(h.llamadas('enlaza')[0]?.body.p_grupo).toBe(grupoDe(parseCodigo(code)!))
})

test('pasting a code joins its group once, says how many accounts are in, and the next send uploads a summary sealed with P and reads the group', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on)
  h.otroSube()
  const said = await h.enlazar(`\`${CODIGO}\``)
  expect(said.text).toBe('Cuenta enlazada: 2/2.')
  expect(h.archivo()['org-acme']?.enlace).toBe(CODIGO)
  expect(h.llamadas('enlaza').length).toBe(1)
  expect(h.llamadas('enlaza')[0]?.body).toEqual({ p_llave: 'tok-r3', p_grupo: GRUPO })
  await wait(() => h.llamadas('grupo').length > 0 && h.ultimo() !== undefined)
  // Joined once: the send that followed does not join again, it uploads and reads.
  expect(h.llamadas('enlaza').length).toBe(1)
  expect(h.llamadas('resumen').length).toBe(1)
  const up = h.llamadas('resumen')[0]!.body
  expect(up.p_dia).toBe(dayKey(Date.now()))
  const opened = JSON.parse(abre([{ id: 'e1', bytes: P }], `${GRUPO}|${EMPRESA}|${PK}|resumen`, String(up.p_sobre)) ?? 'null') as { equipos: Record<string, Record<string, unknown>> }
  // 0.11: one entry per computer. Usage, text levels, day readings, the remembered levels and the instant: nothing that names the person.
  expect(Object.keys(opened.equipos)).toEqual([h.mem.get('equipoId') as string])
  expect(Object.keys(Object.values(opened.equipos)[0] as object).sort()).toEqual(['at', 'dayText', 'memoria', 'texto', 'uso'])
  expect(JSON.stringify(up).includes(PERSONA)).toBe(false)
  expect(JSON.stringify(up).includes(EMAIL)).toBe(false)
  expect(h.mem.get('enlace')).toMatchObject({ grupo: GRUPO, unido: true, n: 2, max: 2 })
})

test('the combined profile goes into the sealed envelope and the copy once two summaries open; at most one read an hour', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on)
  h.otroSube()
  await h.enlazar(CODIGO)
  await wait(() => h.ultimo()?.claro.cifrado.combinado !== undefined)
  const combined = h.ultimo()!.claro.cifrado.combinado!
  expect(combined.cuentas).toBe(2)
  expect(combined.puntaje).toBeGreaterThan(0)
  expect(h.ultimo()!.claro.copia_100x?.combinado?.cuentas).toBe(2)
  // The sealed company row carries it too (what the ranking reads).
  expect((h.sellado() as { combinado?: { cuentas: number } }).combinado?.cuentas).toBe(2)
  // A second send inside the hour: no more link traffic; the combined profile stays.
  const before = h.calls.length
  const sent = h.sobres.length
  await h.tenPrompts()
  await wait(() => h.sobres.length > sent)
  expect(h.calls.filter(call => /x100_masters_(enlaza|resumen|grupo)$/.test(call.url)).length).toBe(h.calls.slice(0, before).filter(call => /x100_masters_(enlaza|resumen|grupo)$/.test(call.url)).length)
  expect(h.ultimo()!.claro.cifrado.combinado?.cuentas).toBe(2)
  // An hour later it reads again (not a second join).
  h.pasaUnaHora()
  const joins = h.llamadas('enlaza').length
  const reads = h.llamadas('grupo').length
  await h.tenPrompts()
  await wait(() => h.llamadas('grupo').length > reads)
  expect(h.llamadas('enlaza').length).toBe(joins)
  expect(HORA).toBe(3_600_000)
})

test('with fewer than two summaries that open there is no combined profile: a group of one, or a summary that does not open', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const alone = harness($, on)
  await alone.enlazar(CODIGO)
  await wait(() => alone.llamadas('grupo').length > 0 && alone.ultimo() !== undefined)
  expect(alone.ultimo()!.claro.cifrado.combinado).toBeUndefined()
  expect(alone.ultimo()!.claro.copia_100x?.combinado).toBeUndefined()
})

test('a summary sealed with another key or for another row does not open: no combined profile', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on)
  const members = new Map<string, string | null>([[`${OTRA}|${OTRA_PERSONA}`, sellaResumen(P, GRUPO, EMPRESA, OTRA_PERSONA, resumenOtro())]])
  h.grupos.set(GRUPO, members)
  await h.enlazar(CODIGO)
  await wait(() => h.llamadas('grupo').length > 0 && h.ultimo() !== undefined)
  expect(h.ultimo()!.claro.cifrado.combinado).toBeUndefined()
})

test('`oculto` keeps the combined profile out of the envelope and `visible` brings it back', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on)
  h.otroSube()
  await h.enlazar(CODIGO)
  await wait(() => h.ultimo()?.claro.cifrado.combinado !== undefined)
  const hidden = await h.enlazar('oculto')
  expect(hidden.text).toMatch(/Combinado oculto/)
  expect(h.archivo()['org-acme']?.enlaceOculto).toBe(true)
  const stamp = h.ultimo()!.enviado
  await wait(() => h.ultimo()!.enviado !== stamp)
  expect(h.ultimo()!.claro.cifrado.combinado).toBeUndefined()
  expect(h.ultimo()!.claro.copia_100x?.combinado).toBeUndefined()
  // 0.12: the log of the day keeps this account's own score apart: a later resend of this day must not carry the combined one.
  const registro = () => (h.mem.get('scoreLog') as Record<string, { actual: number; propio?: number }> | undefined)?.[dayKey(Date.now())]
  await wait(() => registro()?.propio !== undefined)
  expect(registro()?.propio).not.toBe(registro()?.actual)
  expect(registro()?.propio).toBeGreaterThanOrEqual(0)
  expect((h.sellado() as { combinado?: unknown }).combinado).toBeUndefined()
  expect((await h.enlazar('')).text).toMatch(/· oculto\./)
  const visible = await h.enlazar('visible')
  expect(visible.text).toMatch(/Combinado visible/)
  expect(h.archivo()['org-acme']?.enlaceOculto).toBeUndefined()
  const again = h.ultimo()!.enviado
  await wait(() => h.ultimo()!.enviado !== again)
  expect(h.ultimo()!.claro.cifrado.combinado?.cuentas).toBe(2)
})

test('an organization that blocks the combined profile (`combina: false`) never sees it, linked and visible', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { combina: false })
  h.otroSube()
  await h.enlazar(CODIGO)
  await wait(() => h.llamadas('grupo').length > 0 && h.ultimo() !== undefined)
  expect(h.ultimo()!.claro.cifrado.combinado).toBeUndefined()
  expect(h.ultimo()!.claro.copia_100x?.combinado).toBeUndefined()
})

test('«grupo lleno» tells the person the maximum (2, or the `max` the server says) and keeps the code that was there', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { lleno: true })
  const own = (await h.enlazar('')).text
  const mine = /e1\.[A-Za-z0-9_-]{43}/.exec(own)?.[0]
  const full = await h.enlazar(CODIGO)
  expect(full.text).toBe('El grupo está lleno: el máximo es 2 cuentas.')
  expect(h.archivo()['org-acme']?.enlace).toBe(mine)
})

test('«grupo lleno» with a `max` field in the answer says that maximum, and saves nothing', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const more = harness($, on, { lleno: true, maxEnLleno: 3 })
  expect((await more.enlazar(CODIGO)).text).toBe('El grupo está lleno: el máximo es 3 cuentas.')
  expect(more.archivo()['org-acme']?.enlace).toBeUndefined()
})

test('a server without the link functions (404, PGRST202): the person is told, the code stays, and the normal send goes through', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { falta: true })
  const said = await h.enlazar(CODIGO)
  expect(said.text).toBe('El servidor todavía no está listo para enlazar cuentas. Tu código queda guardado en este equipo.')
  expect(h.archivo()['org-acme']?.enlace).toBe(CODIGO)
  await h.tenPrompts()
  await wait(() => h.sobres.length > 0)
  expect(h.sobres.length).toBeGreaterThan(0)
  expect(h.ultimo()!.claro.cifrado.combinado).toBeUndefined()
  expect(h.llamadas('resumen').length).toBe(0)
  expect(h.llamadas('grupo').length).toBe(0)
})

test('`/masters-pausa`: no link traffic; a code pasted while paused is kept and joins after the pause', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { pausa: true })
  h.otroSube()
  const said = await h.enlazar(CODIGO)
  expect(said.text).toBe('Los envíos están en pausa: la cuenta se enlaza al reanudarlos.')
  expect(h.archivo()['org-acme']?.enlace).toBe(CODIGO)
  await h.tenPrompts()
  await new Promise(resolve => setTimeout(resolve, 200))
  expect(h.calls.length).toBe(0)
  await h.comando('masters-pausa', '')
  await h.tenPrompts()
  await wait(() => h.ultimo()?.claro.cifrado.combinado !== undefined)
  expect(h.llamadas('enlaza').length).toBe(1)
  expect(h.ultimo()!.claro.cifrado.combinado?.cuentas).toBe(2)
})

test('`salir` leaves the group on the server, forgets the code and the flag, and the combined profile stops', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on)
  expect((await h.enlazar('salir')).text).toMatch(/No hay cuentas enlazadas/)
  h.otroSube()
  await h.enlazar(CODIGO)
  await h.enlazar('oculto')
  await wait(() => h.llamadas('grupo').length > 0)
  const left = await h.enlazar('salir')
  expect(left.text).toBe('Cuenta desenlazada. El código se borró de este equipo.')
  expect(h.llamadas('desenlaza').length).toBe(1)
  expect(h.llamadas('desenlaza')[0]?.body).toEqual({ p_llave: 'tok-r3' })
  expect(h.archivo()['org-acme']?.enlace).toBeUndefined()
  expect(h.archivo()['org-acme']?.enlaceOculto).toBeUndefined()
  expect(h.mem.get('enlace')).toBeNull()
  expect([...h.grupos.get(GRUPO)!.keys()]).toEqual([`${OTRA}|${OTRA_PERSONA}`])
  const sent = h.sobres.length
  await h.tenPrompts()
  await wait(() => h.sobres.length > sent)
  expect(h.ultimo()!.claro.cifrado.combinado).toBeUndefined()
})

test('a code that is not one is refused and nothing is written or asked', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on)
  for (const bad of ['e1.corto', 'hola', `k1.${b64u(new Uint8Array(32))}`]) expect((await h.enlazar(bad)).text).toBe('Código no válido: debe verse como e1.… (cópialo completo).')
  expect(h.files.has('x100-score-keys.json')).toBe(false)
  expect(h.llamadas('enlaza').length).toBe(0)
  expect((await h.enlazar('oculto')).text).toMatch(/No hay cuentas enlazadas/)
})

test('/masters-datos tells whether the account is linked, n/max and visible or hidden, and never the code', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on)
  expect((await h.comando('masters-datos', '')).text).toBe('Todavía no hay un envío en este equipo.')
  h.otroSube()
  await h.enlazar(CODIGO)
  await wait(() => h.ultimo() !== undefined)
  const shown = (await h.comando('masters-datos', '')).text
  expect(shown).toMatch(/Cuentas enlazadas: 2\/2 · visible\./)
  expect(shown.includes(CODIGO.slice(3))).toBe(false)
  await h.enlazar('oculto')
  expect((await h.comando('masters-datos', '')).text).toMatch(/Cuentas enlazadas: 2\/2 · oculto\./)
})

test('a person with no company (Comunidad) links too, with the community token', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { key: false })
  h.otroSube()
  const said = await h.enlazar(CODIGO)
  expect(said.text).toBe('Cuenta enlazada: 2/2.')
  expect(h.llamadas('enlaza')[0]?.body).toEqual({ p_llave: 'tok-solo', p_grupo: GRUPO })
  await wait(() => h.ultimo()?.claro.copia_100x?.combinado !== undefined)
  expect(h.ultimo()!.claro.copia_100x?.combinado?.cuentas).toBe(2)
})

test('the link key survives in the key file next to the company key when a new company key is pasted', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { key: false })
  h.files.set('x100-score-keys.json', JSON.stringify({ 'org-acme': { X100_SCORE_KEY: KEY_TEXT, enlace: CODIGO, enlaceOculto: true } }))
  expect((await h.enlazar('')).text).toMatch(/· oculto\./)
  expect(h.archivo()['org-acme']).toEqual({ X100_SCORE_KEY: KEY_TEXT, enlace: CODIGO, enlaceOculto: true })
})
