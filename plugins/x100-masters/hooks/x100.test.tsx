import { expect, test, mock } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import { b64u, parseLlave, personaK, publicaDe, secretoInterno, sella, sellaPara } from './cripto'
import type { Llave } from './cripto'
import { personaOf } from './hash'
import { buildProfile, dayKey, emptyDay } from './score'
import type { Usage } from './score'
import { aadCopia, aadDe, armaSobre, clavePublica } from './sobres'
import type { Entrada } from './sobres'
import { abre } from './cripto'
import { portalFiles } from './visuals'
import { VERSION } from './version'
import { syntheticProfile, syntheticTalent } from './portal.fixture'
import type { RespuestaAportes } from './combinado'
import type { Team } from '../types'

// The whole 100x side against a pretend server: the tab and its numbers, the combined profile from contributions to ranking.
// Keys are made for the test; the private half of 100x's pair is generated here and never leaves the test.
const K100: Llave = parseLlave(`k1.${b64u(new Uint8Array(32).fill(5))}`)!
const K2: Llave = parseLlave(`k1.${b64u(new Uint8Array(32).fill(6))}`)!
const PRIVATE = new Uint8Array(32).fill(123)
const SEED = new Uint8Array(32).fill(8)
const E100 = '00000000-0000-4000-8000-0000000000d0'
const E2 = '00000000-0000-4000-8000-0000000000e2'
const EA = '00000000-0000-4000-8000-0000000000a1'
const EB = '00000000-0000-4000-8000-0000000000b2'
const EMAIL = 'ana.ruiz@the100xco.com'
const SHA = personaOf(EMAIL)
// 0.8 (S5): what the server knows of Ana (and what binds her envelopes) is persona_k.
const PERSONA = personaK(K100, SHA)
const OTRA = '2'.repeat(64)
const BEA = '3'.repeat(64)
const DAY = 86_400_000
const PANE = { plugin: 'x100-masters', surface: 'desktop', component: 'Pane', requestId: 'x100-masters', props: {} } as const

type Sealed = { dia: string; herramienta: string; cifrado: string; cifrado_admin?: string }
type Call = { url: string; body: string }
const reply = (value: unknown) => ({ value: { ok: true, status: 200, text: JSON.stringify(value), headers: {} } }) as never
const wait = async (until: () => boolean) => {
  for (let i = 0; i < 600 && !until(); i++) await new Promise(resolve => setTimeout(resolve, 5))
}

const copia = (empresa: string, org: string, seudo: string, dia: string, puntaje: number) => ({
  empresa,
  nombre: org,
  herramienta: 'claude-code',
  dia,
  copia_100x: sellaPara(publicaDe(PRIVATE), SEED, aadCopia(empresa, 'claude-code', dia), JSON.stringify({ org: 'Sellada SA', seudo, puntaje, nivel: '', categorias: { herramienta: puntaje, estructura: null, sistema: null, valor: null }, niveles: { criterios: 3 }, dia })),
})
const hoy = dayKey(Date.now())
const ago = (days: number) => dayKey(Date.now() - days * DAY)
const GLOBAL_ROWS = [
  copia(EA, 'Acme Global', 's1'.padEnd(32, '0'), ago(40), 40),
  copia(EA, 'Acme Global', 's1'.padEnd(32, '0'), ago(1), 60),
  copia(EA, 'Acme Global', 's2'.padEnd(32, '0'), hoy, 80),
  copia(EB, 'Beta Global', 's3'.padEnd(32, '0'), ago(2), 90),
]

const usage = (prompts: number, tools: Record<string, number>): Usage =>
  Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => [ago(d), { ...emptyDay(Date.now()), prompts, sessions: 2, quick: prompts / 2, gaps: prompts - 1, tokens: prompts * 6_000, files: 2, first: Date.now() - 7 * 3_600_000, last: Date.now() - 3_600_000, tools }]))
const entrada = (uso: Usage): Entrada => ({
  nombre: 'Ana Ruiz',
  rol: 'user',
  licencia: null,
  built: buildProfile('x', uso, {}, {}, [], '', Date.now()),
  talento: { listo: false, par: null, top: ['builder', 'data'], puntajes: {} },
  areas: null,
  consumo: { entrada: 0, salida: 0, cache_leida: 0, cache_escrita: 0, llamadas: 0, dias: 0 },
  combinado: null,
  aporte: { uso, texto: { criterios: { level: 4, evaluator: 'haiku', model: 'haiku', at: '' } }, dayText: {} },
})
const aporte = (llave: Llave, empresa: string, persona: string, uso: Usage) =>
  armaSobre({ llave, empresaId: empresa, empresa: 'X', persona, perfil: true, version: '0.7.0', para: publicaDe(PRIVATE) }, hoy, '', entrada(uso)).aporte_100x as string
const APORTES = (): RespuestaAportes => ({
  perfiles: [
    {
      perfil: 'p-1',
      cuentas: [
        { empresa: E100, persona: PERSONA, clave_publica: clavePublica(K100, PERSONA), aportes: [{ dia: hoy, herramienta: 'claude-code', aporte_100x: aporte(K100, E100, PERSONA, usage(4, { Read: 2 })) }] },
        { empresa: E2, persona: OTRA, clave_publica: clavePublica(K2, OTRA), aportes: [{ dia: hoy, herramienta: 'claude-code', aporte_100x: aporte(K2, E2, OTRA, usage(30, { Read: 6, Agent: 3, Skill: 2, 'mcp:bitrix': 4 })) }] },
      ],
    },
  ],
})

const harness = ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], options: { privada: boolean; store?: [string, unknown][] }) => {
  const mem = new Map<string, unknown>([['barrido', 'v3'], ['areasFallo', Date.now()], ...(options.store ?? [])])
  const calls: Call[] = []
  const sobres: Sealed[] = []
  const combinados = new Map<string, string>()
  let beaPuntaje = 0
  on('store.get', (_$, e) => ({ value: mem.get(e.key) }))
  on('store.set', (_$, e) => {
    mem.set(e.key, e.value)

    return { value: undefined }
  })
  on('session.identity', () => ({ value: { kind: 'claude.ai', email: EMAIL, organizationId: 'org-100x', isVerified: true } }))
  on('fs.read', (_$, e) =>
    /remote-settings\.json$/.test(e.path) ? { value: JSON.stringify({ env: { X100_SCORE_KEY: `k1.${b64u(K100.bytes)}`, ...(options.privada ? { X100_SCORE_PRIVATE: b64u(PRIVATE) } : {}) } }) } : { deny: 'no file' },
  )
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('prompt.submit', (_$, e) => ({ text: e.text }) as never)
  on('model.complete', () => ({ value: { isAnswered: true, text: '{"niveles":{"criterios":4}}', usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } }) as never)
  on('http.fetch', (_$, e) => {
    const body = String(e.init?.body ?? '')
    calls.push({ url: e.url, body })
    if (/registro2/.test(e.url)) return reply({ llave: 'tok-100', empresa: '100x', empresa_id: E100, ranking: 'Ranking 100x', perfil: true, interna: true })
    if (/x100_masters_envia/.test(e.url)) {
      sobres.push(...(JSON.parse(body) as { p_sobres: Sealed[] }).p_sobres)

      return reply({ guardados: 1 })
    }
    if (/x100_masters_global/.test(e.url)) return reply({ filas: GLOBAL_ROWS })
    if (/x100_masters_aportes/.test(e.url)) return reply(APORTES())
    if (/x100_masters_combina/.test(e.url)) {
      for (const fila of (JSON.parse(body) as { p_filas: { empresa: string; persona: string; cifrado: string }[] }).p_filas) combinados.set(`${fila.empresa}|${fila.persona}`, fila.cifrado)

      return reply({ guardados: 1 })
    }
    if (/equipo2/.test(e.url)) {
      const last = new Map<string, Sealed>()
      for (const sobre of sobres) if ((last.get(sobre.herramienta)?.dia ?? '') <= sobre.dia) last.set(sobre.herramienta, sobre)
      const filas: unknown[] = [...last.values()].map(sobre => ({ persona: PERSONA, yo: true, herramienta: sobre.herramienta, dia: sobre.dia, enviado: '2026-11-29T10:00:00Z', cifrado: sobre.cifrado, cifrado_admin: sobre.cifrado_admin }))
      // A colleague whose own score sits between this person's score alone and the combined one.
      if (beaPuntaje > 0) filas.push({ persona: BEA, yo: false, herramienta: 'claude-code', dia: hoy, enviado: '2026-11-29T10:00:00Z', cifrado: sella(K100, aadDe(E100, BEA, 'claude-code', hoy, 'cifrado'), JSON.stringify({ nombre: 'Bea Soto', puntaje: beaPuntaje, nivel: 'Aprendiz', categorias: { herramienta: beaPuntaje, estructura: null, sistema: null, valor: null }, metricas: [], potencial: null, dias: 9, licencia: null, talento: null, areas: null, tendencia: {} })) })

      return reply({ empresa: '100x', empresa_id: E100, admin: false, corte: '2026-11-29T10:00:00Z', filas, combinado: combinados.get(`${E100}|${PERSONA}`) ?? null })
    }

    return { deny: 'unexpected' }
  })
  const submit = (text: string) => $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } } as never)
  const tenPrompts = async () => {
    for (let i = 0; i < 10; i++) await submit(`revisa el error ${i} del formulario de registro y dime cómo quedó`)
  }
  const openPanel = () => $.command.run({ command: 'masters', args: '' } as Parameters<typeof $.command.run>[0])

  return { mem, calls, sobres, combinados, tenPrompts, openPanel, setBea: (value: number) => (beaPuntaje = value) }
}

const everyText = (mem: Map<string, unknown>) => JSON.stringify([...mem.entries()])

test('the «100x» tab exists only on a computer that holds 100x\'s private key', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const without = harness($, on, { privada: false })
  await without.openPanel()
  const plain = await $.ui.mount(PANE as never)
  // The panel draws (the person's own content is there) and the tab is not.
  expect(await plain.find({ type: 'Text', text: /prompts analizados/ })).toBeDefined()
  expect(await plain.find({ type: 'Text', text: new RegExp(`^By The 100x Co, V${VERSION.split('.').join('[.]')} >> .+ prompts analizados`) })).toBeDefined()
  expect(await plain.find({ key: 'tab-100x' })).toBeUndefined()
  await plain.unmount()
  expect(without.calls.some(call => /x100_masters_global|x100_masters_aportes/.test(call.url))).toBe(false)
})

test('the tab opens the sealed rows, orders the table, opens an organization and keeps nothing opened in the store', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { privada: true })
  await h.openPanel()
  await wait(() => h.mem.get('global') !== undefined)
  const pane = await $.ui.mount(PANE as never)
  expect(await pane.find({ key: 'tab-100x' })).toBeDefined()
  await pane.press({ key: 'tab-100x' })
  expect(await pane.find({ type: 'Text', text: /Acme Global/ })).toBeDefined()
  expect(await pane.find({ type: 'Text', text: /Beta Global/ })).toBeDefined()
  expect(await pane.find({ type: 'Text', text: /Organizaciones · puntaje 0 a 100/ })).toBeDefined()
  // The sort lives in the pane's state: a number column starts from the highest and the same press flips it.
  await pane.press({ key: 'or-h-mejor' })
  expect(((await pane.find({ key: 'or-h-mejor' })) as { props: { label?: string } }).props.label).toBe('Mejor, de mayor a menor')
  await pane.press({ key: 'or-h-mejor' })
  expect(((await pane.find({ key: 'or-h-mejor' })) as { props: { label?: string } }).props.label).toBe('Mejor, de menor a mayor')
  await pane.press({ key: 'or-h-org' })
  expect(((await pane.find({ key: 'or-h-org' })) as { props: { label?: string } }).props.label).toBe('Organización, de menor a mayor')
  await pane.press({ key: `or-${EA}` })
  expect(await pane.find({ type: 'Text', text: /Usuario 01/ })).toBeDefined()
  expect(await pane.find({ type: 'Text', text: /Usuario 02/ })).toBeDefined()
  // The pane's state: tab, column, direction and open organization.
  expect(await pane.find({ key: 'org-close' })).toBeDefined()
  await pane.unmount()
  // The store holds the sealed rows only: no key, no pseudonym, no score, nothing opened. (0.8: the organization's name in the rows is
  // the server's own, plain metadata like the uuid; the one sealed in the copy is never shown nor stored.)
  const stored = everyText(h.mem)
  expect(h.mem.get('global')).toBeDefined()
  for (const secret of [b64u(PRIVATE), 'Sellada SA', 's1'.padEnd(32, '0'), 's2'.padEnd(32, '0'), 'Usuario', '"puntaje":60']) expect(stored.includes(secret)).toBe(false)
  expect(stored.includes(b64u(K100.bytes))).toBe(false)
  // No call carries a key either.
  for (const call of h.calls) expect(call.body.includes(b64u(PRIVATE))).toBe(false)
  // 0.8 (S2): the internal calls carry the secret derived from the private key (the server keeps its hash), never the key.
  const internal = h.calls.filter(call => /x100_masters_(global|aportes|combina)/.test(call.url))
  expect(internal.length).toBeGreaterThan(0)
  for (const call of internal) expect(JSON.parse(call.body).p_interna).toBe(secretoInterno(PRIVATE))
  // 0.8 (S5): the registration sent persona_k, the proof, and the plain sha256 only as p_abierta.
  const reg = JSON.parse(h.calls.find(call => /registro2/.test(call.url))?.body ?? '{}')
  expect(reg).toMatchObject({ p_persona: PERSONA, p_abierta: SHA })
  expect(reg.p_prueba).toMatch(/^[0-9a-f]{64}$/)
})

test('round trip: contributions → combined profile → ranking row; the next envelope carries it and the ranking orders by it with the icon', async ($, on) => {
  const h = harness($, on, { privada: true })
  // 1. Opening the panel asks 100x's server for the contributions and sends back one sealed result per account.
  await h.openPanel()
  await wait(() => h.combinados.size >= 2)
  expect([...h.combinados.keys()].sort()).toEqual([`${E100}|${PERSONA}`, `${E2}|${OTRA}`].sort())
  expect(h.calls.filter(call => /x100_masters_aportes/.test(call.url)).length).toBe(1)
  const sent = h.calls.find(call => /x100_masters_combina/.test(call.url))?.body ?? ''
  for (const secret of ['puntaje', 'cuentas', b64u(PRIVATE), b64u(K100.bytes)]) expect(sent.includes(secret)).toBe(false)
  expect(typeof h.mem.get('combinadoAt')).toBe('number')
  // 2. The install's own ranking call hands its sealed result back; the mod opens it with its pair and keeps it.
  h.mem.delete('team')
  await h.openPanel()
  await wait(() => (h.mem.get('combinadoPropio') as { combinado?: unknown } | null | undefined)?.combinado !== undefined)
  const own = (h.mem.get('combinadoPropio') as { combinado: { puntaje: number; cuentas: number } }).combinado
  expect(own.cuentas).toBe(2)
  expect(h.calls.filter(call => /x100_masters_aportes/.test(call.url)).length).toBe(1) // once an hour
  // 3. The next envelope's ranking row carries the combined profile.
  await h.tenPrompts()
  const today = dayKey(Date.now())
  await wait(() => h.sobres.some(sobre => sobre.dia === today && /"combinado"/.test(abre([K100], aadDe(E100, PERSONA, 'claude-code', today, 'cifrado'), sobre.cifrado) ?? '')))
  const last = [...h.sobres].reverse().find(sobre => sobre.dia === today)
  const row = JSON.parse(abre([K100], aadDe(E100, PERSONA, 'claude-code', today, 'cifrado'), last?.cifrado ?? '') ?? 'null') as { puntaje: number; combinado?: { puntaje: number; cuentas: number } }
  expect(row.combinado).toMatchObject({ puntaje: own.puntaje, cuentas: 2 })
  // 4. A colleague between the person's own score and the combined one: the ranking puts the person first and draws the icon.
  expect(row.puntaje).toBeLessThan(own.puntaje - 1)
  h.setBea(Math.round((row.puntaje + own.puntaje) / 2))
  h.mem.delete('team')
  await h.openPanel()
  await wait(() => (h.mem.get('team') as { team: Team | null } | undefined)?.team?.personas.length === 2)
  const team = (h.mem.get('team') as { team: Team }).team
  expect(team.personas.map(person => person.nombre)).toEqual(['Ana Ruiz', 'Bea Soto'])
  expect(team.personas[0]?.combinado).toMatchObject({ puntaje: own.puntaje, cuentas: 2 })
  expect(team.personas[1]?.combinado).toBeUndefined()
  const files = portalFiles(syntheticProfile(team), team, syntheticTalent())
  const all = files.map(file => file.content).join('\n')
  expect(all).toContain('Varias cuentas')
  expect(all.match(/"combinado":/g)?.length).toBe(1)
  // Nothing opened is in the store: no private key, no combined result in plain.
  const stored = everyText(h.mem)
  expect(stored.includes(b64u(PRIVATE))).toBe(false)
  expect(stored.includes(b64u(K100.bytes))).toBe(false)
})

test('the combined profile is asked for at most once an hour', async ($, on) => {
  const h = harness($, on, { privada: true, store: [['combinadoAt', Date.now() - 10 * 60_000]] })
  await h.openPanel()
  await new Promise(resolve => setTimeout(resolve, 100))
  expect(h.calls.some(call => /x100_masters_aportes/.test(call.url))).toBe(false)
  h.mem.set('combinadoAt', Date.now() - 61 * 60_000)
  await h.openPanel()
  await wait(() => h.calls.some(call => /x100_masters_aportes/.test(call.url)))
  expect(h.calls.filter(call => /x100_masters_aportes/.test(call.url)).length).toBe(1)
})
