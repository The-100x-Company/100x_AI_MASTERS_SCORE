import { expect, test, mock } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import { abre, b64u, huellaOrg, parseLlave, personaK, pruebaDe } from './cripto'
import { personaOf } from './hash'
import { SCALE_VERSION, dayKey } from './score'
import { aadDe } from './sobres'
import { portalFiles } from './visuals'
import { syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'

// The whole mod against a pretend server: registration, sealed sending, sealed ranking. Keys are made for the test.
const KEY_BYTES = new Uint8Array(32).fill(5)
const KEY_TEXT = `k1.${b64u(KEY_BYTES)}`
const EMPRESA = '00000000-0000-4000-8000-0000000000cc'
const baseName = (path: string) => /[^\\/]+$/.exec(path)?.[0] ?? path
const COMUNIDAD = '00000000-0000-4000-8000-0000000000dd'
const EMAIL = 'ana.ruiz@acme.com'
const PERSONA = personaOf(EMAIL)
// 0.8 (S5): what the server knows of Ana: HMAC of the company key over her sha256.
const PK = personaK(parseLlave(KEY_TEXT)!, PERSONA)
const SLOT = `${EMPRESA}|${PK}|k1`
const DAY = 86_400_000

type Sealed = { esquema: string; dia: string; herramienta: string; cifrado: string; cifrado_admin?: string; copia_100x?: string; aporte_100x?: string; llave_id: string }
type Call = { url: string; body: string }

const reply = (value: unknown) => ({ value: { ok: true, status: 200, text: JSON.stringify(value), headers: {} } }) as never

const wait = async (until: () => boolean) => {
  for (let i = 0; i < 400 && !until(); i++) await new Promise(resolve => setTimeout(resolve, 5))
}

const harness = ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], options: { key: boolean; store?: [string, unknown][]; refuse?: string; combinado?: () => string | null; empresaNula?: boolean; solo?: 'rechaza' | 'sin-red'; envia?: (sent: Sealed[]) => { status: number; text: string } | null; r3?: 'activa' | 'nula' | 'falta'; ve?: string; retira?: 'ok' | 'falta' | 'invalida' }) => {
  // An install whose sweep is closed on the current scale (the past days go only then).
  const mem = new Map<string, unknown>([['barrido', `v4-${SCALE_VERSION}`], ['areasFallo', Date.now()], ...(options.store ?? [])])
  const calls: Call[] = []
  const sobres: Sealed[] = []
  let registered = ''
  const files = new Map<string, string>()
  const toasts: string[] = []
  on('ui.toast', (_$, e) => {
    toasts.push(String((e as { message?: string }).message ?? JSON.stringify(e)))

    return { value: undefined } as never
  })
  on('store.get', (_$, e) => ({ value: mem.get(e.key) }))
  on('store.set', (_$, e) => {
    mem.set(e.key, e.value)

    return { value: undefined }
  })
  on('session.identity', () => ({ value: { kind: 'claude.ai', email: EMAIL, organizationId: 'org-acme', isVerified: true } }))
  on('fs.read', (_$, e) => (options.key && /remote-settings\.json$/.test(e.path) ? { value: JSON.stringify({ env: { X100_SCORE_KEY: KEY_TEXT } }) } : files.has(baseName(e.path)) ? { value: files.get(baseName(e.path)) as string } : { deny: 'no file' }))
  on('fs.write', (_$, e) => {
    files.set(baseName(e.path), e.text)

    return { value: undefined }
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('prompt.submit', (_$, e) => ({ text: e.text }) as never)
  on('model.complete', () => ({ value: { isAnswered: true, text: '{"niveles":{"criterios":4}}', usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } }) as never)
  on('http.fetch', (_$, e) => {
    const body = String(e.init?.body ?? '')
    calls.push({ url: e.url, body })
    if (/registro_solo/.test(e.url) && options.solo === 'rechaza') return { value: { ok: false, status: 400, text: JSON.stringify({ message: 'demasiados registros' }), headers: {} } } as never
    if (/registro_solo/.test(e.url) && options.solo === 'sin-red') return { deny: 'offline' }
    if (/registro_solo/.test(e.url)) return reply({ llave: 'tok-solo', empresa: 'Comunidad', empresa_id: COMUNIDAD, ranking: null, perfil: false, interna: false, solo: true })
    // 0.10: `r3` = the server has registro3 (`activa`: finds the company; `nula`: no company with that key); absent or `falta`: 0015 is not applied.
    if (/x100_masters_registro3/.test(e.url)) {
      if (options.r3 === 'activa') return reply({ llave: 'tok-r3', empresa: 'Acme SA', empresa_id: EMPRESA, ranking: 'Ranking Acme SA', perfil: false, interna: false, ve_100x: options.ve ?? 'todo', combina: true })
      if (options.r3 === 'nula') return reply({ empresa: null })

      return { value: { ok: false, status: 404, text: '{"code":"PGRST202","message":"Could not find the function public.x100_masters_registro3 in the schema cache"}', headers: {} } } as never
    }
    if (/x100_masters_retira_solo/.test(e.url)) {
      if (options.retira === 'falta') return { value: { ok: false, status: 404, text: '{"code":"PGRST202"}', headers: {} } } as never
      if (options.retira === 'invalida') return { value: { ok: false, status: 400, text: '{"message":"llave no válida"}', headers: {} } } as never

      return reply({ retirada: true })
    }
    if (/registro2/.test(e.url)) {
      registered = body
      if (options.empresaNula === true) return reply({ empresa: null })
      if (options.refuse !== undefined) return { value: { ok: false, status: 400, text: JSON.stringify({ message: options.refuse }), headers: {} } } as never

      return reply({ llave: 'tok-123', empresa: 'Acme SA', empresa_id: EMPRESA, ranking: 'Ranking Acme SA', perfil: false, interna: false })
    }
    if (/x100_masters_envia/.test(e.url)) {
      const sent = (JSON.parse(body) as { p_sobres: Sealed[] }).p_sobres
      // 0.9.2 (CR1): `envia` makes the pretend server answer an error for a batch; null lets it through.
      const bad = options.envia?.(sent)
      if (bad) return { value: { ok: false, status: bad.status, text: bad.text, headers: {} } } as never
      sobres.push(...sent)

      return reply({ guardados: sent.length })
    }
    if (/equipo2/.test(e.url)) {
      const last = new Map<string, Sealed>()
      for (const sobre of sobres) if ((last.get(sobre.herramienta)?.dia ?? '') <= sobre.dia) last.set(sobre.herramienta, sobre)
      const filas = [...last.values()].map(sobre => ({ persona: PK, yo: true, herramienta: sobre.herramienta, dia: sobre.dia, enviado: '2026-11-29T10:00:00Z', cifrado: sobre.cifrado, cifrado_admin: sobre.cifrado_admin }))

      return reply({ empresa: 'Acme SA', empresa_id: EMPRESA, admin: true, corte: '2026-11-29T10:00:00Z', filas, combinado: options.combinado?.() ?? null })
    }

    return { deny: 'unexpected' }
  })
  const submit = (text: string) => $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } } as never)
  const tenPrompts = async () => {
    for (let i = 0; i < 10; i++) await submit(`revisa el error ${i} del formulario de registro y dime cómo quedó`)
  }
  const openPanel = () => $.command.run({ command: 'masters', args: '' } as Parameters<typeof $.command.run>[0])

  const comando = (command: string, args: string) => $.command.run({ command, args } as Parameters<typeof $.command.run>[0])

  return { mem, calls, sobres, files, toasts, registered: () => registered, tenPrompts, openPanel, comando }
}

test('round trip: the mod registers with its public key, sends sealed envelopes and rebuilds the ranking from them', async ($, on) => {
  const past = [1, 2, 3].map(n => dayKey(Date.now() - n * DAY))
  const h = harness($, on, { key: true, store: [['scoreLog', Object.fromEntries(past.map((day, i) => [day, { real: 50 + i, actual: 40 + i, escala: SCALE_VERSION }]))]] })
  await h.tenPrompts()
  await wait(() => h.sobres.length >= 4)
  // Registration: the install's public key, never a private one, and the company is resolved by the server.
  const reg = JSON.parse(h.registered()) as Record<string, string>
  // 0.8: the person goes as persona_k; the plain sha256 only as p_abierta (read by the function, not stored); the proof of the key.
  expect(reg.p_persona).toBe(PK)
  expect(reg.p_abierta).toBe(PERSONA)
  expect(reg.p_dominio).toBe('acme.com')
  expect(reg.p_clave_publica).toMatch(/^[A-Za-z0-9_-]{43}$/)
  expect(reg.p_prueba).toBe(pruebaDe(parseLlave(KEY_TEXT)!, PK, reg.p_clave_publica ?? ''))
  expect(h.mem.get('alta')).toMatchObject({ empresa: 'Acme SA', empresa_id: EMPRESA, perfil: false, interna: false, kid: 'k1', persona: PERSONA, personaK: PK })
  // Sending: today's full envelope plus the three past days, once per registration.
  const today = dayKey(Date.now())
  expect(h.sobres.map(sobre => sobre.dia).sort()).toEqual([...past, today].sort())
  expect(h.sobres.every(sobre => sobre.esquema === 'x100-masters/6' && sobre.herramienta === 'claude-code' && sobre.llave_id === 'k1')).toBe(true)
  expect(h.sobres.find(sobre => sobre.dia === today)?.cifrado_admin).toMatch(/^s1\./)
  expect(h.sobres.find(sobre => sobre.dia === past[0])?.cifrado_admin).toBeUndefined()
  expect(h.mem.get('reenvio')).toEqual([`${SLOT}@${SCALE_VERSION}`])
  expect(h.mem.get('outbox')).toEqual({})
  // What the server was given: no name, no score, no email, no key, no plain sha256, nothing in plain besides the envelope frame.
  const envia = h.calls.filter(call => /x100_masters_envia/.test(call.url))
  expect(envia.length).toBeGreaterThan(0)
  for (const call of envia) {
    expect(JSON.parse(call.body).p_llave).toBe('tok-123')
    // Three letters turn up by chance in the sealed text (about 2 runs in 100): «Ana» is looked for in everything that is not sealed.
    const claro = call.body.replace(/"[a-z]\d\.[A-Za-z0-9_.-]{40,}"/g, '""')
    expect(claro.length).toBeLessThan(call.body.length / 2)
    expect(claro.includes('Ana')).toBe(false)
    for (const secret of ['Ana Ruiz', 'ana.ruiz', EMAIL, PERSONA, 'puntaje', 'nombre', 'resumen', 'recomendaciones', 'consumo', b64u(KEY_BYTES)]) expect(call.body.includes(secret)).toBe(false)
    // Only the day of the send in plain.
    for (const sobre of JSON.parse(call.body).p_sobres as { enviado: string }[]) expect(sobre.enviado).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  }
  expect(h.calls.some(call => /x100_masters_ingest|x100_masters_registro\b|x100_masters_equipo\b/.test(call.url))).toBe(false)
  // The key itself is never written to the store.
  expect(JSON.stringify([...h.mem.entries()]).includes(b64u(KEY_BYTES))).toBe(false)
  // The ranking: the panel asks for the sealed rows and the team on the computer is the one that was sent.
  await h.openPanel()
  await wait(() => h.mem.get('team') !== undefined)
  const team = (h.mem.get('team') as { team: { empresa: string; ranking: string; admin: boolean; personas: { nombre: string; yo: boolean; resumen?: string; dias: number }[] } }).team
  expect(team.ranking).toBe('Ranking Acme SA')
  expect(team.admin).toBe(true)
  expect(team.personas.length).toBe(1)
  expect(team.personas[0]).toMatchObject({ nombre: 'Ana Ruiz', yo: true })
  // 0.10 (D7): the summary and the advice stay on the computer: the admin envelope carries only the spend and the role.
  expect(team.personas[0]?.resumen ?? null).toBeNull()
  expect(team.personas[0]?.recomendaciones ?? []).toEqual([])
  expect(h.calls.filter(call => /equipo2/.test(call.url))[0]?.body).toBe(JSON.stringify({ p_llave: 'tok-123', p_rol: '' }))
  expect(parseLlave(KEY_TEXT)?.id).toBe('k1')
})

test('without the company key nothing is registered with a company: the person is on their own (0.9.0)', async ($, on) => {
  const h = harness($, on, { key: false })
  await h.tenPrompts()
  await h.openPanel()
  await wait(() => h.sobres.length >= 1)
  // No company registration, no company token, no ranking request: only the «Comunidad» one, which carries no key and no email.
  expect(h.calls.some(call => /registro2|equipo2/.test(call.url))).toBe(false)
  expect(h.mem.get('alta')).toBeUndefined()
  const solo = h.calls.filter(call => /registro_solo/.test(call.url))
  expect(solo.length).toBe(1)
  expect(Object.keys(JSON.parse(solo[0]?.body ?? '{}')).sort()).toEqual(['p_clave_publica', 'p_persona'])
  const alta = h.mem.get('altaSolo') as { personaK?: string; empresa_id?: string; llave?: string }
  expect(alta).toMatchObject({ llave: 'tok-solo', empresa_id: COMUNIDAD })
  expect(alta.personaK).not.toBe(PK)
  // What was sent: the sealed envelope with nothing for admins, and the copy for 100x; never the name, the email or a key.
  expect(h.sobres.length).toBeGreaterThan(0)
  expect(h.sobres.every(sobre => sobre.cifrado_admin === undefined && sobre.aporte_100x === undefined && /^s1\./.test(sobre.cifrado) && /^p1\./.test(sobre.copia_100x))).toBe(true)
  const wire = h.calls.map(call => call.body).join('')
  for (const secret of [EMAIL, PERSONA, 'Ana Ruiz', KEY_TEXT, b64u(KEY_BYTES)]) expect(wire.includes(secret)).toBe(false)
  // The personal key lives in the key file (and nowhere else), and the same one is used every time.
  const file = JSON.parse(h.files.get('x100-score-keys.json') ?? '{}') as { _solo?: string }
  expect(parseLlave(file._solo)).not.toBeNull()
  expect(JSON.stringify([...h.mem.entries()]).includes(file._solo ?? 'x')).toBe(false)
  await h.tenPrompts()
  await new Promise(resolve => setTimeout(resolve, 150))
  expect(h.calls.filter(call => /registro_solo/.test(call.url)).length).toBe(1)
  // A person on their own has no ranking: nothing asked for.
  expect(h.calls.some(call => /equipo2/.test(call.url))).toBe(false)
})

test('a company key the server does not know (not registered, or waiting for 100x) leaves the person on their own', async ($, on) => {
  const h = harness($, on, { key: true, empresaNula: true })
  await h.tenPrompts()
  await wait(() => h.sobres.length >= 1)
  expect(h.calls.some(call => /registro2/.test(call.url))).toBe(true)
  expect(h.calls.filter(call => /registro_solo/.test(call.url)).length).toBe(1)
  expect(h.mem.get('altaSolo')).toMatchObject({ llave: 'tok-solo' })
  // The company answer stays in its own slot: it is not asked again at every send.
  expect(h.mem.get('alta')).toMatchObject({ empresa: null })
  const before = h.calls.filter(call => /registro2/.test(call.url)).length
  await h.tenPrompts()
  await new Promise(resolve => setTimeout(resolve, 150))
  expect(h.calls.filter(call => /registro2/.test(call.url)).length).toBe(before)
})

test('a company member whose own key the server refuses is not moved to the community', async ($, on) => {
  const h = harness($, on, { key: false, refuse: 'llave de empresa no coincide' })
  h.files.set('x100-score-keys.json', JSON.stringify({ 'org-acme': { X100_SCORE_KEY: KEY_TEXT } }))
  await h.tenPrompts()
  await new Promise(resolve => setTimeout(resolve, 200))
  expect(h.calls.some(call => /registro_solo/.test(call.url))).toBe(false)
  expect(h.sobres).toEqual([])
})

test('a registration made by 0.6.x (no company id) is dropped and registered again under the key', async ($, on) => {
  const h = harness($, on, { key: true, store: [['alta', { llave: 'old-token', empresa: 'Acme SA', persona: PERSONA, ranking: 'Ranking Acme SA', at: 1 }]] })
  await h.openPanel()
  await wait(() => h.registered() !== '')
  expect(JSON.parse(h.registered()).p_clave_publica).toMatch(/^[A-Za-z0-9_-]{43}$/)
  await wait(() => (h.mem.get('alta') as { empresa_id?: string } | undefined)?.empresa_id !== undefined)
  expect(h.mem.get('alta')).toMatchObject({ empresa_id: EMPRESA, kid: 'k1' })
  expect(h.mem.get('empresaVista')).toBe('Acme SA')
})

test('0.6.x registration with no key: it is dropped, nothing is sent and the company name is kept to say the key is missing', async ($, on) => {
  const h = harness($, on, { key: false, store: [['alta', { llave: 'old-token', empresa: 'Acme SA', persona: PERSONA, at: 1 }]] })
  await h.openPanel()
  await wait(() => h.mem.get('empresaVista') !== undefined)
  expect(h.mem.get('alta')).toEqual({ at: 0 })
  expect(h.mem.get('empresaVista')).toBe('Acme SA')
  expect(h.calls).toEqual([])
})

test('plain 0.6.x packages left in the queue are dropped, never sent', async ($, on) => {
  const old = { esquema: 'x100-masters/4', persona: PERSONA, nombre: 'Ana Ruiz', puntaje: 50, llave: 'old-token' }
  const h = harness($, on, { key: true, store: [['outbox', [old]]] })
  await h.tenPrompts()
  await wait(() => h.sobres.length >= 1)
  expect(h.calls.every(call => !call.body.includes('Ana Ruiz') && !call.body.includes('x100-masters/4'))).toBe(true)
  expect(h.sobres.every(sobre => sobre.esquema === 'x100-masters/6')).toBe(true)
})

test('0.8: a 0.7.x registration (persona in plain, no persona_k) registers again with the proof and the queue of 0.7.x is dropped', async ($, on) => {
  const old07 = { llave: 'tok-07', empresa: 'Acme SA', empresa_id: EMPRESA, ranking: 'Ranking Acme SA', perfil: false, interna: false, kid: 'k1', persona: PERSONA, at: Date.now() }
  const queued07 = { esquema: 'x100-masters/5', dia: dayKey(Date.now()), herramienta: 'claude-code', cifrado: 's1.k1.x.y', copia_100x: 'p1.x.y', llave_id: 'k1' }
  const h = harness($, on, { key: true, store: [['alta', old07], ['altas', { [PERSONA]: old07 }], ['outbox', [queued07]], ['reenvio', ['k1']]] })
  await h.tenPrompts()
  await wait(() => h.sobres.length >= 1)
  expect(JSON.parse(h.registered()).p_persona).toBe(PK)
  expect(h.mem.get('alta')).toMatchObject({ llave: 'tok-123', personaK: PK })
  // The old token is never used again and nothing of 0.7.x is resent.
  expect(h.calls.some(call => call.body.includes('tok-07'))).toBe(false)
  expect(h.sobres.every(sobre => sobre.esquema === 'x100-masters/6')).toBe(true)
  expect(h.mem.get('reenvio')).toEqual(['k1', `${SLOT}@${SCALE_VERSION}`])
})

test('0.8: a key that is not the company\'s is refused at registration: clear message, nothing saved, ranking says it does not match', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { key: false, refuse: 'llave de empresa no coincide' })
  const answer = await $.command.run({ command: 'masters-llave', args: KEY_TEXT } as Parameters<typeof $.command.run>[0])
  expect((answer as { text?: string }).text).toContain('no es la de tu empresa')
  expect(h.files.get('x100-score-keys.json') ?? '').not.toContain('X100_SCORE_KEY')
  expect(h.mem.get('alta')).toMatchObject({ rechazo: 'llave', personaK: PK })
  expect((h.mem.get('errores') as Record<string, number>).registro).toBe(1)
  expect(h.calls.some(call => /x100_masters_envia/.test(call.url))).toBe(false)
})

test('0.8: the store lock keeps a second session from registering while another one does', async ($, on) => {
  const h = harness($, on, { key: true, store: [['altaEnCurso', { id: `${PERSONA}|k1|${PK}`, at: Date.now(), mine: 1 }]] })
  await h.openPanel()
  await new Promise(resolve => setTimeout(resolve, 150))
  expect(h.registered()).toBe('')
  expect(h.calls.length).toBe(0)
})

test('0.10: the combined profile of the ranking answer is ignored: it is neither kept nor forgotten', async ($, on) => {
  const kept = { puntaje: 99, nivel: 'x', categorias: {}, cuentas: 2 }
  const h = harness($, on, { key: true, store: [['combinadoPropio', kept]], combinado: () => 'c1.AAAA.BBBB' })
  await h.openPanel()
  await wait(() => h.mem.get('team') !== undefined)
  expect(h.mem.get('combinadoPropio')).toEqual(kept)
})

test('the ranking says why it is empty: key missing or key that does not match; a combined profile shows the icon', () => {
  const team = syntheticTeam(8, true)
  const profile = syntheticProfile(team)
  const empty = (estado: 'sin-llave' | 'no-coincide') => ({ ...team, personas: [], estado })
  const page = (t: typeof team) => portalFiles(profile, t, syntheticTalent())[0]?.content ?? ''
  // The page script carries both texts; the team frame says which one applies.
  expect(page(empty('sin-llave'))).toContain('Falta la llave de la empresa')
  expect(page(empty('sin-llave'))).toContain('"estado":"sin-llave"')
  expect(page(empty('no-coincide'))).toContain('"estado":"no-coincide"')
  expect(page(empty('no-coincide'))).toContain('no coincide con la de la empresa')
  expect(page(team)).not.toContain('"estado"')
  const merged = { ...team, personas: team.personas.map((person, i) => (i === 2 ? { ...person, combinado: { puntaje: 91, nivel: 'Transformador', cuentas: 2 } } : person)) }
  const files = portalFiles(profile, merged, syntheticTalent())
  const all = files.map(file => file.content).join('\n')
  expect(all).toContain('"combinado":{"puntaje":91,"cuentas":2}')
  expect(all).toContain('Varias cuentas')
  expect(files[0]?.content).toMatch(/id="multi"/)
  // Only the one person carries it, and only its score and account count: the rest of the combined profile does not travel.
  expect(all.match(/"combinado":/g)?.length).toBe(1)
  expect(all.includes('"nivel":"Transformador"')).toBe(false)
})

// ---- 0.9.2 (CR14): a refused «Comunidad» registration leaves a trace; a missing connection does not

test('0.9.2: when the server refuses the registration of a person on their own, it is counted in errores.registro', async ($, on) => {
  const h = harness($, on, { key: false, solo: 'rechaza' })
  await h.tenPrompts()
  await wait(() => h.calls.some(call => /registro_solo/.test(call.url)))
  await wait(() => h.mem.get('errores') !== undefined)
  expect((h.mem.get('errores') as Record<string, number>).registro).toBe(1)
  expect(h.mem.get('altaSolo')).toBeUndefined()
  expect(h.sobres).toEqual([])
})

test('0.9.2: no connection is not counted as a refused registration (it would add one every two minutes)', async ($, on) => {
  const h = harness($, on, { key: false, solo: 'sin-red' })
  await h.tenPrompts()
  await wait(() => h.calls.some(call => /registro_solo/.test(call.url)))
  await new Promise(resolve => setTimeout(resolve, 150))
  expect(h.mem.get('errores')).toBeUndefined()
})

// ---- 0.9.2 (CR1): only an envelope the server says is bad is dropped; any other failure keeps the queue and retries

const pastLog = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [dayKey(Date.now() - (i + 1) * DAY), { real: 50, actual: 40, escala: SCALE_VERSION }]))
const enviaCalls = (h: ReturnType<typeof harness>) => h.calls.filter(call => /x100_masters_envia/.test(call.url))

for (const [status, text] of [[401, '{"message":"JWT expired"}'], [403, '{"message":"forbidden"}'], [404, '{"message":"Not found"}'], [409, '{"message":"conflict"}'], [400, '{"message":"demasiados sobres"}'], [400, '{"message":"demasiados envíos"}'], [500, 'boom']] as const) {
  test(`0.9.2: a ${status} («${text.slice(0, 40)}») leaves the queue intact, sends once and does not mark the resend of past days`, async ($, on) => {
    const h = harness($, on, { key: true, store: [['scoreLog', pastLog(3)]], envia: () => ({ status, text }) })
    await h.tenPrompts()
    await wait(() => enviaCalls(h).length >= 1)
    await new Promise(resolve => setTimeout(resolve, 150))
    expect(enviaCalls(h).length).toBe(1)
    expect((h.mem.get('outbox') as Record<string, unknown[]>)[SLOT]?.length).toBe(4)
    expect(h.mem.get('reenvio')).toBeUndefined()
    expect(h.mem.get('errores')).toBeUndefined()
  })
}

test('0.9.2: «sobre no válido: día fuera de rango» drops only that envelope; the resend is marked and the next send carries only today', async ($, on) => {
  const past = [1, 2, 3].map(n => dayKey(Date.now() - n * DAY))
  const old = past[2] as string
  const h = harness($, on, { key: true, store: [['scoreLog', pastLog(3)]], envia: sent => (sent.some(sobre => sobre.dia === old) ? { status: 400, text: '{"message":"sobre no válido: día fuera de rango"}' } : null) })
  await h.tenPrompts()
  await wait(() => h.sobres.length >= 3)
  await new Promise(resolve => setTimeout(resolve, 150))
  const today = dayKey(Date.now())
  expect(h.sobres.map(sobre => sobre.dia).sort()).toEqual([past[0], past[1], today].sort())
  expect(h.mem.get('outbox')).toEqual({})
  expect((h.mem.get('errores') as Record<string, number>).rechazados).toBe(1)
  expect(h.mem.get('reenvio')).toEqual([`${SLOT}@${SCALE_VERSION}`])
  // Marked: the next send does not push the 60-day window again.
  const before = enviaCalls(h).length
  await h.tenPrompts()
  await wait(() => enviaCalls(h).length > before)
  await new Promise(resolve => setTimeout(resolve, 100))
  const last = JSON.parse(enviaCalls(h)[before]?.body ?? '{}') as { p_sobres: Sealed[] }
  expect(last.p_sobres.map(sobre => sobre.dia)).toEqual([today])
  expect(enviaCalls(h).length).toBe(before + 1)
})

for (const text of ['sobre no válido', 'sobres no válidos', 'sobres demasiado grandes', 'sobre no válido: falta cifrado', 'sobre no válido: campo no cifrado o demasiado grande']) {
  test(`0.9.2: a really bad envelope («${text}») is still dropped, so it cannot hold the queue forever`, async ($, on) => {
    const old = dayKey(Date.now() - DAY)
    const h = harness($, on, { key: true, store: [['scoreLog', pastLog(1)]], envia: sent => (sent.some(sobre => sobre.dia === old) ? { status: 400, text: JSON.stringify({ message: text }) } : null) })
    await h.tenPrompts()
    await wait(() => h.sobres.length >= 1)
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(h.sobres.map(sobre => sobre.dia)).toEqual([dayKey(Date.now())])
    expect(h.mem.get('outbox')).toEqual({})
    expect((h.mem.get('errores') as Record<string, number>).rechazados).toBe(1)
  })
}

test('0.9.2: while the sweep is still open (another session holds it), a send carries only today and keeps the resend of past days', async ($, on) => {
  const h = harness($, on, { key: true, store: [['barrido', 'v3'], ['barridoEnCurso', Date.now()], ['scoreLog', pastLog(3)]] })
  await h.tenPrompts()
  await wait(() => h.sobres.length >= 1)
  await new Promise(resolve => setTimeout(resolve, 150))
  expect(h.sobres.map(sobre => sobre.dia)).toEqual([dayKey(Date.now())])
  expect(h.mem.get('reenvio') ?? []).toEqual([])
})

test('0.12: a past day resent with the score alone does not take the place of its whole envelope still in the queue', async ($, on) => {
  const ayer = dayKey(Date.now() - DAY)
  const entero = { esquema: 'x100-masters/6', version: '0.12.0', herramienta: 'claude-code', dia: ayer, llave_id: 'k1', enviado: ayer, cifrado: 's1.entero', cifrado_admin: 's1.admin' }
  const h = harness($, on, { key: true, store: [['scoreLog', pastLog(3)], ['outbox', { [SLOT]: [entero] }]] })
  await h.tenPrompts()
  await wait(() => h.sobres.length >= 4)
  expect(h.sobres.filter(sobre => sobre.dia === ayer).map(sobre => sobre.cifrado)).toEqual(['s1.entero'])
})

// ---- 0.10: Score abierto

type Ultimo = { dia: string; ve: string; solo: boolean; claro: { cifrado: Record<string, unknown>; cifrado_admin?: Record<string, unknown>; copia_100x?: Record<string, unknown> } }

test('0.10 (D1): registration by fingerprint: the alta keeps what 100x sees and whether accounts combine; registro2 is not asked', async ($, on) => {
  // A server that still answers with a 0.9.x word (`numeros`): the alta keeps the new level (`organizacion`).
  const h = harness($, on, { key: true, r3: 'activa', ve: 'numeros' })
  await h.tenPrompts()
  await wait(() => h.sobres.length > 0)
  expect(h.calls.some(call => /registro2/.test(call.url))).toBe(false)
  const r3 = JSON.parse(h.calls.find(call => /registro3/.test(call.url))?.body ?? '{}') as Record<string, string>
  expect(r3.p_persona).toBe(PK)
  expect(r3.p_huella).toBe(huellaOrg(parseLlave(KEY_TEXT)!))
  expect(Object.keys(r3).sort()).toEqual(['p_clave_publica', 'p_huella', 'p_persona', 'p_prueba'])
  expect(h.mem.get('alta')).toMatchObject({ empresa: 'Acme SA', llave: 'tok-r3', ve_100x: 'organizacion', combina: true })
  expect(JSON.parse(h.calls.find(call => /x100_masters_envia/.test(call.url))?.body ?? '{}').p_llave).toBe('tok-r3')
})

test('0.10 (D1): registro3 without a company (`empresa: null`) goes on to registro2, then to the community, as in 0.9', async ($, on) => {
  const h = harness($, on, { key: true, r3: 'nula', empresaNula: true })
  await h.tenPrompts()
  await wait(() => h.calls.some(call => /registro_solo/.test(call.url)))
  expect(h.calls.some(call => /registro3/.test(call.url))).toBe(true)
  expect(h.calls.some(call => /registro2/.test(call.url))).toBe(true)
})

test('0.10 (D1): a server without registro3 (404, PGRST202) registers through registro2 unchanged; an old alta has no choice and is `todo`', async ($, on) => {
  const h = harness($, on, { key: true })
  await h.tenPrompts()
  await wait(() => h.sobres.length > 0)
  expect(h.mem.get('alta')).toMatchObject({ empresa: 'Acme SA', llave: 'tok-123' })
  expect((h.mem.get('alta') as { ve_100x?: string }).ve_100x).toBeUndefined()
  expect((h.mem.get('ultimoEnvio') as Ultimo).ve).toBe('todo')
})

const altaVieja = (ve: string) => ({ llave: 'tok-viejo', empresa: 'Acme SA', empresa_id: EMPRESA, ranking: 'Ranking Acme SA', perfil: false, interna: false, kid: 'k1', persona: PERSONA, personaK: PK, at: Date.now(), ve_100x: ve, combina: true })

test('0.10 (D15): an alta stored by 0.9.x or early 0.10 with `nombres` keeps working as `todo`', async ($, on) => {
  const h = harness($, on, { key: true, store: [['alta', altaVieja('nombres')], ['avisoVisto', 1]] })
  await h.tenPrompts()
  await wait(() => h.mem.get('ultimoEnvio') !== undefined)
  expect((h.mem.get('ultimoEnvio') as Ultimo).ve).toBe('todo')
  expect((h.mem.get('ultimoEnvio') as Ultimo).claro.copia_100x?.org).toBe('Acme SA')
})

test('0.10 (D15): an alta stored with `nada` keeps working as `anonimo` (and now sends the copy, with no organization)', async ($, on) => {
  const h = harness($, on, { key: true, store: [['alta', altaVieja('nada')], ['avisoVisto', 1]] })
  await h.tenPrompts()
  await wait(() => h.mem.get('ultimoEnvio') !== undefined)
  expect((h.mem.get('ultimoEnvio') as Ultimo).ve).toBe('anonimo')
  expect((h.mem.get('ultimoEnvio') as Ultimo).claro.copia_100x?.org).toBe('')
  expect(h.sobres.every(sobre => /^p1\./.test(sobre.copia_100x ?? ''))).toBe(true)
})

test('0.10 (D8, D2): the notice is shown once; the name leaves in the copy only from the next send, and only with `todo`', async ($, on) => {
  const h = harness($, on, { key: true, r3: 'activa', ve: 'todo' })
  await h.tenPrompts()
  await wait(() => h.mem.get('ultimoEnvio') !== undefined)
  expect(h.toasts.length).toBe(1)
  expect(h.toasts[0]).toMatch(/\/masters-datos/)
  expect(h.toasts[0]).toMatch(/\/masters-pausa/)
  expect(h.toasts[0]).toMatch(/nombre/)
  expect(typeof h.mem.get('avisoVisto')).toBe('number')
  // The first send is before the notice: no name in the copy.
  expect((h.mem.get('ultimoEnvio') as Ultimo).claro.copia_100x).not.toHaveProperty('nombre')
  await h.tenPrompts()
  await wait(() => ((h.mem.get('ultimoEnvio') as Ultimo).claro.copia_100x ?? {}).nombre !== undefined)
  expect((h.mem.get('ultimoEnvio') as Ultimo).claro.copia_100x?.nombre).toBe('Ana Ruiz')
  expect(h.toasts.length).toBe(1)
})

test('0.10 (D2): `organizacion` carries the organization and never the name', async ($, on) => {
  const org = harness($, on, { key: true, r3: 'activa', ve: 'organizacion', store: [['avisoVisto', 1]] })
  await org.tenPrompts()
  await wait(() => org.mem.get('ultimoEnvio') !== undefined)
  expect((org.mem.get('ultimoEnvio') as Ultimo).claro.copia_100x).not.toHaveProperty('nombre')
  expect((org.mem.get('ultimoEnvio') as Ultimo).claro.copia_100x?.org).toBe('Acme SA')
  expect(org.sobres.every(sobre => /^p1\./.test(sobre.copia_100x ?? ''))).toBe(true)
  expect(org.toasts.length).toBe(0)
})

test('0.10 (D17): with `anonimo` every envelope still carries a copy, with no organization and no name', async ($, on) => {
  const h = harness($, on, { key: true, r3: 'activa', ve: 'anonimo', store: [['avisoVisto', 1]] })
  await h.tenPrompts()
  await wait(() => h.sobres.length > 0)
  expect(h.sobres.every(sobre => /^p1\./.test(sobre.copia_100x ?? '') && /^s1\./.test(sobre.cifrado))).toBe(true)
  const copia = (h.mem.get('ultimoEnvio') as Ultimo).claro.copia_100x
  expect(copia?.org).toBe('')
  expect(copia).not.toHaveProperty('nombre')
})

test('0.10: the ranking answer carries the organization choice and the stored alta follows it', async ($, on) => {
  const h = harness($, on, { key: true, r3: 'activa', ve: 'organizacion' })
  await h.openPanel()
  await wait(() => h.mem.get('team') !== undefined)
  expect(h.mem.get('alta')).toMatchObject({ ve_100x: 'organizacion', combina: true })
})

test('0.10: /masters-datos shows the last send in plain, as it left, and what 100x sees; /masters-pausa stops the sends', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { key: true, r3: 'activa', ve: 'organizacion', store: [['avisoVisto', 1]] })
  const none = await h.comando('masters-datos', '')
  expect(none.text).toMatch(/Todavía no hay un envío/)
  await h.tenPrompts()
  await wait(() => h.mem.get('ultimoEnvio') !== undefined)
  const shown = (await h.comando('masters-datos', '')) as { text: string; isTextDisplayOnly?: boolean }
  expect(shown.isTextDisplayOnly).toBe(true)
  expect(shown.text).toMatch(/100x ve: organización\./)
  const json = shown.text.slice(shown.text.indexOf('{'), shown.text.lastIndexOf('}') + 1)
  const parsed = JSON.parse(json) as { cifrado: { nombre: string }; cifrado_admin: Record<string, unknown>; copia_100x: Record<string, unknown> }
  expect(parsed.cifrado.nombre).toBe('Ana Ruiz')
  expect(Object.keys(parsed.cifrado_admin).sort()).toEqual(['consumo', 'rol'])
  expect(parsed.copia_100x.seudo).toMatch(/^[0-9a-f]{32}$/)
  // A company member does not choose what 100x sees.
  expect(((await h.comando('masters-datos', '100x nada')) as { text: string }).text).toBe('Tu organización decide lo que ve 100x.')
  // Pause: nothing is sealed nor sent; `estado` only reports; the next call resumes.
  const before = h.sobres.length
  expect(((await h.comando('masters-pausa', '')) as { text: string }).text).toMatch(/en pausa/)
  expect(h.mem.get('pausa')).toBe(true)
  expect(((await h.comando('masters-pausa', 'estado')) as { text: string }).text).toMatch(/en pausa/)
  expect(h.mem.get('pausa')).toBe(true)
  await h.tenPrompts()
  await new Promise(resolve => setTimeout(resolve, 200))
  expect(h.sobres.length).toBe(before)
  expect(((await h.comando('masters-pausa', '')) as { text: string }).text).toBe('Envíos reanudados.')
  expect(h.mem.get('pausa')).toBe(false)
})

test('0.10: a person on their own chooses what 100x sees (`todo` by default); `anonimo` sends the copy with no organization and no name; accents are optional', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { key: false, store: [['avisoVisto', 1]] })
  expect(((await h.comando('masters-datos', '100x poco')) as { text: string }).text).toMatch(/Escribe/)
  await h.tenPrompts()
  await wait(() => h.mem.get('ultimoEnvio') !== undefined)
  expect((h.mem.get('ultimoEnvio') as Ultimo).ve).toBe('todo')
  expect((h.mem.get('ultimoEnvio') as Ultimo).solo).toBe(true)
  expect(((await h.comando('masters-datos', '100x nada')) as { text: string }).text).toMatch(/Escribe/)
  expect(((await h.comando('masters-datos', '100x Anónimo')) as { text: string }).text).toBe('100x ve ahora: anónimo.')
  expect(h.mem.get('ve100x')).toBe('anonimo')
  const before = h.sobres.length
  await h.tenPrompts()
  await wait(() => h.sobres.length > before)
  expect(h.sobres.slice(before).every(sobre => /^p1\./.test(sobre.copia_100x ?? ''))).toBe(true)
  expect(((h.mem.get('ultimoEnvio') as Ultimo).claro.copia_100x ?? {}).org).toBe('')
  // The old stored word of 0.9.x reads as the new level.
  h.mem.set('ve100x', 'nombres')
  expect(((await h.comando('masters-datos', '')) as { text: string }).text).toMatch(/100x ve: todo\./)
})

const SOLO_VIEJO = { llave: 'tok-solo-viejo', empresa: 'Comunidad', empresa_id: COMUNIDAD, personaK: PK, kid: 'k1', persona: PERSONA, perfil: false, interna: false, at: 1 }

test('0.10 (D14): with a valid organization alta the «Comunidad» token is retired once', async ($, on) => {
  const ok = harness($, on, { key: true, r3: 'activa', store: [['altaSolo', SOLO_VIEJO]] })
  await ok.tenPrompts()
  await wait(() => ok.mem.get('altaSolo') === null)
  expect(JSON.parse(ok.calls.find(call => /retira_solo/.test(call.url))?.body ?? '{}')).toEqual({ p_llave: 'tok-solo-viejo' })
  expect(typeof ok.mem.get('soloRetirado')).toBe('number')
})

test('0.10 (D14): a token the server no longer knows is dropped too', async ($, on) => {
  const h = harness($, on, { key: true, r3: 'activa', retira: 'invalida', store: [['altaSolo', SOLO_VIEJO]] })
  await h.tenPrompts()
  await wait(() => h.mem.get('altaSolo') === null)
  expect(typeof h.mem.get('soloRetirado')).toBe('number')
})

test('0.10 (D14): with the function missing (404) the token stays for later', async ($, on) => {
  const falta = harness($, on, { key: true, r3: 'activa', retira: 'falta', store: [['altaSolo', SOLO_VIEJO]] })
  await falta.tenPrompts()
  await wait(() => falta.calls.some(call => /retira_solo/.test(call.url)))
  await new Promise(resolve => setTimeout(resolve, 100))
  expect(falta.mem.get('altaSolo')).toMatchObject({ llave: 'tok-solo-viejo' })
  expect(falta.mem.get('soloRetirado')).toBeUndefined()
})

test('0.10 (D14): a person who is on their own is not retired from the community', async ($, on) => {
  const h = harness($, on, { key: false })
  await h.tenPrompts()
  await wait(() => h.sobres.length > 0)
  expect(h.calls.some(call => /retira_solo/.test(call.url))).toBe(false)
})

test('0.12: a past day resent by an account that hides its combined score carries its own score, never the combined one', async ($, on) => {
  const ayer = dayKey(Date.now() - DAY)
  const h = harness($, on, { key: true, store: [['scoreLog', { [ayer]: { real: 90, actual: 90, propio: 30, escala: SCALE_VERSION } }]] })
  await h.tenPrompts()
  await wait(() => h.sobres.length >= 2)
  const sobre = h.sobres.find(item => item.dia === ayer)!
  const claro = abre([parseLlave(KEY_TEXT)!], aadDe(EMPRESA, PK, 'claude-code', ayer, 'cifrado'), String(sobre.cifrado))
  expect(claro).toContain('"puntaje":30')
})
