import { expect, test, mock } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import { b64u, huellaOrg, parseLlave, personaK, publicaDe, secretoInterno, sella, sellaPara } from './cripto'
import { codigoDe, equiposPropios, generaEnlace, grupoDe, otrosEquipos, RESUMEN_MAX, sellaEquipos } from './enlace'
import type { ResumenEquipo } from './enlace'
import { conLocal, construyeEquipo } from './equipo'
import { construyeGlobal } from './global'
import { personaOf } from './hash'
import { serieDe } from './historia'
import type { Historia } from './historia'
import { SCALE_VERSION, dayKey, emptyDay } from './score'
import type { Usage } from './score'
import { aadCopia, aadDe } from './sobres'
import type { Team, TeamPerson } from '../types'

// 0.11, the three failures seen in production on 2026-12-30: a cloud container that writes 0 over the real row, one person with several
// computers and accounts, and the owner of 100x who sees no other company from a client's account.
const KISM = parseLlave(`k1.${b64u(new Uint8Array(32).fill(5))}`)!
const K100 = parseLlave(`k1.${b64u(new Uint8Array(32).fill(6))}`)!
const PRIVADA = new Uint8Array(32).fill(123)
const texto = (llave: typeof KISM) => `${llave.id}.${b64u(llave.bytes)}`
const EMPRESA = '00000000-0000-4000-8000-0000000000cc'
const E100 = '00000000-0000-4000-8000-0000000000d0'
const EMAIL = 'ana.ruiz@acme.com'
const PK = personaK(KISM, personaOf(EMAIL))
const DAY = 86_400_000
const PANE = { plugin: 'x100-masters', surface: 'desktop', component: 'Pane', requestId: 'x100-masters', props: {} } as const
const dias = (n: number, prompts = 30): Usage => Object.fromEntries(Array.from({ length: n }, (_, d) => [dayKey(Date.now() - d * DAY), { ...emptyDay(Date.now()), prompts, sessions: 3, tokens: 90_000, files: 6, plans: 2, tools: { Read: 5, Agent: 2 } }]))
const reply = (value: unknown) => ({ value: { ok: true, status: 200, text: JSON.stringify(value), headers: {} } }) as never
const wait = async (until: () => boolean) => {
  for (let i = 0; i < 400 && !until(); i++) await new Promise(resolve => setTimeout(resolve, 5))
}
const baseName = (path: string) => /[^\\/]+$/.exec(path)?.[0] ?? path
const fila = (persona: string, yo: boolean, dia: string, datos: Record<string, unknown>) => ({ persona, yo, herramienta: 'claude-code', dia, enviado: `${dia}T10:00:00Z`, cifrado: sella(KISM, aadDe(EMPRESA, persona, 'claude-code', dia, 'cifrado'), JSON.stringify({ nivel: '', categorias: {}, metricas: [], potencial: null, licencia: null, talento: null, areas: null, tendencia: {}, ...datos })) })

type Opciones = { settings?: Record<string, string>; usage?: Usage; filas?: unknown[]; interna?: boolean; llaveros?: Record<string, unknown>; bws?: boolean; pasado?: unknown[]; cae?: boolean }
const harness = ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], o: Opciones = {}) => {
  const mem = new Map<string, unknown>([['barrido', `v4-${SCALE_VERSION}`], ['areasFallo', Date.now()], ['avisoVisto', 1], ['usage', o.usage ?? {}]])
  const files = new Map<string, string>([['remote-settings.json', JSON.stringify({ env: { X100_SCORE_KEY: texto(KISM) } })], ...(o.settings === undefined ? [] : [['settings.json', JSON.stringify({ env: o.settings })] as [string, string]]), ...(o.llaveros === undefined ? [] : [['x100-score-keys.json', JSON.stringify(o.llaveros)] as [string, string]])])
  const calls: { url: string; body: Record<string, unknown> }[] = []
  const modelo: unknown[] = []
  const procesos: string[][] = []
  const toasts: string[] = []
  on('ui.toast', (_$, e) => { toasts.push(String((e as unknown as { text?: unknown }).text)); return { value: undefined } as never })
  // The real store copies what it hands over and takes a moment.
  on('store.get', async (_$, e) => { const found = structuredClone(mem.get(e.key)); await new Promise(resolve => setTimeout(resolve, 1)); return { value: found } })
  on('store.set', (_$, e) => { mem.set(e.key, e.value); return { value: undefined } })
  on('session.identity', () => ({ value: { kind: 'claude.ai', email: EMAIL, organizationId: 'org-acme', isVerified: true } }))
  on('fs.exists', (_$, e) => ({ value: files.has(baseName(e.path)) }))
  on('fs.read', (_$, e) => (files.has(baseName(e.path)) ? { value: files.get(baseName(e.path)) as string } : { deny: 'no file' }))
  on('fs.write', (_$, e) => { files.set(baseName(e.path), e.text); return { value: undefined } })
  on('process.run', (_$, e) => {
    const argv = [...(e as unknown as { argv: string[] }).argv]
    procesos.push(argv)
    if (o.bws !== true) return { deny: 'no bws' }

    return { value: { exitCode: 0, stdout: JSON.stringify({ value: argv[3] === '273b9844-bebd-4f05-9447-b51200481ce2' ? b64u(PRIVADA) : texto(K100) }), stderr: '' } } as never
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('prompt.submit', (_$, e) => ({ text: e.text }) as never)
  on('model.complete', (_$, e) => { modelo.push(e); return { value: { isAnswered: true, text: '{"niveles":{"criterios":4}}', usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } } as never })
  on('http.fetch', (_$, e) => {
    const body = JSON.parse(String(e.init?.body ?? '{}')) as Record<string, unknown>
    calls.push({ url: e.url, body })
    if (/registro3/.test(e.url)) return body.p_huella === huellaOrg(K100)
      ? reply({ llave: 'tok-100', empresa: '100x', empresa_id: E100, ranking: 'Ranking 100x', interna: o.interna !== false })
      : reply({ llave: 'tok-ism', empresa: 'Acme SA', empresa_id: EMPRESA, ranking: 'Ranking Acme SA', interna: false, ve_100x: 'todo', combina: true })
    if (/_envia$/.test(e.url)) return reply({ guardados: 1 })
    if (/equipo2$/.test(e.url) && o.cae === true) return { deny: 'offline' }
    if (/_pasado$/.test(e.url) && o.pasado !== undefined) return reply({ empresa_id: EMPRESA, filas: o.pasado })
    if (/equipo2$/.test(e.url)) return reply({ empresa: 'Acme SA', empresa_id: EMPRESA, admin: true, corte: new Date().toISOString(), filas: o.filas ?? [] })
    // As the real `llave_interna`: only a token of 100x's own company and the secret of the private key.
    if (/_global$/.test(e.url)) {
      if (body.p_llave !== 'tok-100' || body.p_interna !== secretoInterno(PRIVADA)) return { value: { ok: false, status: 400, text: '{"message":"no autorizado"}', headers: {} } } as never
      const dia = dayKey(Date.now())
      const copia = (empresa: string, nombre: string, puntaje: number) => ({ empresa, nombre, herramienta: 'claude-code', dia, copia_100x: sellaPara(publicaDe(PRIVADA), new Uint8Array(32).fill(8), aadCopia(empresa, 'claude-code', dia), JSON.stringify({ org: nombre, seudo: 'a'.repeat(32), puntaje, nivel: '', categorias: {}, niveles: {}, dia })) })

      return reply({ filas: [copia(EMPRESA, 'Acme SA', 50), copia(E100, 'La Casa', 70)] })
    }

    return { deny: 'unexpected' }
  })
  const prompts = async (n: number) => { for (let i = 0; i < n; i++) await $.prompt.submit({ text: `revisa el error ${i} del formulario y dime cómo quedó`, wait: false, origin: { kind: 'composer' } } as never) }
  const panel = () => $.command.run({ command: 'masters', args: '' } as Parameters<typeof $.command.run>[0])
  const de = (name: string) => calls.filter(call => call.url.endsWith(`x100_masters_${name}`))

  return { mem, files, calls, toasts, modelo, procesos, prompts, panel, de }
}

test('a cloud container neither registers nor sends, and calls no model', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8', CLAUDE_CODE_REMOTE: 'true' })
  const h = harness($, on)
  await h.prompts(10)
  await h.panel()
  await new Promise(resolve => setTimeout(resolve, 250))
  expect(h.calls).toEqual([])
  expect(h.modelo.length).toBe(0)
})

test('tools that run in parallel are all counted', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on)
  on('tool.call', () => ({ result: {} }) as never)
  await Promise.all(Array.from({ length: 8 }, () => $.tool.call({ tool: 'Read', file_path: 'a.ts' } as never)))
  expect((h.mem.get('usage') as Usage)[dayKey(Date.now())]?.tools.Read).toBe(8)
})

test('a live tool call is read by its own fields: memory, system files, specs, artifacts and cloud work count', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on)
  on('tool.call', () => ({ result: {} }) as never)
  const call = (value: Record<string, unknown>) => $.tool.call(value as never)
  await call({ tool: 'Write', file_path: '/a/.claude/projects/p/memory/nota.md', content: 'x' })
  await call({ tool: 'Write', file_path: '/a/.claude/skills/uno/SKILL.md', content: 'x' })
  await call({ tool: 'Artifact', action: 'publish' })
  await call({ tool: 'Artifact', action: 'list' })
  await call({ tool: 'RemoteTrigger', action: 'create' })
  await call({ tool: 'RemoteTrigger', action: 'list' })
  await call({ tool: 'Write', file_path: '/a/src/app.ts', content: 'x' })
  const day = (h.mem.get('usage') as Usage)[dayKey(Date.now())]
  expect([day?.memory, day?.build, day?.artifacts, day?.cloud, day?.tools.Write]).toEqual([1, 1, 1, 1, 3])
})

test('the same ten prompts on a computer do register and send', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on)
  await h.prompts(10)
  await wait(() => h.de('envia').length > 0)
  expect(h.de('registro3').length).toBe(1)
  expect(h.de('envia').length).toBeGreaterThan(0)
})

test('an install with one day of use does not write over a recent row that knows ten; with an old row, or one that knows as little, it sends', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const filas = [fila(PK, true, dayKey(Date.now() - DAY), { nombre: 'Ana', puntaje: 48, dias: 10 })]
  const h = harness($, on, { filas })
  await h.prompts(10)
  await wait(() => h.de('equipo2').length > 0)
  await new Promise(resolve => setTimeout(resolve, 200))
  expect(h.de('envia').length).toBe(0)
  // The limit of the rule: three days known by the server against one here is sent; four is not.
  for (const [conocidos, hace, envia] of [[3, 1, true], [4, 1, false], [10, 7, false], [10, 8, true]] as const) {
    filas[0] = fila(PK, true, dayKey(Date.now() - hace * DAY), { nombre: 'Ana', puntaje: 48, dias: conocidos })
    const antes = h.de('envia').length
    const leidas = h.de('equipo2').length
    await h.prompts(10)
    await wait(() => h.de('equipo2').length > leidas && (!envia || h.de('envia').length > antes))
    await new Promise(resolve => setTimeout(resolve, 150))
    expect([conocidos, hace, h.de('envia').length > antes]).toEqual([conocidos, hace, envia])
  }
})

test('0.12: an install that still reads its own history does not write over a row that has its business areas; once it has them, it sends', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const areas = { v: 'r4.b4', listo: true, perfil: 'generalista', fuertes: [], a: { ventas: [100, 60] }, s: {}, frases: 90 }
  const h = harness($, on, { usage: dias(20), filas: [fila(PK, true, dayKey(Date.now() - DAY), { nombre: 'Ana', puntaje: 48, dias: 10, areas })] })
  await h.prompts(10)
  await wait(() => h.de('equipo2').length > 0)
  await new Promise(resolve => setTimeout(resolve, 200))
  expect(h.de('envia').length).toBe(0)
  h.mem.set('areas', { v: 'r4', deep: true })
  await h.prompts(10)
  await wait(() => h.de('envia').length > 0)
  expect(h.de('envia').length).toBeGreaterThan(0)
})

test('0.12: when the server does not say what it has, an install with little history waits instead of writing over it', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { cae: true })
  await h.prompts(10)
  await wait(() => h.de('equipo2').length > 0)
  await new Promise(resolve => setTimeout(resolve, 200))
  expect(h.de('envia').length).toBe(0)
})

test('0.12: a company key that does not arrive this time does not move the person to «Comunidad»', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { usage: dias(20) })
  h.files.delete('remote-settings.json')
  h.mem.set('altas', { [personaOf(EMAIL)]: { at: Date.now(), empresa: 'Acme SA', empresa_id: EMPRESA } })
  h.mem.set('ultimoEnvio', { dia: dayKey(Date.now() - DAY), enviado: '', ve: 'todo', solo: false, claro: {} })
  await h.prompts(10)
  await new Promise(resolve => setTimeout(resolve, 250))
  expect([h.de('registro_solo').length, h.de('envia').length]).toEqual([0, 0])
  // Control: after a week without the key, the person goes on alone.
  h.mem.set('ultimoEnvio', { dia: dayKey(Date.now() - 8 * DAY), enviado: '', ve: 'todo', solo: false, claro: {} })
  await h.prompts(10)
  await wait(() => h.de('registro_solo').length > 0)
  expect(h.de('registro_solo').length).toBeGreaterThan(0)
})

test('0.12: the past the server keeps reaches the ranking and this computer\'s history, asked once a day; without the function nothing changes', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const areas = (e: number) => ({ v: 'r4.b4', listo: true, perfil: 'generalista', fuertes: [], a: { ventas: [100, e] }, s: {}, frases: 90 })
  const hace = (n: number) => dayKey(Date.now() - n * DAY)
  const o: Opciones = { usage: dias(20), filas: [fila(PK, true, hace(1), { nombre: 'Ana', puntaje: 48, dias: 20 }), fila('b'.repeat(64), false, hace(1), { nombre: 'Bea', puntaje: 40, dias: 9 })] }
  const h = harness($, on, o)
  await h.panel()
  await wait(() => h.de('pasado').length > 0 && h.mem.get('team') !== undefined)
  const bea = () => (h.mem.get('team') as { team: Team } | undefined)?.team.personas.find(person => person.nombre === 'Bea')
  expect(bea()?.historia).toBeUndefined()
  o.pasado = [fila(PK, true, hace(12), { nombre: 'Ana', puntaje: 30, areas: areas(20) }), fila('b'.repeat(64), false, hace(12), { nombre: 'Bea', puntaje: 20 }), fila('b'.repeat(64), false, hace(5), { nombre: 'Bea', puntaje: 35 })]
  h.mem.delete('pasado')
  h.mem.delete('team')
  await h.panel()
  await wait(() => bea()?.historia !== undefined)
  expect(serieDe(bea()?.historia, 'n')).toEqual([20, 35])
  const mia = h.mem.get('historia') as Historia
  expect(serieDe(mia, 'e:ventas')[mia.d.indexOf(hace(12))]).toBe(20)
  const pedidas = h.de('pasado').length
  h.mem.delete('team')
  await h.panel()
  await wait(() => h.mem.get('team') !== undefined)
  expect(h.de('pasado').length).toBe(pedidas)
})

test('the ranking leaves out a row of 0 points over 0 days, and draws the own row as this computer has it now', () => {
  const dia = dayKey(Date.now())
  const { team, propia } = construyeEquipo({ empresa: 'Acme SA', empresa_id: EMPRESA, admin: true, filas: [fila(PK, true, dia, { nombre: 'Ana', puntaje: 0, dias: 0 }), fila('b'.repeat(64), false, dia, { nombre: 'Bea', puntaje: 40, dias: 9 }), fila('c'.repeat(64), false, dia, { nombre: 'Caro', puntaje: 30 })] }, [KISM])
  // A past day resent carries a score and no days: it stays.
  expect(team.personas.map(person => person.nombre)).toEqual(['Bea', 'Caro'])
  expect(propia).toEqual({ dia, dias: 0 })
  const local = { nombre: 'Ana', puntaje: 48, nivel: '', categorias: { herramienta: 80, estructura: 40, sistema: 30, valor: 20 }, potencial: { puntaje: 65 }, dias: 10, metricas: {} }
  const mine = conLocal(team, local)
  expect(mine.personas.map(person => [person.nombre, person.potencial?.puntaje ?? person.puntaje, person.yo])).toEqual([['Ana', 65, true], ['Bea', 40, false], ['Caro', 30, false]])
  // A row of the server that knows more days than this computer stays.
  const rica: Team = { ...team, personas: [{ ...(mine.personas[0] as TeamPerson), dias: 10, puntaje: 70 }] }
  expect(conLocal(rica, { ...local, dias: 1, puntaje: 5 }).personas[0]?.puntaje).toBe(70)
  expect(conLocal(team, { ...local, dias: 0 }).personas.length).toBe(2)
})

test('the 100x tab leaves out the copies of 0 with no real level: they pulled every mean down', () => {
  const dia = dayKey(Date.now())
  const copia = (seudo: string, puntaje: number) => ({ empresa: EMPRESA, nombre: 'Acme SA', dia, copia_100x: sellaPara(publicaDe(PRIVADA), new Uint8Array(32).fill(8), aadCopia(EMPRESA, 'claude-code', dia), JSON.stringify({ org: '', seudo, puntaje, nivel: '', categorias: {}, niveles: {}, dia, potencial: null })) })
  const { organizaciones, omitidas } = construyeGlobal({ filas: [copia('a', 0), copia('b', 1), copia('c', 41)] }, PRIVADA, dia)
  expect([organizaciones[0]?.activos, organizaciones[0]?.media, omitidas]).toEqual([2, 21, 0])
})

test('only rows of 0: the ranking is empty, not «the key does not match»', () => {
  const { team } = construyeEquipo({ empresa: 'Acme SA', empresa_id: EMPRESA, filas: [fila(PK, true, dayKey(Date.now()), { nombre: 'Ana', puntaje: 0, dias: 0 })] }, [KISM])
  expect(team.estado).toBeUndefined()
  expect(team.personas).toEqual([])
})

test('the ranking orders by the combined REAL level, not by the combined score of today', () => {
  const dia = dayKey(Date.now())
  const { team } = construyeEquipo({ empresa: 'Acme SA', empresa_id: EMPRESA, filas: [fila('b'.repeat(64), false, dia, { nombre: 'Bea', puntaje: 40, dias: 9, potencial: { puntaje: 55 } }), fila(PK, true, dia, { nombre: 'Ana', puntaje: 48, dias: 10, potencial: { puntaje: 60 }, combinado: { puntaje: 50, real: 66, cuentas: 2, categorias: {} } })] }, [KISM])
  expect(team.personas.map(person => person.nombre)).toEqual(['Ana', 'Bea'])
  expect(team.personas[0]?.combinado?.real).toBe(66)
})

// ── One person, several computers and accounts ─────────────────────────────────────────────────────────────────────────────────
const P = generaEnlace({ k: null, persona: 'x', instalacion: 'y', azar: [1], hora: 1 })
const GRUPO = grupoDe(P)
const [PC1, PC2, PC3] = ['1'.repeat(16), '2'.repeat(16), '3'.repeat(16)] as [string, string, string]
const NOW = Date.now()
const equipo = (prompts: number, at = NOW): ResumenEquipo => ({ at, uso: dias(3, prompts), texto: {}, dayText: {} })
const cuenta = (empresa: string, persona: string, yo: boolean, sobre: string) => ({ empresa, persona, yo, dia: dayKey(NOW), sobre })
const hoy = dayKey(NOW)

test('two accounts used on the same computer count its use once; another computer adds up; the newest entry of a computer wins', () => {
  const ism = sellaEquipos(P, GRUPO, EMPRESA, PK, PC1, equipo(10), {}, NOW)
  const cien = sellaEquipos(P, GRUPO, E100, 'd'.repeat(64), PC2, equipo(7), { [PC1]: equipo(9, NOW - DAY) }, NOW)
  const respuesta = { grupo: GRUPO, cuentas: [cuenta(EMPRESA, PK, true, ism), cuenta(E100, 'd'.repeat(64), false, cien)] }
  // From the first computer: only the second one is «other» (its own use, also in the other account's row, is not added again).
  const desde1 = otrosEquipos(P, GRUPO, respuesta, PC1, NOW)
  expect(Object.keys(desde1)).toEqual([PC2])
  // From a third one: both, the first with its newest entry.
  const desde3 = otrosEquipos(P, GRUPO, respuesta, PC3, NOW)
  expect(Object.keys(desde3).sort()).toEqual([PC1, PC2])
  expect(desde3[PC1]?.uso[hoy]?.prompts).toBe(10)
})

test('two computers of the same account keep each other in the row; one silent for 60 days leaves', () => {
  const una = sellaEquipos(P, GRUPO, EMPRESA, PK, PC1, equipo(10), {}, NOW)
  const respuesta = { grupo: GRUPO, cuentas: [cuenta(EMPRESA, PK, true, una)] }
  const kept = equiposPropios(P, GRUPO, respuesta, PC2, NOW)
  expect(Object.keys(kept)).toEqual([PC1])
  const dos = sellaEquipos(P, GRUPO, EMPRESA, PK, PC2, equipo(4), kept, NOW)
  expect(Object.keys(otrosEquipos(P, GRUPO, { cuentas: [cuenta(EMPRESA, PK, true, dos)] }, PC1, NOW))).toEqual([PC2])
  expect(Object.keys(equiposPropios(P, GRUPO, respuesta, PC2, NOW + 60 * DAY))).toEqual([PC1])
  expect(Object.keys(equiposPropios(P, GRUPO, respuesta, PC2, NOW + 60 * DAY + 1))).toEqual([])
})

test('the sealed row never passes the 200 000 bytes the server takes, and this computer always stays in it', () => {
  const grande = (at: number): ResumenEquipo => ({ at, uso: Object.fromEntries(Object.entries(dias(45)).map(([key, day]) => [key, { ...day, tools: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`mcp:conector_numero_${i}`, 100 + i])) }])), texto: {}, dayText: {} })
  const otros = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [String(i + 4).repeat(16), grande(NOW - i * DAY)]))
  const sobre = sellaEquipos(P, GRUPO, EMPRESA, PK, PC1, grande(NOW), otros, NOW)
  expect(sobre.length).toBeLessThanOrEqual(RESUMEN_MAX)
  expect(Object.keys(otrosEquipos(P, GRUPO, { cuentas: [cuenta(EMPRESA, PK, true, sobre)] }, PC2, NOW))).toContain(PC1)
})

test('an account on a computer where another account is linked takes the same link; after `salir` it does not', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const CODIGO = codigoDe(P)
  const h = harness($, on, { usage: dias(10), llaveros: { 'org-otra': { enlace: CODIGO } } })
  await h.prompts(10)
  await wait(() => h.de('enlaza').length > 0)
  expect(h.de('enlaza')[0]?.body.p_grupo).toBe(GRUPO)
  expect(JSON.parse(h.files.get('x100-score-keys.json') as string)['org-acme'].enlace).toBe(CODIGO)
  h.mem.set('enlaceFuera', { 'org-acme': true })
  h.files.set('x100-score-keys.json', JSON.stringify({ 'org-otra': { enlace: CODIGO } }))
  h.mem.set('enlace', null)
  const antes = h.de('envia').length
  await h.prompts(10)
  await wait(() => h.de('envia').length > antes)
  expect(JSON.parse(h.files.get('x100-score-keys.json') as string)['org-acme']).toBeUndefined()
})

// ── 100x's owner on a client's account ─────────────────────────────────────────────────────────────────────────────────────────
const SETTINGS = { X100_SCORE_KEY: texto(K100), X100_SCORE_PRIVATE: b64u(PRIVADA) }

test('with 100x\'s keys on this computer the «100x» tab opens from a client\'s account and shows every company; nothing is sent to 100x', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { usage: dias(10), settings: SETTINGS })
  await h.panel()
  await wait(() => h.mem.get('global') !== undefined)
  const pane = await $.ui.mount(PANE as never)
  await pane.press({ key: 'tab-100x' })
  expect(await pane.find({ type: 'Text', text: /Acme SA/ })).toBeDefined()
  expect(await pane.find({ type: 'Text', text: /La Casa/ })).toBeDefined()
  await pane.unmount()
  // The account keeps sending to its own company only.
  await h.prompts(10)
  await wait(() => h.de('envia').length > 0)
  expect(h.de('envia').every(call => call.body.p_llave === 'tok-ism')).toBe(true)
  expect(h.de('registro3').filter(call => call.body.p_huella === huellaOrg(K100)).length).toBe(1)
  // The computer is marked and no key goes to the store nor over the wire.
  expect(JSON.parse(h.files.get('x100-score-keys.json') as string)._maestra).toBe(true)
  const salida = JSON.stringify([...h.mem.entries()]) + JSON.stringify(h.calls)
  for (const secreto of [b64u(PRIVADA), b64u(K100.bytes)]) expect(salida.includes(secreto)).toBe(false)
})

test('a client\'s computer has no tab, asks nothing of 100x and never runs bws', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { usage: dias(10), bws: true })
  await h.panel()
  const pane = await $.ui.mount(PANE as never)
  expect(await pane.find({ key: 'tab-100x' })).toBeUndefined()
  await pane.unmount()
  expect(h.de('global').length).toBe(0)
  expect(h.procesos.length).toBe(0)
})

test('keys the server does not take as 100x\'s open nothing', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { usage: dias(10), settings: SETTINGS, interna: false })
  await h.panel()
  const pane = await $.ui.mount(PANE as never)
  expect(await pane.find({ key: 'tab-100x' })).toBeUndefined()
  await pane.unmount()
  expect(h.de('global').length).toBe(0)
  expect(h.files.has('x100-score-keys.json')).toBe(false)
})

test('a computer already proved keeps the tab with the keys only in Bitwarden', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { usage: dias(10), bws: true, llaveros: { _maestra: true } })
  await h.panel()
  await wait(() => h.mem.get('global') !== undefined)
  expect(h.de('global').length).toBeGreaterThan(0)
  expect(h.procesos.every(argv => argv[0] === 'bws')).toBe(true)
})

// ── 0.12 · the artifact opens where the portal cannot ─────────────────────────────────────
const BANDA = { plugin: 'x100-masters', surface: 'desktop', component: 'AbovePrompt', requestId: 'r', props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 120, scroll: { offset: 0, bodyRows: 9 }, view: {} } } as const
const MIO = 'https://claude.ai/code/artifact/0123456789abcdef'
// The engine's tool as it answers: the list, a read, a publish (refused over an artifact not read).
const artefactos = (on: Parameters<TestBody>[1], lista: { title: string; url: string }[]) => {
  const vistos: Record<string, unknown>[] = []
  on('tool.call', (_$, e) => {
    const call = e as unknown as Record<string, unknown>
    vistos.push(call)
    const result = call.action === 'list' ? { artifacts: lista } : call.action === 'read' ? { read: {} } : { url: (call.url as string | undefined) ?? MIO, path: String(call.file_path) }

    return { result } as never
  })

  return vistos
}
const vacia = (on: Parameters<TestBody>[1]) => on('ui.render', { component: 'AbovePrompt' }, ($, e) => $.ui.resolve(e).Text({ children: '' } as never) as never)

test('in a cloud session the name above the prompt is the link to the artifact the computer published', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8', CLAUDE_CODE_REMOTE: 'true' })
  const h = harness($, on)
  vacia(on)
  const vistos = artefactos(on, [{ title: 'Tu AI Score by The 100x Co', url: MIO }])
  await $.command.run({ command: 'masters', args: 'portal' } as never)
  const banda = await $.ui.mount(BANDA as never)
  expect((await banda.find({ type: 'Link' }) as unknown as { props: { href: string } }).props.href).toBe(MIO)
  expect(await banda.find({ key: 'masters-open' })).toBeUndefined()
  await banda.unmount()
  // Nothing is opened, registered, sent nor published from there.
  expect([h.procesos.length, h.calls.length, vistos.filter(call => call.action === 'publish').length]).toEqual([0, 0, 0])
})

test('in a cloud session with no artifact yet, the button stays and says what to do; on a computer nothing changes', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8', CLAUDE_CODE_REMOTE: 'true' })
  const h = harness($, on)
  vacia(on)
  artefactos(on, [])
  await $.command.run({ command: 'masters', args: 'portal' } as never)
  const banda = await $.ui.mount(BANDA as never)
  expect(await banda.find({ key: 'masters-open' })).toBeDefined()
  expect(await banda.find({ type: 'Link' })).toBeUndefined()
  await banda.unmount()
  expect(h.toasts).toContain('Ábrelo una vez en tu computadora: después lo verás también aquí.')
  expect(h.procesos.length).toBe(0)
})

test('the computer publishes the page once a day: no other company, no admin data, one artifact; `/masters artefacto no` stops it', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const hoy = dayKey(Date.now())
  const h = harness($, on, { usage: dias(12), filas: [fila('f'.repeat(64), false, hoy, { nombre: 'BETO RUIZ', puntaje: 30, dias: 9 })] })
  // This computer also has OpenCode: its line is for the page on the computer only.
  on('fs.list', (_$, e) => (/opencode$/.test(e.path) ? { value: [{ name: 'opencode.db', kind: 'file', size: 1, mtimeMs: Date.now() }] } : { deny: 'no folder' }) as never)
  const vistos = artefactos(on, [])
  await $.command.run({ command: 'masters', args: 'artefacto' } as never)
  await wait(() => vistos.some(call => call.action === 'publish'))
  await wait(() => h.mem.get('artefactos') !== undefined)
  const page = h.files.get('tu-ai-score.artefacto.html') ?? ''
  expect(page).toContain('Beto Ruiz')
  expect(page.includes('id="g100x"')).toBe(false)
  expect(page.includes('data-tab="x"')).toBe(false)
  expect(page.includes('"admin":true')).toBe(false)
  expect(page).toContain('<footer>')
  expect(page.includes('OpenCode')).toBe(false)
  await $.command.run({ command: 'masters', args: 'artefacto' } as never)
  await new Promise(resolve => setTimeout(resolve, 60))
  expect(vistos.filter(call => call.action === 'publish').length).toBe(1)
  h.mem.set('artefactos', {})
  await $.command.run({ command: 'masters', args: 'artefacto no' } as never)
  await new Promise(resolve => setTimeout(resolve, 60))
  expect(vistos.filter(call => call.action === 'publish').length).toBe(1)
})

test('0.12: when the business areas finish their first calculation, the row goes out again with them, with no prompt typed', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  on('session.start', () => ({ cwd: '/work' }) as never)
  on('command.register', () => ({ value: undefined }) as never)
  on('fs.list', () => ({ deny: 'no folder' }))
  const h = harness($, on, { usage: dias(20) })
  h.mem.set('revision', 'sesiones-1')
  h.mem.set('areasFallo', 0)
  await $.session.start({ cwd: '/work', surface: 'terminal', isInteractive: true } as never)
  await wait(() => h.de('envia').length > 0)
  expect((h.mem.get('areas') as { deep?: boolean }).deep).toBe(true)
  expect(h.de('envia').length).toBeGreaterThan(0)
})
