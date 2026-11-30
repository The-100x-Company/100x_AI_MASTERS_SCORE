import { expect, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import { b64u, parseLlave } from './cripto'
import { personaOf } from './hash'
import { SCALE_VERSION, dayKey } from './score'
import { portalFiles } from './visuals'
import { syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'

// The whole mod against a pretend server: registration, sealed sending, sealed ranking. Keys are made for the test.
const KEY_BYTES = new Uint8Array(32).fill(5)
const KEY_TEXT = `k1.${b64u(KEY_BYTES)}`
const EMPRESA = '00000000-0000-4000-8000-0000000000cc'
const EMAIL = 'ana.ruiz@acme.com'
const PERSONA = personaOf(EMAIL)
const DAY = 86_400_000

type Sealed = { esquema: string; dia: string; herramienta: string; cifrado: string; cifrado_admin?: string; copia_100x: string; aporte_100x?: string; llave_id: string }
type Call = { url: string; body: string }

const reply = (value: unknown) => ({ value: { ok: true, status: 200, text: JSON.stringify(value), headers: {} } }) as never

const wait = async (until: () => boolean) => {
  for (let i = 0; i < 400 && !until(); i++) await new Promise(resolve => setTimeout(resolve, 5))
}

const harness = ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], options: { key: boolean; store?: [string, unknown][] }) => {
  const mem = new Map<string, unknown>([['barrido', 'v3'], ['areasFallo', Date.now()], ...(options.store ?? [])])
  const calls: Call[] = []
  const sobres: Sealed[] = []
  let registered = ''
  on('store.get', (_$, e) => ({ value: mem.get(e.key) }))
  on('store.set', (_$, e) => {
    mem.set(e.key, e.value)

    return { value: undefined }
  })
  on('session.identity', () => ({ value: { kind: 'claude.ai', email: EMAIL, organizationId: 'org-acme', isVerified: true } }))
  on('fs.read', (_$, e) => (options.key && /remote-settings\.json$/.test(e.path) ? { value: JSON.stringify({ env: { X100_SCORE_KEY: KEY_TEXT } }) } : { deny: 'no file' }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('prompt.submit', (_$, e) => ({ text: e.text }) as never)
  on('model.complete', () => ({ value: { isAnswered: true, text: '{"niveles":{"criterios":4}}', usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } }) as never)
  on('http.fetch', (_$, e) => {
    const body = String(e.init?.body ?? '')
    calls.push({ url: e.url, body })
    if (/registro2/.test(e.url)) {
      registered = body

      return reply({ llave: 'tok-123', empresa: 'Acme SA', empresa_id: EMPRESA, ranking: 'Ranking Acme SA', perfil: false, interna: false })
    }
    if (/x100_masters_envia/.test(e.url)) {
      const sent = (JSON.parse(body) as { p_sobres: Sealed[] }).p_sobres
      sobres.push(...sent)

      return reply({ guardados: sent.length })
    }
    if (/equipo2/.test(e.url)) {
      const last = new Map<string, Sealed>()
      for (const sobre of sobres) if ((last.get(sobre.herramienta)?.dia ?? '') <= sobre.dia) last.set(sobre.herramienta, sobre)
      const filas = [...last.values()].map(sobre => ({ persona: PERSONA, yo: true, herramienta: sobre.herramienta, dia: sobre.dia, enviado: '2026-11-29T10:00:00Z', cifrado: sobre.cifrado, cifrado_admin: sobre.cifrado_admin }))

      return reply({ empresa: 'Acme SA', empresa_id: EMPRESA, admin: true, corte: '2026-11-29T10:00:00Z', filas, combinado: null })
    }

    return { deny: 'unexpected' }
  })
  const submit = (text: string) => $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } } as never)
  const tenPrompts = async () => {
    for (let i = 0; i < 10; i++) await submit(`revisa el error ${i} del formulario de registro y dime cómo quedó`)
  }
  const openPanel = () => $.command.run({ command: 'masters', args: '' } as Parameters<typeof $.command.run>[0])

  return { mem, calls, sobres, registered: () => registered, tenPrompts, openPanel }
}

test('round trip: the mod registers with its public key, sends sealed envelopes and rebuilds the ranking from them', async ($, on) => {
  const past = [1, 2, 3].map(n => dayKey(Date.now() - n * DAY))
  const h = harness($, on, { key: true, store: [['scoreLog', Object.fromEntries(past.map((day, i) => [day, { real: 50 + i, actual: 40 + i, escala: SCALE_VERSION }]))]] })
  await h.tenPrompts()
  await wait(() => h.sobres.length >= 4)
  // Registration: the install's public key, never a private one, and the company is resolved by the server.
  const reg = JSON.parse(h.registered()) as Record<string, string>
  expect(reg.p_persona).toBe(PERSONA)
  expect(reg.p_dominio).toBe('acme.com')
  expect(reg.p_clave_publica).toMatch(/^[A-Za-z0-9_-]{43}$/)
  expect(h.mem.get('alta')).toMatchObject({ empresa: 'Acme SA', empresa_id: EMPRESA, perfil: false, interna: false, kid: 'k1', persona: PERSONA })
  // Sending: today's full envelope plus the three past days, once per install and key.
  const today = dayKey(Date.now())
  expect(h.sobres.map(sobre => sobre.dia).sort()).toEqual([...past, today].sort())
  expect(h.sobres.every(sobre => sobre.esquema === 'x100-masters/6' && sobre.herramienta === 'claude-code' && sobre.llave_id === 'k1')).toBe(true)
  expect(h.sobres.find(sobre => sobre.dia === today)?.cifrado_admin).toMatch(/^s1\./)
  expect(h.sobres.find(sobre => sobre.dia === past[0])?.cifrado_admin).toBeUndefined()
  expect(h.mem.get('reenvio')).toEqual(['k1@0.8'])
  expect(h.mem.get('outbox')).toEqual([])
  // What the server was given: no name, no score, no email, no key, nothing in plain besides the envelope frame.
  const envia = h.calls.filter(call => /x100_masters_envia/.test(call.url))
  expect(envia.length).toBeGreaterThan(0)
  for (const call of envia) {
    expect(JSON.parse(call.body).p_llave).toBe('tok-123')
    for (const secret of ['Ana Ruiz', 'Ana', 'ana.ruiz', EMAIL, 'puntaje', 'nombre', 'resumen', 'recomendaciones', 'consumo', b64u(KEY_BYTES)]) expect(call.body.includes(secret)).toBe(false)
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
  expect(typeof team.personas[0]?.resumen).toBe('string')
  expect(h.calls.filter(call => /equipo2/.test(call.url))[0]?.body).toBe(JSON.stringify({ p_llave: 'tok-123', p_rol: '' }))
  expect(parseLlave(KEY_TEXT)?.id).toBe('k1')
})

test('without the company key nothing is registered and no call leaves the computer', async ($, on) => {
  const h = harness($, on, { key: false })
  await h.tenPrompts()
  await h.openPanel()
  await new Promise(resolve => setTimeout(resolve, 150))
  expect(h.calls).toEqual([])
  expect(h.mem.get('alta')).toBeUndefined()
  expect(h.mem.get('outbox')).toBeUndefined()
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
