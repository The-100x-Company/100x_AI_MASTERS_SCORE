import { expect, test, mock } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import { b64u, huellaOrg, parseLlave, verificadorHex } from './cripto'
import { MAX_DOMINIOS, invitacionDe, leeDominios, leeInvitacion, lineaTerminal, managedJson, nuevaLlave, perteneceA } from './invita'
import { cuentaDeSesion, nombreOrg } from './llaves'
import { cleanPromptText } from './prompt-text'
import { SCALE_VERSION } from './score'

// 0.11: any company in one line. The owner creates it with one click; each person installs with the line that carries the invitation.
const K = `k1.${b64u(new Uint8Array(32).fill(21))}`
const KEY = parseLlave(K)!
const EMPRESA = '00000000-0000-4000-8000-0000000000ab'
const INV = invitacionDe(K, ['acme.com', 'acme.mx'], 'org-acme')!
const PANE = { plugin: 'x100-masters', surface: 'desktop', component: 'Pane', requestId: 'x100-masters', props: {} } as const
const reply = (value: unknown) => ({ value: { ok: true, status: 200, text: JSON.stringify(value), headers: {} } }) as never
const wait = async (until: () => boolean) => { for (let i = 0; i < 400 && !until(); i++) await new Promise(resolve => setTimeout(resolve, 5)) }
const baseName = (path: string) => /[^\\/]+$/.exec(path)?.[0] ?? path

type Cuenta = { email: string; org: string; rol: string; nombre?: string; sinArchivo?: boolean; existe?: string[]; caida?: boolean; sinCopia?: boolean }
const harness = ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], c: Cuenta) => {
  const mem = new Map<string, unknown>([['barrido', `v4-${SCALE_VERSION}`], ['areasFallo', Date.now()], ['avisoVisto', 1]])
  const files = new Map<string, string>([['.claude.json', JSON.stringify({ oauthAccount: { emailAddress: c.email, organizationUuid: c.org, organizationRole: c.rol, organizationName: c.nombre ?? 'Acme SA' } })]])
  if (c.sinArchivo === true) files.delete('.claude.json')
  const calls: { url: string; body: Record<string, unknown> }[] = []
  const empresas = new Map<string, string>((c.existe ?? []).map(huella => [huella, 'Acme SA']))
  const copiado: string[] = []
  on('ui.toast', () => ({ value: undefined }) as never)
  on('ui.copy', (_$, e) => { if (c.sinCopia === true) return { value: { isCopied: false, reason: 'no-clipboard' } } as never; copiado.push((e as unknown as { text: string }).text); return { value: { isCopied: true } } as never })
  on('store.get', (_$, e) => ({ value: structuredClone(mem.get(e.key)) }))
  on('store.set', (_$, e) => { mem.set(e.key, e.value); return { value: undefined } })
  on('session.identity', () => ({ value: c.sinArchivo === true ? { kind: 'oauth-token', isVerified: false } : { kind: 'claude.ai', email: c.email, organizationId: c.org, isVerified: true } }) as never)
  on('session.start', (_$, e) => ({ cwd: (e as unknown as { cwd: string }).cwd }) as never)
  on('command.register', () => ({ value: undefined }) as never)
  on('fs.exists', (_$, e) => ({ value: files.has(baseName(e.path)) }))
  on('fs.read', (_$, e) => (files.has(baseName(e.path)) ? { value: files.get(baseName(e.path)) as string } : { deny: 'no file' }))
  on('fs.write', (_$, e) => { files.set(baseName(e.path), e.text); return { value: undefined } })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('http.fetch', (_$, e) => {
    const body = JSON.parse(String(e.init?.body ?? '{}')) as Record<string, unknown>
    calls.push({ url: e.url, body })
    if (/alta_org$/.test(e.url)) {
      if (c.caida === true) return { value: { ok: false, status: 400, text: '{"message":"cupo lleno"}', headers: {} } } as never
      empresas.set(String(body.p_verificador), String(body.p_nombre))
      return reply({ estado: 'activa', empresa_id: EMPRESA })
    }
    if (/registro3$/.test(e.url)) {
      const nombre = empresas.get(String(body.p_huella)) ?? [...empresas.values()][calls.some(call => /alta_org$/.test(call.url)) ? empresas.size - 1 : 99]
      return reply(nombre === undefined ? { empresa: null } : { llave: 'tok-1', empresa: nombre, empresa_id: EMPRESA, ranking: nombre, interna: false, ve_100x: 'todo', combina: true })
    }
    if (/_envia$/.test(e.url)) return reply({ guardados: 1 })
    if (/retira_solo$/.test(e.url)) return reply({ retirada: true })
    if (/equipo2$/.test(e.url)) return reply({ empresa: 'Acme SA', empresa_id: EMPRESA, admin: true, corte: '', filas: [] })

    return { deny: 'unexpected' }
  })
  const llave = () => (JSON.parse(files.get('x100-score-keys.json') ?? '{}') as Record<string, { X100_SCORE_KEY?: string }>)[c.org]?.X100_SCORE_KEY
  const comando = async (args: string) => ((await $.command.run({ command: 'masters-empresa', args } as Parameters<typeof $.command.run>[0])) as { text: string }).text
  const panel = () => $.command.run({ command: 'masters', args: '' } as Parameters<typeof $.command.run>[0])
  const inicia = () => $.session.start({ source: 'startup', cwd: 'C:/x' } as never)
  const de = (name: string) => calls.filter(call => call.url.endsWith(`x100_masters_${name}`))

  return { mem, files, calls, copiado, llave, comando, inicia, panel, de }
}

test('the invitation reads back, belongs by domain or by organization, never by a free-mail domain, and nothing malformed passes', () => {
  const inv = leeInvitacion(` "${INV}" `)!
  expect(inv.llave).toBe(K)
  expect([perteneceA(inv, 'ACME.com', '', false), perteneceA(inv, 'acme.mx', '', false), perteneceA(inv, 'acme.org', '', false), perteneceA(inv, 'otra.com', 'org-acme', false), perteneceA(inv, 'otra.com', 'org-x', false), perteneceA(inv, 'acme.com', '', true), perteneceA(inv, '', '', false)]).toEqual([true, true, false, true, false, false, false])
  expect(leeInvitacion(K)).toEqual({ llave: K, marcas: null })
  for (const malo of [undefined, '', 'inv1', INV.slice(0, -1), `${INV}0`, INV.replace('inv1', 'inv2'), 5]) expect(leeInvitacion(malo)).toBeNull()
  expect(INV.includes('acme')).toBe(false)
  expect(new Set(Array.from({ length: 50 }, nuevaLlave)).size).toBe(50)
  expect(parseLlave(nuevaLlave())).toBeDefined()
  expect(lineaTerminal(INV)).toBe(`claude plugin install x100-masters --marketplace https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/release/instala/marketplace.json --config invitacion=${INV}`)
  expect(JSON.parse(managedJson(K)).env.X100_SCORE_KEY).toBe(K)
  expect(cleanPromptText(`Instala Tu AI Score: ejecuta ${lineaTerminal(INV)}`)).toBe('')
  expect(nombreOrg({ oauthAccount: { organizationName: "ana@acme.com's Organization" } }, 'acme.com')).toBe('Acme')
})

test('an owner creates the company with one click and gets the line; the key is only in the key file and in what was copied', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'jefa@acme.com', org: 'org-acme', rol: 'owner' })
  await h.panel()
  const pane = await $.ui.mount(PANE as never)
  await pane.press({ key: 'empresa-todo' })
  await wait(() => h.copiado.length > 0)
  const llave = h.llave()!
  expect(h.de('alta_org').map(call => call.body)).toEqual([{ p_nombre: 'Acme SA', p_verificador: verificadorHex(parseLlave(llave)!), p_ve_100x: 'todo' }])
  expect(leeInvitacion(/invitacion=(\S+)/.exec(h.copiado[0]!)?.[1])?.llave).toBe(llave)
  expect(h.copiado[0]!.includes('\n')).toBe(false)
  expect(await pane.find({ key: 'empresa-linea' })).toBeDefined()
  expect(await pane.find({ key: 'empresa-todo' })).toBeUndefined()
  await pane.unmount()
  const secreto = llave.slice(3)
  expect((JSON.stringify([...h.mem.entries()]) + JSON.stringify(h.calls)).includes(secreto)).toBe(false)
  // Again: the same company, no second key.
  await h.comando('todo')
  expect(h.llave()).toBe(llave)
  expect(h.de('alta_org').length).toBe(1)
  await h.comando('managed')
  expect(JSON.parse(h.copiado.at(-1)!).env.X100_SCORE_KEY).toBe(llave)
})

test('without a clipboard the line is in the answer', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'jefa@acme.com', org: 'org-acme', rol: 'owner', sinCopia: true })
  expect(await h.comando('anónimo')).toContain('--config invitacion=inv1.k1.')
  expect(h.de('alta_org')[0]?.body.p_ve_100x).toBe('anonimo')
})

test('a company the server does not take leaves no key behind; a member creates none; a free-mail owner is asked for the name', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const cuenta: Cuenta = { email: 'jefa@acme.com', org: 'org-acme', rol: 'owner', caida: true }
  const h = harness($, on, cuenta)
  expect(await h.comando('todo')).toMatch(/No se guardó nada/)
  expect(h.llave()).toBeUndefined()
  expect(await h.comando('')).toMatch(/lo que verá 100x/)
})

test('a member is told to ask the owner', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'ana@acme.com', org: 'org-acme', rol: 'user' })
  expect(await h.comando('todo')).toMatch(/Solo un Owner o Admin/)
  expect(h.calls.length).toBe(0)
})

test('a company on free-mail accounts gives its name', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'jefa@gmail.com', org: 'org-p', rol: 'admin', nombre: "jefa@gmail.com's Organization" })
  expect(await h.comando('todo')).toMatch(/Escribe también el nombre/)
  await h.comando('todo Taller López')
  expect(h.de('alta_org')[0]?.body.p_nombre).toBe('Taller López')
})

test('a person who installs with the line is in the company at the first session, with nothing to type, and once only', { options: { invitacion: INV } }, async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'ana@acme.com', org: 'org-personal-de-ana', rol: 'user', existe: [huellaOrg(KEY)] })
  await h.inicia()
  await wait(() => ((h.mem.get('invitaciones') as string[] | undefined) ?? []).length > 0)
  expect(h.llave()).toBe(K)
  expect(h.de('registro_solo').length).toBe(0)
  expect(JSON.stringify([...h.mem.entries()]).includes(K.slice(3))).toBe(false)
  const antes = h.de('registro3').length
  await h.inicia()
  await new Promise(resolve => setTimeout(resolve, 80))
  expect(h.de('registro3').length).toBe(antes)
})

test('a personal account does not enter the company on its own: the person presses the button', { options: { invitacion: INV } }, async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'ana@gmail.com', org: 'org-otra', rol: 'admin', existe: [huellaOrg(KEY)] })
  await h.inicia()
  await new Promise(resolve => setTimeout(resolve, 80))
  expect(h.llave()).toBeUndefined()
  await h.panel()
  const pane = await $.ui.mount(PANE as never)
  await pane.press({ key: 'empresa-unir' })
  await wait(() => h.llave() !== undefined)
  expect(h.llave()).toBe(K)
  await pane.unmount()
})

test('an invitation to a company that does not exist creates none, even for an owner', { options: { invitacion: INV } }, async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'jefe@acme.com', org: 'org-acme', rol: 'owner' })
  await h.inicia()
  await wait(() => h.de('registro3').length > 0)
  await new Promise(resolve => setTimeout(resolve, 80))
  expect(h.de('alta_org').length).toBe(0)
  expect(h.llave()).toBeUndefined()
})

test('the account is the session\'s: the file of another account lends neither role nor name', () => {
  const file = { oauthAccount: { emailAddress: 'Ana@acme.com', organizationUuid: 'o1', organizationRole: 'owner' } }
  expect(cuentaDeSesion(file, undefined, undefined).organizationRole).toBe('owner')
  expect(cuentaDeSesion(file, 'ana@acme.com', 'o1').organizationRole).toBe('owner')
  expect(cuentaDeSesion(file, 'ana@otra.com', 'o2')).toEqual({ emailAddress: 'ana@otra.com', organizationUuid: 'o2' })
  expect(cuentaDeSesion(file, 'ana@acme.com', 'o2')).toEqual({ emailAddress: 'ana@acme.com', organizationUuid: 'o2' })
  expect(cuentaDeSesion('', 'ana@acme.com', 'o1')).toEqual({ emailAddress: 'ana@acme.com', organizationUuid: 'o1' })
})

test('a computer with only the desktop app (no ~/.claude.json account): the owner still creates the company and gets the line', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8', CLAUDE_CODE_USER_EMAIL: 'jefa@acme.com', CLAUDE_CODE_ORGANIZATION_UUID: 'org-acme' })
  const h = harness($, on, { email: 'jefa@acme.com', org: 'org-acme', rol: 'owner', sinArchivo: true })
  expect(await h.comando('todo')).toContain('Línea copiada')
  expect(h.de('alta_org')[0]?.body.p_nombre).toBe('Acme')
  expect(h.llave()).toBeDefined()
})

test('domains: what the owner types is read, free or malformed ones change nothing, and the line then accepts every domain', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  expect(leeDominios(' Empresa1.com, @empresa2.com;ana@sub.empresa3.mx empresa1.com ')).toEqual({ dominios: ['empresa1.com', 'empresa2.com', 'sub.empresa3.mx'], malos: [] })
  expect(leeDominios('hola <b>.com a..com -x.com').malos.length).toBe(4)
  const muchos = Array.from({ length: MAX_DOMINIOS + 1 }, (_, i) => `d${i}.com`)
  expect(leeInvitacion(invitacionDe(K, muchos, 'o'))?.marcas?.d.length).toBe(MAX_DOMINIOS)
  const h = harness($, on, { email: 'jefa@acme.com', org: 'org-acme', rol: 'owner' })
  await h.comando('todo')
  expect(await h.comando('dominios gmail.com')).toMatch(/correo gratuito/)
  expect(await h.comando('dominios nada')).toMatch(/No es un dominio/)
  expect(h.mem.get('dominios')).toBeUndefined()
  expect(await h.comando(`dominios ${muchos.slice(0, MAX_DOMINIOS).join(' ')}`)).toMatch(/Máximo 19/)
  expect(await h.comando('dominios acme.com, filial.mx')).toBe('Dominios aceptados: acme.com, filial.mx. Copia la línea otra vez para que los incluya.')
  await h.comando('')
  const inv = leeInvitacion(/invitacion=(\S+)/.exec(h.copiado.at(-1)!)?.[1])!
  expect([perteneceA(inv, 'acme.com', '', false), perteneceA(inv, 'filial.mx', '', false), perteneceA(inv, 'otra.mx', '', false)]).toEqual([true, true, false])
  expect(JSON.stringify(h.calls).includes('filial')).toBe(false)
})

const SOLO_HOY = new Date(Date.now() - 6 * 3_600_000).toISOString().slice(0, 10)
test('a person on their own is absorbed when the company arrives: same history, the company ranking, and out of the community', { options: { invitacion: INV } }, async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { email: 'ana@acme.mx', org: 'org-de-ana', rol: 'user', existe: [huellaOrg(KEY)] })
  const dia = (n: number) => new Date(Date.now() - 6 * 3_600_000 - n * 86_400_000).toISOString().slice(0, 10)
  const uso = { prompts: 30, first: Date.now() - 3_600_000, last: Date.now(), sessions: 2, gaps: 3, quick: 1, tools: { Read: 3 }, tokens: 90_000, files: 2, plans: 1, steer: 0, desktop: 0 }
  h.mem.set('usage', Object.fromEntries([0, 1, 2, 3, 4, 5].map(n => [dia(n), uso])))
  h.mem.set('scoreLog', Object.fromEntries([1, 2, 3].map(n => [dia(n), { real: 40, actual: 30 + n, escala: SCALE_VERSION }])))
  h.mem.set('altaSolo', { at: 1, llave: 'tok-solo', persona: 'x' })
  await h.inicia()
  await wait(() => h.de('retira_solo').length > 0)
  expect(h.de('retira_solo')[0]?.body).toEqual({ p_llave: 'tok-solo' })
  const enviados = h.de('envia').flatMap(call => (call.body.p_sobres as { dia: string }[]).map(sobre => [call.body.p_llave, sobre.dia]))
  // Today and the days from when the person was alone, all under the company's token.
  expect(new Set(enviados.map(([token]) => token))).toEqual(new Set(['tok-1']))
  expect([SOLO_HOY, dia(1), dia(2), dia(3)].every(d => enviados.some(([, day]) => day === d))).toBe(true)
  expect(h.mem.get('altaSolo')).toBeNull()
})
