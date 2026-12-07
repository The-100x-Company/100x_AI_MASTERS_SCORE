import { expect, test, mock } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import { b64u, huellaDe, parseLlave, personaK, verificadorHex } from './cripto'
import { personaOf } from './hash'
import { almacenDe, conAjena, conLlave, fijaHome, homeOf, llavesDe, nombreOrg, sinAjena } from './llaves'
import { cleanPromptText } from './prompt-text'
import { personasVisores } from './visores'

// Keys per organization (0.7.1) and the `/masters-llave` command. Every key is made for the test.
const kText = (n: number, id = 'k1') => `${id}.${b64u(new Uint8Array(32).fill(n))}`
const K1 = kText(1)
const K2 = kText(2, 'k2')
const K3 = kText(3)
const PRIV = b64u(new Uint8Array(32).fill(9))
const env = (values: Record<string, string>) => JSON.stringify({ env: values })
const A = { org: 'org-a', interna: false }
const B = { org: 'org-b', interna: false }

// ---- Pure rules

// 0.10.1: a plugin read in place from a local folder (no git: a downloaded zip) has no `.claude` in its path.
test('homeOf: from the plugin path under .claude; from a local folder, the env home', () => {
  fijaHome(undefined)
  const synced = String.raw`C:\Users\ana\.claude\plugins\cache\synced\x100-masters\0.10.1`
  const local = String.raw`C:\Users\ana\Downloads\x100\plugins\x100-masters`
  expect(homeOf(synced)).toBe(String.raw`C:\Users\ana`)
  expect(homeOf('/home/ana/.claude/plugins/cache/ism-mods/x100-masters/0.10.1')).toBe('/home/ana')
  expect(homeOf(local)).toBe(local)
  fijaHome(String.raw`C:\Users\ana\ `.trim())
  expect(homeOf(local)).toBe(String.raw`C:\Users\ana`)
  expect(homeOf(synced)).toBe(String.raw`C:\Users\ana`)
  fijaHome(undefined)
})

test('two organizations on one computer do not share a key', () => {
  const almacen = almacenDe(JSON.stringify({ 'org-a': { X100_SCORE_KEY: K1 } }))
  expect(llavesDe('', '', almacen, A).actual?.id).toBe('k1')
  expect(llavesDe('', '', almacen, A).origen).toBe('equipo')
  const other = llavesDe('', '', almacen, B)
  expect(other.actual).toBeNull()
  expect(other.origen).toBe('ninguna')
})

test('Managed settings of the active organization win over the computer file and over settings.json', () => {
  const almacen = almacenDe(JSON.stringify({ 'org-a': { X100_SCORE_KEY: K2 } }))
  const got = llavesDe(env({ X100_SCORE_KEY: K1, X100_SCORE_KEY_PREV: K3 }), env({ X100_SCORE_KEY: K2 }), almacen, A)
  expect(got.origen).toBe('managed')
  expect(got.actual).toEqual(parseLlave(K1))
  expect(got.anterior).toEqual(parseLlave(K3))
  // Never a mix: a managed key does not borrow the PREV of another source.
  const mixed = llavesDe(env({ X100_SCORE_KEY: K1 }), '', almacenDe(JSON.stringify({ 'org-a': { X100_SCORE_KEY: K2, X100_SCORE_KEY_PREV: K3 } })), A)
  expect(mixed.anterior).toBeNull()
})

test('settings.json is the fallback of the first organization that used it and is ignored for any other', () => {
  const local = env({ X100_SCORE_KEY: K1 })
  const first = llavesDe('', local, {}, A)
  expect(first).toMatchObject({ origen: 'settings', reclama: 'org-a' })
  // Once the file says «_settings: org-a»: org-a keeps it, org-b does not get it.
  const claimed = almacenDe(JSON.stringify({ _settings: 'org-a' }))
  expect(llavesDe('', local, claimed, A).origen).toBe('settings')
  expect(llavesDe('', local, claimed, A).reclama).toBeUndefined()
  const second = llavesDe('', local, claimed, B)
  expect(second.actual).toBeNull()
  expect(second.origen).toBe('ninguna')
  // An account with no organization claims nothing.
  expect(llavesDe('', local, {}, { org: '', interna: false }).actual).toBeNull()
})

test('X100_SCORE_PRIVATE counts only when the registered company is the internal one', () => {
  const remote = env({ X100_SCORE_KEY: K1, X100_SCORE_PRIVATE: PRIV })
  expect(llavesDe(remote, '', {}, A).privada100x).toBeNull()
  expect(llavesDe(remote, '', {}, { org: 'org-a', interna: true }).privada100x).toEqual(new Uint8Array(32).fill(9))
  expect(llavesDe('', env({ X100_SCORE_PRIVATE: PRIV }), {}, { org: 'org-a', interna: true }).privada100x).toEqual(new Uint8Array(32).fill(9))
})

test('a new key under another id sends the old one to PREV; the same id only rewrites; the file keeps only well-formed entries', () => {
  const first = conLlave({}, 'org-a', K1)
  expect(first.rotada).toBe(false)
  expect(first.almacen['org-a']).toEqual({ X100_SCORE_KEY: K1 })
  const rotated = conLlave(first.almacen, 'org-a', K2)
  expect(rotated.rotada).toBe(true)
  expect(rotated.almacen['org-a']).toEqual({ X100_SCORE_KEY: K2, X100_SCORE_KEY_PREV: K1 })
  const same = conLlave(rotated.almacen, 'org-a', K2)
  expect(same.rotada).toBe(false)
  expect(same.almacen['org-a']).toEqual({ X100_SCORE_KEY: K2, X100_SCORE_KEY_PREV: K1 })
  expect(conLlave(rotated.almacen, 'org-b', K3).almacen['org-a']).toEqual({ X100_SCORE_KEY: K2, X100_SCORE_KEY_PREV: K1 })
  expect(almacenDe('{')).toEqual({})
  expect(almacenDe(JSON.stringify({ x: 'texto', y: [], z: { otra: 1 } }))).toEqual({})
})

test('a key or the command line never reaches the evaluators', () => {
  expect(cleanPromptText(`/masters-llave ${K1}`)).toBe('')
  expect(cleanPromptText(`  /masters-llave ${K1}`)).toBe('')
  expect(cleanPromptText(`mi llave es ${K1} guárdala`)).toBe('mi llave es [llave] guárdala')
  expect(cleanPromptText('/masters-llaves otra cosa')).toBe('/masters-llaves otra cosa')
})

// ---- The mod against a pretend server

const EMPRESA = '00000000-0000-4000-8000-0000000000ee'
const DAY = 86_400_000
const wait = async (until: () => boolean) => {
  for (let i = 0; i < 400 && !until(); i++) await new Promise(resolve => setTimeout(resolve, 5))
}
const reply = (value: unknown) => ({ value: { ok: true, status: 200, text: JSON.stringify(value), headers: {} } }) as never

type Options = { email: string; org: string; registered?: boolean; acepta?: string[]; orgEstado?: string; settings?: string; remote?: string; files?: [string, string][]; ilegibles?: string[]; sinEscritura?: boolean; store?: [string, unknown][]; nuevo?: boolean }
const harness = ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], options: Options) => {
  const mem = new Map<string, unknown>([['barrido', 'v3'], ['areasFallo', Date.now()], ...(options.store ?? [])])
  const files = new Map<string, string>(options.files ?? [])
  const writes: { path: string; text: string }[] = []
  const calls: { url: string; body: string }[] = []
  let registers = 0
  // 0.10: `nuevo` = a server that has registro3 and alta_org (0015 applied): the organization exists once an admin creates it.
  let creada = false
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
  on('session.identity', () => ({ value: { kind: 'claude.ai', email: options.email, organizationId: options.org, isVerified: true } }))
  // 0.9.2 (CR4): `ilegibles`: files that exist but whose read fails (another process holds them).
  on('fs.exists', (_$, e) => ({ value: files.has((/[\\/]([^\\/]+)$/.exec(e.path)?.[1] ?? '').toLowerCase()) }))
  on('fs.read', (_$, e) => {
    const name = (/[\\/]([^\\/]+)$/.exec(e.path)?.[1] ?? '').toLowerCase()
    if ((options.ilegibles ?? []).includes(name)) return { deny: 'busy' }
    if (files.has(name)) return { value: files.get(name) as string }
    if (name === 'remote-settings.json' && options.remote !== undefined) return { value: options.remote }
    if (name === 'settings.json' && options.settings !== undefined) return { value: options.settings }

    return { deny: 'no file' }
  })
  on('fs.write', (_$, e) => {
    if (options.sinEscritura === true) return { deny: 'the host refuses writes under ~/.claude' }
    writes.push({ path: e.path, text: e.text })
    files.set((/[\\/]([^\\/]+)$/.exec(e.path)?.[1] ?? '').toLowerCase(), e.text)

    return { value: undefined }
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('prompt.submit', (_$, e) => ({ text: e.text }) as never)
  on('model.complete', () => ({ value: { isAnswered: true, text: '{"niveles":{"criterios":4}}', usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } }) as never)
  on('http.fetch', async (_$, e) => {
    const body = String(e.init?.body ?? '')
    calls.push({ url: e.url, body })
    if (/x100_masters_registro3/.test(e.url)) {
      if (options.nuevo !== true) return { value: { ok: false, status: 404, text: '{"code":"PGRST202","message":"Could not find the function public.x100_masters_registro3"}', headers: {} } } as never
      if (options.registered === false && !creada) return reply({ empresa: null })
      registers += 1

      return reply({ llave: `tok-${registers}`, empresa: 'Acme SA', empresa_id: EMPRESA, ranking: 'Ranking Acme SA', perfil: false, interna: false, ve_100x: 'nombres', combina: true })
    }
    if (/x100_masters_alta_org$/.test(e.url)) {
      if (options.nuevo !== true) return { value: { ok: false, status: 404, text: '{"code":"PGRST202","message":"Could not find the function public.x100_masters_alta_org"}', headers: {} } } as never
      creada = true

      return reply({ estado: 'activa', empresa_id: EMPRESA })
    }
    if (/registro2/.test(e.url)) {
      registers += 1
      await new Promise(resolve => setTimeout(resolve, 20)) // slow enough for other callers to overlap
      // `acepta`: the company keys this pretend server knows. The proof is read from persona_k, which is derived from the key.
      if (options.acepta !== undefined) {
        const sent = (JSON.parse(String(e.init?.body ?? '{}')) as { p_persona?: string }).p_persona
        if (!options.acepta.some(known => personaK(parseLlave(known)!, personaOf(options.email)) === sent)) return { value: { ok: false, status: 400, text: '{"message":"llave de empresa no coincide"}', headers: {} } } as never
      }
      if (options.registered === false && !creada) return reply({ empresa: null })

      return reply({ llave: `tok-${registers}`, empresa: 'Acme SA', empresa_id: EMPRESA, ranking: 'Ranking Acme SA', perfil: false, interna: false })
    }
    if (/alta_organizacion/.test(e.url)) return reply({ estado: options.orgEstado ?? 'pendiente', empresa_id: EMPRESA })
    if (/registro_solo/.test(e.url)) return reply({ llave: 'tok-solo', empresa: 'Comunidad', empresa_id: '00000000-0000-4000-8000-0000000000dd', ranking: null, perfil: false, interna: false, solo: true })
    if (/x100_masters_envia/.test(e.url)) return reply({ guardados: 1 })
    if (/x100_masters_visores/.test(e.url)) return reply({ visores: (JSON.parse(body) as { p_personas: string[] }).p_personas.length })
    if (/equipo2/.test(e.url)) return reply({ empresa: 'Acme SA', empresa_id: EMPRESA, admin: false, corte: '2026-11-29T10:00:00Z', filas: [], combinado: null })

    return { deny: 'unexpected' }
  })
  const command = (args: string) => $.command.run({ command: 'masters-llave', args } as Parameters<typeof $.command.run>[0])
  const everything = () => JSON.stringify([...mem.entries()]) + calls.map(call => call.body).join('') + writes.filter(write => !/x100-score-keys\.json$/.test(write.path)).map(write => write.text).join('')

  const comando = (name: string, args: string) => $.command.run({ command: name, args } as Parameters<typeof $.command.run>[0])

  return { mem, files, writes, calls, toasts, registers: () => registers, command, comando, everything, openPanel: () => $.command.run({ command: 'masters', args: '' } as Parameters<typeof $.command.run>[0]) }
}

const keysFile = (h: ReturnType<typeof harness>) => JSON.parse(h.files.get('x100-score-keys.json') ?? '{}') as Record<string, { X100_SCORE_KEY?: string; X100_SCORE_KEY_PREV?: string }>

test('/masters-llave saves the key under the active organization, rotates to PREV and leaves the key nowhere else', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'luz.paz@acme.com', org: 'org-acme' })
  const first = await h.command(K1)
  expect(first.text).toBe('Llave k1 guardada para Acme SA')
  expect(first.isTextDisplayOnly).toBe(true)
  expect(keysFile(h)['org-acme']).toEqual({ X100_SCORE_KEY: K1 })
  // The registration was asked with the new key, and what was sent in this computer carries no key.
  await wait(() => h.calls.some(call => /equipo2/.test(call.url)))
  expect(h.registers()).toBe(1)
  expect(h.mem.get('alta')).toMatchObject({ kid: 'k1', persona: personaOf('luz.paz@acme.com'), empresa_id: EMPRESA })
  const second = await h.command(`\`${K2}\``)
  expect(second.text).toBe('Llave k2 guardada para Acme SA')
  expect(keysFile(h)['org-acme']).toEqual({ X100_SCORE_KEY: K2, X100_SCORE_KEY_PREV: K1 })
  expect(h.mem.get('alta')).toMatchObject({ kid: 'k2' })
  for (const secret of [K1, K2, b64u(new Uint8Array(32).fill(1)), b64u(new Uint8Array(32).fill(2))]) expect(h.everything().includes(secret)).toBe(false)
  // Only the keys file was written.
  expect(h.writes.every(write => /x100-score-keys\.json$/.test(write.path))).toBe(true)
})

test('/masters-llave rejects malformed keys and accounts of no registered company, and writes nothing', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const options: Options = { email: 'luz.paz@acme.com', org: 'org-acme' }
  const h = harness($, on, options)
  for (const bad of ['k1.corta', 'hola', 'k1', `x.${b64u(new Uint8Array(31))}`, `K1.${b64u(new Uint8Array(32))}`])
    expect((await h.command(bad)).text).toBe('Llave no válida')
  expect(h.writes).toEqual([])
  expect(h.registers()).toBe(0)
  options.email = 'sin.alta@otra.com'
  options.org = 'org-otra'
  options.registered = false
  expect((await h.command(K3)).text).toBe('Esta cuenta no pertenece a una empresa registrada')
  expect(h.writes).toEqual([])
})

test('/masters-llave with no argument says where the key is read from, never its value', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const options: Options = { email: 'luz.paz@acme.com', org: 'org-acme' }
  const h = harness($, on, options)
  expect((await h.command('')).text).toMatch(/Sin llave/)
  options.remote = env({ X100_SCORE_KEY: K1 })
  const said = (await h.command('   ')).text as string
  expect(said).toMatch(/k1/)
  expect(said).toMatch(/Managed settings/)
  expect(said.includes(b64u(new Uint8Array(32).fill(1)))).toBe(false)
  options.remote = undefined
  h.files.set('x100-score-keys.json', JSON.stringify({ 'org-acme': { X100_SCORE_KEY: K2 } }))
  expect((await h.command('')).text).toMatch(/k2.*este equipo/)
  h.files.clear()
  options.settings = env({ X100_SCORE_KEY: K3 })
  expect((await h.command('')).text).toMatch(/settings\.json/)
  // The first read claimed settings.json for org-acme; the account of another organization on this computer sees no key.
  expect(JSON.parse(h.files.get('x100-score-keys.json') ?? '{}')._settings).toBe('org-acme')
  options.org = 'org-otra'
  expect((await h.command('')).text).toMatch(/Sin llave/)
})

test('a key saved for one organization is not used by the account of another', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'luz.paz@otra.com', org: 'org-otra', files: [['x100-score-keys.json', JSON.stringify({ 'org-acme': { X100_SCORE_KEY: K1 } })]] })
  await h.openPanel()
  await new Promise(resolve => setTimeout(resolve, 100))
  expect(h.calls).toEqual([])
  expect((await h.command('')).text).toMatch(/Sin llave/)
})

test('the install registers once: concurrent callers share one registration', async ($, on) => {
  const h = harness($, on, { email: 'rosa.gil@acme.com', org: 'org-acme', remote: env({ X100_SCORE_KEY: K1 }) })
  await Promise.all([h.openPanel(), h.openPanel(), h.openPanel()])
  for (let i = 0; i < 10; i++) await $.prompt.submit({ text: `revisa el error ${i} del formulario de registro y dime cómo quedó`, wait: false, origin: { kind: 'composer' } } as never)
  await wait(() => h.calls.some(call => /x100_masters_envia/.test(call.url)))
  await wait(() => h.calls.some(call => /equipo2/.test(call.url)))
  expect(h.registers()).toBe(1)
})

test('a restart with a valid registration for this person and key id asks for none', async ($, on) => {
  const alta = { llave: 'tok-previo', empresa: 'Acme SA', empresa_id: EMPRESA, ranking: 'Ranking Acme SA', perfil: false, interna: false, kid: 'k1', persona: personaOf('mia.sol@acme.com'), personaK: personaK(parseLlave(K1)!, personaOf('mia.sol@acme.com')), at: Date.now() - 3 * DAY }
  const h = harness($, on, { email: 'mia.sol@acme.com', org: 'org-acme', remote: env({ X100_SCORE_KEY: K1 }), store: [['alta', alta]] })
  await Promise.all([h.openPanel(), h.openPanel()])
  for (let i = 0; i < 10; i++) await $.prompt.submit({ text: `revisa el error ${i} del formulario de registro y dime cómo quedó`, wait: false, origin: { kind: 'composer' } } as never)
  await wait(() => h.calls.some(call => /x100_masters_envia/.test(call.url)))
  await wait(() => h.calls.some(call => /equipo2/.test(call.url)))
  expect(h.registers()).toBe(0)
  expect(h.calls.some(call => /registro2/.test(call.url))).toBe(false)
  expect(JSON.parse(h.calls.find(call => /x100_masters_envia/.test(call.url))?.body ?? '{}').p_llave).toBe('tok-previo')
})

test('an account that comes back finds its own registration: switching accounts does not register again', async ($, on) => {
  const options: Options = { email: 'ana.uno@acme.com', org: 'org-acme', remote: env({ X100_SCORE_KEY: K1 }) }
  const h = harness($, on, options)
  await h.openPanel()
  await wait(() => (h.mem.get('alta') as { empresa_id?: string } | undefined)?.empresa_id !== undefined)
  const first = h.mem.get('alta')
  expect(h.registers()).toBe(1)
  options.email = 'ana.dos@otra.com'
  options.org = 'org-otra'
  options.remote = env({ X100_SCORE_KEY: K3 })
  await h.mem.set('team', { at: 0, team: null })
  await h.openPanel()
  await wait(() => (h.mem.get('alta') as { persona?: string }).persona === personaOf('ana.dos@otra.com'))
  expect(h.registers()).toBe(2)
  options.email = 'ana.uno@acme.com'
  options.org = 'org-acme'
  options.remote = env({ X100_SCORE_KEY: K1 })
  await h.mem.set('team', { at: 0, team: null })
  await h.openPanel()
  await wait(() => (h.mem.get('alta') as { persona?: string }).persona === personaOf('ana.uno@acme.com'))
  await wait(() => h.calls.filter(call => /equipo2/.test(call.url)).length >= 3)
  expect(h.registers()).toBe(2)
  expect(h.mem.get('alta')).toEqual(first)
})

// ---- Two organizations on one computer (handover 4.1): a Managed-settings key that is not the active organization's

// Two companies' first keys are both «k1»: only the bytes tell them apart.
const K100X = kText(7)
const KISMO = kText(8)
const ISMO = { org: 'org-ismo', interna: false }
const HOY = 1_800_000_000_000

test('a managed key the server refused for this organization is skipped; the file entry of the organization takes over', () => {
  const almacen = almacenDe(JSON.stringify({ 'org-ismo': { X100_SCORE_KEY: KISMO } }))
  // Before any refusal the managed key still wins (a rotation by the admin must keep working).
  expect(llavesDe(env({ X100_SCORE_KEY: K100X }), '', almacen, ISMO, HOY)).toMatchObject({ origen: 'managed' })
  const { almacen: marked } = conAjena(almacen, 'org-ismo', parseLlave(K100X)!, HOY)
  const got = llavesDe(env({ X100_SCORE_KEY: K100X, X100_SCORE_KEY_PREV: K3 }), '', marked, ISMO, HOY + 1000)
  expect(got.origen).toBe('equipo')
  expect(got.actual).toEqual(parseLlave(KISMO))
  expect(got.anterior).toBeNull()
  // The refusal belongs to that organization only, and to that key only: another key from Managed settings is tried.
  expect(llavesDe(env({ X100_SCORE_KEY: K100X }), '', marked, { org: 'org-100x', interna: false }, HOY + 1000).origen).toBe('managed')
  expect(llavesDe(env({ X100_SCORE_KEY: K2 }), '', marked, ISMO, HOY + 1000).origen).toBe('managed')
  // It is asked again after three days.
  expect(llavesDe(env({ X100_SCORE_KEY: K100X }), '', marked, ISMO, HOY + 4 * 86_400_000).origen).toBe('managed')
  // settings.json goes the same way, and a refused key leaves the account with none rather than a wrong one.
  expect(llavesDe('', env({ X100_SCORE_KEY: K100X }), almacenDe(JSON.stringify({ _settings: 'org-ismo' })), ISMO, HOY).origen).toBe('settings')
  const bare = conAjena({ _settings: 'org-ismo' }, 'org-ismo', parseLlave(K100X)!, HOY).almacen
  expect(llavesDe(env({ X100_SCORE_KEY: K100X }), env({ X100_SCORE_KEY: K100X }), bare, ISMO, HOY + 1000).actual).toBeNull()
})

test('the memory of refused keys keeps the key and the other entries, holds a fingerprint and never the key', () => {
  const base = almacenDe(JSON.stringify({ 'org-ismo': { X100_SCORE_KEY: KISMO, X100_SCORE_KEY_PREV: K2 }, 'org-100x': { X100_SCORE_KEY: K100X }, _settings: 'org-100x' }))
  const marked = conAjena(base, 'org-ismo', parseLlave(K3)!, HOY).almacen
  expect(marked['org-100x']).toEqual({ X100_SCORE_KEY: K100X })
  expect(marked._settings).toBe('org-100x')
  const again = almacenDe(JSON.stringify(marked))
  expect(llavesDe(env({ X100_SCORE_KEY: K3 }), '', again, ISMO, HOY + 1000).origen).toBe('equipo')
  const text = JSON.stringify(marked)
  expect(text.includes(b64u(new Uint8Array(32).fill(3)))).toBe(false)
  expect(text.includes(huellaDe(parseLlave(K3)!))).toBe(true)
  // A new key typed with /masters-llave keeps the memory.
  const typed = conLlave(marked, 'org-ismo', K100X).almacen
  expect(typed['org-ismo']).toMatchObject({ X100_SCORE_KEY: K100X })
  expect(llavesDe(env({ X100_SCORE_KEY: K3 }), '', typed, ISMO, HOY + 1000).origen).toBe('equipo')
  // An old entry made only of refusals (no key) survives the read and holds no key.
  const only = conAjena({}, 'org-x', parseLlave(K1)!, HOY).almacen
  expect(almacenDe(JSON.stringify(only))).toEqual(only)
  expect(llavesDe('', '', only, { org: 'org-x', interna: false }).actual).toBeNull()
  expect(huellaDe(parseLlave(K100X)!)).not.toBe(huellaDe(parseLlave(KISMO)!))
})

test('the ISMO account on a computer whose Managed settings still hold 100x\'s key registers with its own key', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, {
    email: 'luz.paz@ismo-prueba.test',
    org: 'org-ismo',
    remote: env({ X100_SCORE_KEY: K100X }),
    files: [['x100-score-keys.json', JSON.stringify({ 'org-ismo': { X100_SCORE_KEY: KISMO } })]],
    acepta: [KISMO],
  })
  await h.openPanel()
  await wait(() => (h.mem.get('alta') as { llave?: string } | undefined)?.llave !== undefined)
  const alta = h.mem.get('alta') as { llave?: string; kid?: string; personaK?: string; rechazo?: string }
  expect(alta.rechazo).toBeUndefined()
  expect(alta.llave).toBeDefined()
  expect(alta.personaK).toBe(personaK(parseLlave(KISMO)!, personaOf('luz.paz@ismo-prueba.test')))
  // One refusal (the stale key), one registration (its own); nothing else asked for the wrong key again.
  expect(h.registers()).toBe(2)
  await wait(() => h.calls.some(call => /equipo2/.test(call.url)))
  expect(h.calls.some(call => /equipo2/.test(call.url))).toBe(true)
  expect(JSON.stringify(keysFile(h)['org-ismo'])).toContain(KISMO)
  // The next read does not try the stale key again.
  await $.prompt.submit({ text: 'revisa el error del formulario de registro y dime cómo quedó', wait: false, origin: { kind: 'composer' } } as never)
  await new Promise(resolve => setTimeout(resolve, 100))
  expect(h.registers()).toBe(2)
  for (const secret of [K100X, KISMO, b64u(new Uint8Array(32).fill(7)), b64u(new Uint8Array(32).fill(8))]) expect(h.everything().includes(secret)).toBe(false)
})

test('/masters-llave in the ISMO account wins over 100x\'s managed key even when both are «k1»', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'luz.paz@ismo-prueba.test', org: 'org-ismo', remote: env({ X100_SCORE_KEY: K100X }), acepta: [KISMO] })
  const said = await h.command(KISMO)
  expect(said.text).toBe('Llave k1 guardada para Acme SA')
  expect(keysFile(h)['org-ismo']?.X100_SCORE_KEY).toBe(KISMO)
  await wait(() => h.calls.some(call => /equipo2/.test(call.url)))
  expect((h.mem.get('alta') as { personaK?: string }).personaK).toBe(personaK(parseLlave(KISMO)!, personaOf('luz.paz@ismo-prueba.test')))
  expect((await h.command('')).text).toMatch(/este equipo/)
})

test('a managed key that is right for the company is not set aside: it still wins over /masters-llave', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'luz.paz@acme.com', org: 'org-acme', remote: env({ X100_SCORE_KEY: K2 }), acepta: [K1, K2] })
  const said = await h.command(K1)
  expect(said.text).toMatch(/k2/)
  expect(said.text).toMatch(/Managed settings/i)
})

// ---- 0.9.0: open registration (a person on their own, a company by self-service)

const ADMIN = JSON.stringify({ oauthAccount: { emailAddress: 'jefa.nueva@empresanueva.test', organizationUuid: 'org-nueva-0001', organizationRole: 'admin' } })
const nueva = (over: Partial<Options> = {}) => ({ email: 'jefa.nueva@empresanueva.test', org: 'org-nueva-0001', registered: false, files: [['.claude.json', ADMIN]] as [string, string][], ...over })

test('an admin who pastes a key on an account whose company is unknown asks for the company: 100x confirms it, the key is kept', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, nueva())
  const said = (await h.command(K3)).text as string
  expect(said).toMatch(/por confirmar/)
  expect(said).toMatch(/empresanueva\.test/)
  const ask = h.calls.find(call => /alta_organizacion/.test(call.url))
  expect(JSON.parse(ask?.body ?? '{}')).toEqual({ p_dominio: 'empresanueva.test', p_organizacion: 'org-nueva-0001', p_verificador: verificadorHex(parseLlave(K3)!) })
  // What went out is the verifier, never the key; the key stays on this computer for when 100x approves.
  expect(h.calls.map(call => call.body).join('').includes(b64u(new Uint8Array(32).fill(3)))).toBe(false)
  expect(keysFile(h)['org-nueva-0001']).toEqual({ X100_SCORE_KEY: K3 })
})

test('who is not an admin, a free-mail account or a domain that already has its company asks for nothing and saves nothing', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const member = harness($, on, nueva({ files: [['.claude.json', JSON.stringify({ oauthAccount: { organizationRole: 'user' } })]] }))
  expect((await member.command(K3)).text).toBe('Esta cuenta no pertenece a una empresa registrada')
  expect(member.calls.some(call => /alta_organizacion/.test(call.url))).toBe(false)
  expect(member.files.has('x100-score-keys.json')).toBe(false)
})

test('free-mail accounts and domains that already exist are not asked for', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const free = harness($, on, nueva({ email: 'jefa@gmail.com' }))
  expect((await free.command(K3)).text).toBe('Esta cuenta no pertenece a una empresa registrada')
  expect(free.calls.some(call => /alta_organizacion/.test(call.url))).toBe(false)
})

test('a domain that already has its company: the key is not saved and the person is told to ask their admin', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, nueva({ orgEstado: 'existe' }))
  expect((await h.command(K3)).text).toMatch(/ya está dado de alta con otra llave/)
  expect(h.files.has('x100-score-keys.json')).toBe(false)
})

test('the ISMO account on a computer whose Managed settings hold 100x\'s key, with no key of its own, is on its own until it pastes one', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'luz.paz@ismo-prueba.test', org: 'org-ismo', remote: env({ X100_SCORE_KEY: K100X }), acepta: [KISMO] })
  for (let i = 0; i < 10; i++) await $.prompt.submit({ text: `revisa el error ${i} del formulario de registro y dime cómo quedó`, wait: false, origin: { kind: 'composer' } } as never)
  await wait(() => h.calls.some(call => /registro_solo/.test(call.url)))
  expect(h.calls.some(call => /registro_solo/.test(call.url))).toBe(true)
  expect(h.registers()).toBe(1)
  expect((await h.command('')).text).toMatch(/modo personal/)
})

// ---- 0.9.2 (CR4): a key file that exists but cannot be read or understood is never rewritten

const ARCHIVO = 'x100-score-keys.json'
const MEDIAS = `{\n  "org-acme": {\n    "X100_SCORE_KEY": "${K1.slice(0, 20)}`
const NO_GUARDA = 'No se pudo guardar la llave en este equipo. Vuelve a intentarlo.'

test('0.9.2: /masters-llave sets a damaged key file aside as .corrupto and saves the pasted key', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'luz.paz@acme.com', org: 'org-acme', files: [[ARCHIVO, MEDIAS]] })
  expect((await h.command(K2)).text).toBe('Llave k2 guardada para Acme SA')
  expect(h.files.get(`${ARCHIVO}.corrupto`)).toBe(MEDIAS)
  expect(keysFile(h)['org-acme']).toEqual({ X100_SCORE_KEY: K2 })
})

test('0.9.2: a key file with a BOM (PowerShell 5.1) is read as it is, not as damaged', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'luz.paz@acme.com', org: 'org-acme', files: [[ARCHIVO, '﻿' + JSON.stringify({ 'org-otra': { X100_SCORE_KEY: K1 } })]] })
  expect((await h.command(K2)).text).toBe('Llave k2 guardada para Acme SA')
  expect(h.files.get(`${ARCHIVO}.corrupto`)).toBeUndefined()
  expect(keysFile(h)).toMatchObject({ 'org-otra': { X100_SCORE_KEY: K1 }, 'org-acme': { X100_SCORE_KEY: K2 } })
})

test('0.9.2: a key file that exists but whose read fails is not rewritten; a file that is not there is created', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const busy = harness($, on, { email: 'luz.paz@acme.com', org: 'org-acme', files: [[ARCHIVO, JSON.stringify({ 'org-acme': { X100_SCORE_KEY: K1 } })]], ilegibles: [ARCHIVO] })
  expect((await busy.command(K2)).text).toBe(NO_GUARDA)
  expect(busy.writes).toEqual([])
})

test('0.9.2: a key file that is not there is created', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const missing = harness($, on, { email: 'luz.paz@acme.com', org: 'org-acme' })
  expect((await missing.command(K2)).text).toBe('Llave k2 guardada para Acme SA')
  expect(keysFile(missing)['org-acme']).toEqual({ X100_SCORE_KEY: K2 })
})

test('0.9.2: a person with no key does not get a new personal key while the key file cannot be read', async ($, on) => {
  const h = harness($, on, { email: 'ana.ruiz@acme.com', org: 'org-acme', files: [[ARCHIVO, MEDIAS]] })
  for (let i = 0; i < 10; i++) await $.prompt.submit({ text: `revisa el error ${i} del formulario de registro y dime cómo quedó`, wait: false, origin: { kind: 'composer' } } as never)
  await new Promise(resolve => setTimeout(resolve, 200))
  expect(h.writes).toEqual([])
  expect(h.calls.some(call => /registro_solo/.test(call.url))).toBe(false)
  expect(h.files.get(ARCHIVO)).toBe(MEDIAS)
})

test('0.9.2: noting a refused managed key or claiming settings.json never rewrites an unreadable key file', async ($, on) => {
  const refused = harness($, on, { email: 'luz.paz@ismo-prueba.test', org: 'org-ismo', remote: env({ X100_SCORE_KEY: K100X }), files: [[ARCHIVO, MEDIAS]], acepta: [KISMO] })
  await refused.openPanel()
  await wait(() => refused.registers() >= 1)
  await new Promise(resolve => setTimeout(resolve, 100))
  expect(refused.writes).toEqual([])
})

test('0.9.2: claiming settings.json never rewrites an unreadable key file', async ($, on) => {
  const claims = harness($, on, { email: 'luz.paz@acme.com', org: 'org-acme', settings: env({ X100_SCORE_KEY: K1 }), files: [[ARCHIVO, MEDIAS]] })
  await claims.command('')
  expect(claims.writes).toEqual([])
  expect(claims.files.get(ARCHIVO)).toBe(MEDIAS)
})

// ---- 0.9.2 (CR3): a refused managed key is asked again once a day, and forgotten when the server takes it

test('0.9.2: a key the server refused is skipped for one day, not three; the fingerprint goes when the server takes the key', () => {
  const almacen = almacenDe(JSON.stringify({ 'org-ismo': { X100_SCORE_KEY: KISMO } }))
  const { almacen: marked } = conAjena(almacen, 'org-ismo', parseLlave(K100X)!, HOY)
  expect(llavesDe(env({ X100_SCORE_KEY: K100X }), '', marked, ISMO, HOY + DAY / 2).origen).toBe('equipo')
  expect(llavesDe(env({ X100_SCORE_KEY: K100X }), '', marked, ISMO, HOY + DAY + 1000).origen).toBe('managed')
  // The server took it: only its fingerprint goes; the key of the file stays; nothing to do when it was not marked.
  const cleared = sinAjena(marked, 'org-ismo', parseLlave(K100X)!)
  expect(cleared?.['org-ismo']).toEqual({ X100_SCORE_KEY: KISMO })
  expect(sinAjena(almacen, 'org-ismo', parseLlave(K100X)!)).toBeNull()
  const other = conAjena(marked, 'org-ismo', parseLlave(K3)!, HOY).almacen
  const one = sinAjena(other, 'org-ismo', parseLlave(K100X)!)?.['org-ismo']
  expect(typeof one === 'object' ? Object.keys(one.ajenas ?? {}) : []).toEqual([huellaDe(parseLlave(K3)!)])
  // An entry that held nothing else is dropped, never left as «ajenas: {}».
  const solo = sinAjena(conAjena({}, 'org-x', parseLlave(K1)!, HOY).almacen, 'org-x', parseLlave(K1)!)
  expect(solo).toEqual({})
})

test('0.9.2: a managed key refused two days ago is tried again, the server takes it, and it is no longer remembered as foreign', async ($, on) => {
  const h = harness($, on, {
    email: 'luz.paz@ismo-prueba.test',
    org: 'org-ismo',
    remote: env({ X100_SCORE_KEY: K100X }),
    files: [[ARCHIVO, JSON.stringify({ 'org-ismo': { X100_SCORE_KEY: KISMO, ajenas: { [huellaDe(parseLlave(K100X)!)]: Date.now() - 2 * DAY } } })]],
    acepta: [K100X, KISMO],
  })
  await h.openPanel()
  await wait(() => (h.mem.get('alta') as { llave?: string } | undefined)?.llave !== undefined)
  expect(h.mem.get('alta')).toMatchObject({ personaK: personaK(parseLlave(K100X)!, personaOf('luz.paz@ismo-prueba.test')) })
  await wait(() => !(h.files.get(ARCHIVO) ?? '').includes('ajenas'))
  expect(keysFile(h)['org-ismo']).toEqual({ X100_SCORE_KEY: KISMO })
})

test('0.9.2: a member whose key of the file the server refuses is not moved to the community, even with a managed key marked as foreign', async ($, on) => {
  const h = harness($, on, {
    email: 'luz.paz@ismo-prueba.test',
    org: 'org-ismo',
    remote: env({ X100_SCORE_KEY: K100X }),
    files: [[ARCHIVO, JSON.stringify({ 'org-ismo': { X100_SCORE_KEY: KISMO, ajenas: { [huellaDe(parseLlave(K100X)!)]: Date.now() - 1000 } } })]],
    acepta: [],
  })
  for (let i = 0; i < 10; i++) await $.prompt.submit({ text: `revisa el error ${i} del formulario de registro y dime cómo quedó`, wait: false, origin: { kind: 'composer' } } as never)
  await new Promise(resolve => setTimeout(resolve, 250))
  expect(h.registers()).toBeGreaterThan(0)
  expect(h.calls.some(call => /registro_solo|x100_masters_envia/.test(call.url))).toBe(false)
  expect(h.mem.get('altaSolo')).toBeUndefined()
})

// ---- 0.9.2 (CR17): a host that refuses the write is answered with one line, and nothing else runs

test('0.9.2: /masters-llave with a host that denies the write says it could not save and sends nothing', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'luz.paz@acme.com', org: 'org-acme', sinEscritura: true })
  const said = await h.command(K2)
  expect(said.text).toBe(NO_GUARDA)
  expect(said.isTextDisplayOnly).toBe(true)
  await new Promise(resolve => setTimeout(resolve, 100))
  expect(h.calls.some(call => /x100_masters_envia|equipo2/.test(call.url))).toBe(false)
})

test('0.9.2: the same for the request of a new company: no «solicitada» line when the key could not be kept', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, nueva({ sinEscritura: true }))
  const said = await h.command(K3)
  expect(said.text).toBe(NO_GUARDA)
  expect(h.calls.some(call => /alta_organizacion/.test(call.url))).toBe(true)
  await new Promise(resolve => setTimeout(resolve, 100))
  expect(h.calls.some(call => /x100_masters_envia|equipo2/.test(call.url))).toBe(false)
})

// ---- 0.10 (D1): the organization is its key

const conNombre = JSON.stringify({ oauthAccount: { emailAddress: 'jefa.nueva@empresanueva.test', organizationUuid: 'org-nueva-0001', organizationRole: 'owner', organizationName: 'Mi Empresa SA' } })

test('0.10: the name of a new organization is the Claude organization name, else the domain without its TLD', () => {
  expect(nombreOrg({ oauthAccount: { organizationName: '  Mi Empresa SA ' } }, 'acme.com')).toBe('Mi Empresa SA')
  expect(nombreOrg({ oauthAccount: {} }, 'acme.com')).toBe('Acme')
  expect(nombreOrg(null, 'empresanueva.test')).toBe('Empresanueva')
  expect(nombreOrg({ oauthAccount: { organizationName: 'x' } }, 'grupo.com.mx')).toBe('Grupo')
  expect(nombreOrg({ oauthAccount: { organizationName: '<b>Hola</b>' } }, 'a.com')).toBe('bHola/b')
})

test('0.10: an admin who pastes the key of an unknown organization creates it: name, verifier and what 100x sees; the key is kept and the alta follows', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, nueva({ nuevo: true, files: [['.claude.json', conNombre]] }))
  const said = (await h.command(`${K3} Anónimo`)).text as string
  expect(said).toBe('Llave k1 guardada. Mi Empresa SA quedó dada de alta en 100x. 100x ve: anónimo.')
  const ask = h.calls.find(call => /x100_masters_alta_org$/.test(call.url))
  expect(JSON.parse(ask?.body ?? '{}')).toEqual({ p_nombre: 'Mi Empresa SA', p_verificador: verificadorHex(parseLlave(K3)!), p_ve_100x: 'anonimo' })
  expect(h.calls.some(call => /alta_organizacion/.test(call.url))).toBe(false)
  expect(keysFile(h)['org-nueva-0001']).toEqual({ X100_SCORE_KEY: K3 })
  // The registration was asked by fingerprint, before and after the alta; the answer's choice is kept in the alta.
  const r3 = h.calls.filter(call => /x100_masters_registro3/.test(call.url))
  expect(r3.length).toBe(2)
  expect(Object.keys(JSON.parse(r3[0]?.body ?? '{}')).sort()).toEqual(['p_clave_publica', 'p_huella', 'p_persona', 'p_prueba'])
  // The server's answer still speaks the 0.9.x word `nombres`: the alta stores the new level.
  expect(h.mem.get('alta')).toMatchObject({ empresa: 'Acme SA', ve_100x: 'todo', combina: true })
  expect(h.calls.map(call => call.body).join('').includes(b64u(new Uint8Array(32).fill(3)))).toBe(false)
})

test('0.10: without a choice the organization is created with `todo`, and the name falls back to the domain', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, nueva({ nuevo: true }))
  expect((await h.command(K3)).text).toMatch(/Empresanueva quedó dada de alta/)
  expect(JSON.parse(h.calls.find(call => /x100_masters_alta_org$/.test(call.url))?.body ?? '{}')).toMatchObject({ p_nombre: 'Empresanueva', p_ve_100x: 'todo' })
})

test('0.10: a word after the key that is not a choice is refused before anything is asked; a member who is not admin creates nothing', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, nueva({ nuevo: true }))
  expect((await h.command(`${K3} todos`)).text).toBe('Después de la llave escribe todo, organización o anónimo.')
  expect((await h.command(`${K3} nada`)).text).toBe('Después de la llave escribe todo, organización o anónimo.')
  expect(h.calls.length).toBe(0)
})

test('0.10 (D21): /masters-visores sends only persona_k of each email, masks them in the answer and stores no email', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, nueva({ nuevo: true, files: [['.claude.json', conNombre]] }))
  await h.command(K3)
  const mails = ['Rosa.Mena@empresanueva.test', 'dir.rh@empresanueva.test']
  const said = (await h.comando('masters-visores', `${mails[0]}, ${mails[1]} ${mails[0]!.toLowerCase()}`)) as { text: string; isTextDisplayOnly?: boolean }
  expect(said.isTextDisplayOnly).toBe(true)
  expect(said.text).toBe('Visores fijados: 2 (r•••@e•••.test, d•••@e•••.test). Reemplaza la lista anterior.')
  const ask = h.calls.find(call => /x100_masters_visores$/.test(call.url))
  const body = JSON.parse(ask?.body ?? '{}') as { p_llave: string; p_rol: string; p_personas: string[] }
  expect(body.p_rol).toBe('owner')
  expect(body.p_personas).toEqual(personasVisores(parseLlave(K3)!, mails))
  expect(body.p_personas.length).toBe(2)
  expect(body.p_personas.every(persona => /^[0-9a-f]{64}$/.test(persona))).toBe(true)
  // The same persona_k the client computes for that person when they register.
  expect(body.p_personas).toContain(personaK(parseLlave(K3)!, personaOf('rosa.mena@empresanueva.test')))
  expect(Object.keys(body).sort()).toEqual(['p_llave', 'p_personas', 'p_rol'])
  // No email travels, is stored or is kept anywhere in the mod.
  expect(ask?.body.toLowerCase().includes('empresanueva')).toBe(false)
  expect(h.everything().toLowerCase().includes('rosa.mena')).toBe(false)
  expect(h.everything().toLowerCase().includes('dir.rh')).toBe(false)
  // No argument: the count only.
  expect(((await h.comando('masters-visores', '')) as { text: string }).text).toBe('Visores: 2.')
  // A word that is not an email changes nothing.
  const before = h.calls.filter(call => /visores/.test(call.url)).length
  expect(((await h.comando('masters-visores', 'hola.com')) as { text: string }).text).toMatch(/Correo no válido: h•••@x•••\.x/)
  expect(h.calls.filter(call => /visores/.test(call.url)).length).toBe(before)
  // `ninguno` empties the list.
  expect(((await h.comando('masters-visores', 'ninguno')) as { text: string }).text).toBe('Lista de visores vacía.')
  expect(JSON.parse(h.calls.filter(call => /x100_masters_visores$/.test(call.url)).at(-1)?.body ?? '{}').p_personas).toEqual([])
})

test('0.10 (D21): a member who is not owner or admin cannot set viewers', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'luz.paz@acme.com', org: 'org-acme' })
  await h.command(K1)
  await wait(() => h.mem.get('alta') !== undefined)
  expect(((await h.comando('masters-visores', 'otra@acme.com')) as { text: string }).text).toBe('Solo un owner o admin de Claude fija los visores.')
  expect(h.calls.some(call => /visores/.test(call.url))).toBe(false)
})

test('0.10: a member who is not admin creates nothing', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const member = harness($, on, nueva({ nuevo: true, files: [['.claude.json', JSON.stringify({ oauthAccount: { organizationRole: 'user' } })]] }))
  expect((await member.command(K3)).text).toBe('Esta cuenta no pertenece a una empresa registrada')
  expect(member.calls.some(call => /alta_org/.test(call.url))).toBe(false)
  expect(member.writes).toEqual([])
})

test('0.10: a server that does not have registro3 nor alta_org yet keeps the 0.9 behavior (the request is made as pending)', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, nueva())
  expect((await h.command(K3)).text).toMatch(/por confirmar/)
  expect(h.calls.some(call => /x100_masters_registro3/.test(call.url))).toBe(true)
  expect(h.calls.some(call => /x100_masters_alta_org$/.test(call.url))).toBe(true)
  expect(h.calls.some(call => /alta_organizacion/.test(call.url))).toBe(true)
})

test('0.10: a key the server refuses does not touch a damaged key file; an earlier .corrupto is never overwritten', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const refused = harness($, on, { email: 'luz.paz@acme.com', org: 'org-acme', acepta: [K1], files: [['x100-score-keys.json', '{']] })
  expect((await refused.command(K2)).text).toMatch(/no es la de tu empresa/)
  expect(refused.writes).toEqual([])
  expect(refused.files.get('x100-score-keys.json')).toBe('{')
})

test('0.10: a second damaged key file goes to .corrupto2 and the first .corrupto stays', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'luz.paz@acme.com', org: 'org-acme', files: [['x100-score-keys.json', '{'], ['x100-score-keys.json.corrupto', 'viejo']] })
  expect((await h.command(K2)).text).toBe('Llave k2 guardada para Acme SA')
  expect(h.files.get('x100-score-keys.json.corrupto')).toBe('viejo')
  expect(h.files.get('x100-score-keys.json.corrupto2')).toBe('{')
  expect(keysFile(h)['org-acme']).toEqual({ X100_SCORE_KEY: K2 })
})

test('0.10: the key file with a BOM is read as it is by the key reader too (not only by the writer)', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'luz.paz@acme.com', org: 'org-acme', files: [['x100-score-keys.json', `﻿${JSON.stringify({ 'org-acme': { X100_SCORE_KEY: K1 } })}`]] })
  expect((await h.command('')).text).toMatch(/Llave k1 guardada en este equipo/)
})
