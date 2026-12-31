import { expect, test, mock } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import { SCALE_VERSION, dayKey, emptyDay } from './score'
import type { Usage } from './score'

// 0.12: a session is counted when the person types in it, and the days counted wrong before are put right once, with no model call.
const SWEEP = `v4-${SCALE_VERSION}`
const DAY = 86_400_000
const hace = (n: number) => dayKey(Date.now() - n * DAY)
const wait = async (until: () => boolean) => { for (let i = 0; i < 600 && !until(); i++) await new Promise(resolve => setTimeout(resolve, 5)) }
const base = (path: string) => /[^\\/]+$/.exec(path)?.[0] ?? path
const linea = (back: number, sesion: string) => JSON.stringify({ type: 'user', timestamp: new Date(Date.now() - back * DAY).toISOString(), origin: { kind: 'human' }, sessionId: sesion, uuid: `${back}-${sesion}`, message: { content: `revisa el error ${back} del formulario y dime cómo quedó` } })

const harness = ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], store: [string, unknown][], o: { transcript?: string; correo?: string; conversaciones?: string; responde?: string } = {}) => {
  const mem = new Map<string, unknown>([['barrido', SWEEP], ['areasFallo', Date.now()], ['avisoVisto', 1], ['daily', dayKey(Date.now())], ...store])
  const files = new Map<string, string>(o.transcript === undefined ? [] : [['a.jsonl', o.transcript]])
  const borrados: string[] = []
  const procesos: string[][] = []
  let leidas = 0
  let modelo = 0
  let sesion = 's-1'
  on('store.get', (_$, e) => ({ value: structuredClone(mem.get(e.key)) }))
  on('store.set', (_$, e) => { mem.set(e.key, e.value); return { value: undefined } })
  on('session.identity', () => ({ value: { kind: 'claude.ai', email: 'ana.ruiz@acme.com', organizationId: 'org-acme', isVerified: true } }))
  on('session.id', () => ({ value: sesion }) as never)
  on('session.start', () => ({ cwd: '/work' }) as never)
  on('command.register', () => ({ value: undefined }) as never)
  on('prompt.submit', (_$, e) => ({ text: e.text }) as never)
  on('fs.exists', () => ({ value: false }))
  on('fs.list', (_$, e) => {
    const entry = (name: string, kind: string, size = 0) => ({ name, kind, size, mtimeMs: Date.now(), isLink: false })
    if (/projects$/.test(e.path)) return { value: [entry('p1', 'dir')] } as never
    if (/p1$/.test(e.path) && files.has('a.jsonl')) return { value: [entry('a.jsonl', 'file', files.get('a.jsonl')!.length)] } as never
    if (/Downloads$/.test(e.path)) return { value: [entry('data-2026.zip', 'file', 10)] } as never
    return { deny: 'no folder' }
  })
  on('fs.stat', (_$, e) => (files.has(base(e.path)) ? { value: { size: files.get(base(e.path))!.length, mtimeMs: Date.now() } } : { deny: 'no' }) as never)
  on('fs.read', (_$, e) => { if (base(e.path) === 'a.jsonl') leidas += 1; return files.has(base(e.path)) ? { value: files.get(base(e.path)) as string } : { deny: 'no file' } })
  on('fs.write', (_$, e) => { files.set(base(e.path), e.text); return { value: undefined } })
  on('fs.remove', (_$, e) => { borrados.push(base(e.path)); files.delete(base(e.path)); return { value: undefined } } )
  on('process.run', (_$, e) => {
    const argv = [...(e as unknown as { argv: string[] }).argv]
    procesos.push(argv)
    if (argv.includes('users.json') || argv.includes('*users.json')) files.set('users.json', JSON.stringify([{ email_address: o.correo ?? 'ana.ruiz@acme.com' }]))
    if (argv.includes('conversations.json') || argv.includes('*conversations.json')) files.set('conversations.json', o.conversaciones ?? '[]')
    return { value: { exitCode: 0, stdout: '', stderr: '' } } as never
  })
  on('http.fetch', () => ({ deny: 'offline' }))
  on('model.complete', () => { modelo += 1; return { value: o.responde === undefined ? { isAnswered: false, reason: 'no' } : { isAnswered: true, text: o.responde, usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } } as never })
  return { mem, files, borrados, procesos, leidas: () => leidas, modelo: () => modelo, usa: (id: string) => { sesion = id }, start: () => $.session.start({ cwd: '/work', surface: 'terminal', isInteractive: true } as never), escribe: (text: string) => $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } } as never) }
}

test('opening Claude is not a session; typing in it is, once per session', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, [['revision', 'sesiones-1']])
  await h.start()
  await h.start()
  await new Promise(resolve => setTimeout(resolve, 80))
  const hoy = () => (h.mem.get('usage') as Usage | undefined)?.[dayKey(Date.now())]
  expect(hoy()?.sessions ?? 0).toBe(0)
  await h.escribe('revisa el formulario')
  await wait(() => hoy()?.prompts === 1)
  await h.escribe('y ahora el botón')
  await wait(() => hoy()?.prompts === 2)
  expect(hoy()?.sessions).toBe(1)
  h.usa('s-2')
  await h.escribe('otra cosa')
  await wait(() => hoy()?.prompts === 3)
  expect(hoy()?.sessions).toBe(2)
})

test('the days counted wrong are put right once: fewer sessions, the same prompts, no day added, no model call', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const dia = (prompts: number, sessions: number) => ({ ...emptyDay(Date.now()), prompts, sessions, tokens: 5_000 })
  const usage: Usage = { [hace(3)]: dia(9, 90), [hace(4)]: dia(7, 2), [hace(8)]: dia(5, 60) }
  const h = harness($, on, [['usage', usage], ['scoreLog', { [hace(3)]: { actual: 77, real: 78, escala: SCALE_VERSION } }]], { transcript: [linea(3, 'x'), linea(3, 'y'), linea(4, 'x'), linea(4, 'y'), linea(4, 'z'), linea(6, 'x')].join('\n') })
  await h.start()
  await wait(() => h.mem.get('revision') !== undefined)
  const now = h.mem.get('usage') as Usage
  // Seen in the records: 2 sessions, not 90. Never more than it had. Without records: no more sessions than prompts.
  expect([now[hace(3)]?.sessions, now[hace(4)]?.sessions, now[hace(8)]?.sessions]).toEqual([2, 2, 5])
  expect([now[hace(3)]?.prompts, now[hace(4)]?.prompts, now[hace(8)]?.prompts, now[hace(3)]?.tokens]).toEqual([9, 7, 5, 5_000])
  expect(now[hace(6)]).toBeUndefined()
  // The log of what the person saw those days is not rewritten.
  expect(h.mem.get('scoreLog')).toMatchObject({ [hace(3)]: { actual: 77 } })
  expect(h.modelo()).toBe(0)
  const lecturas = h.leidas()
  await h.start()
  await new Promise(resolve => setTimeout(resolve, 150))
  expect(h.leidas()).toBe(lecturas)
})

const chat = (n: number) => JSON.stringify(Array.from({ length: n }, (_, k) => ({ uuid: `c${k}`, chat_messages: [{ sender: 'human', created_at: new Date(Date.now() - (k + 1) * DAY).toISOString(), text: `resume el contrato ${k}` }] })))
const pide = ($: Parameters<TestBody>[0], args: string) => $.command.run({ command: 'masters', args } as Parameters<typeof $.command.run>[0]) as unknown as Promise<{ text: string }>

test('/masters chat reads the person\'s own export, leaves nothing behind and can be undone', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, [['revision', 'sesiones-1']], { conversaciones: chat(4) })
  expect((await pide($, 'chat')).text).toContain('4 prompts en 4 días')
  expect(Object.keys((h.mem.get('fuentes') as { chat: { usage: Usage } }).chat.usage).length).toBe(4)
  expect([h.files.has('users.json'), h.files.has('conversations.json')]).toEqual([false, false])
  // The ZIP is the person's: it is never deleted.
  expect(h.borrados.some(name => /zip/i.test(name))).toBe(false)
  expect((await pide($, 'chat quitar')).text).toContain('Quité tu chat')
  expect((h.mem.get('fuentes') as { chat?: unknown }).chat).toBeUndefined()
})

test('/masters chat refuses the export of another account and what is not an export; nothing is stored', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, [['revision', 'sesiones-1']], { conversaciones: chat(4), correo: 'beto@acme.com' })
  expect((await pide($, 'chat')).text).toContain('otra cuenta')
  expect((await pide($, 'chat C:\\x\\datos.txt')).text).toContain('ZIP')
  expect(h.mem.get('fuentes')).toBeUndefined()
})

test('0.12: the phrases of the chat wait while the business areas are not calculated yet, instead of being lost', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, [['revision', 'sesiones-1']], { conversaciones: chat(4), responde: '{"niveles":{"criterios":4}}' })
  await pide($, 'chat')
  await wait(() => ((h.mem.get('frasesPend') as unknown[] | undefined) ?? []).length === 4)
  expect((h.mem.get('frasesPend') as { text: string }[]).map(item => item.text).sort()).toEqual([0, 1, 2, 3].map(k => `resume el contrato ${k}`))
})

test('0.12: a daily evaluation the model did not answer does not spend the day: it waits an hour and tries again', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  on('turn.complete', () => ({ text: '' }) as never)
  const uso: Usage = Object.fromEntries([1, 2, 3].map(n => [hace(n), { ...emptyDay(Date.now()), prompts: 20, sessions: 2 }]))
  const h = harness($, on, [['revision', 'sesiones-1'], ['daily', ''], ['usage', uso]])
  const turno = () => $.turn.complete({ reason: 'answer', answer: 'listo' } as never)
  await turno()
  await wait(() => typeof h.mem.get('dailyFallo') === 'number')
  expect(h.mem.get('daily')).toBe('')
  const llamadas = h.modelo()
  expect(llamadas).toBeGreaterThan(0)
  await turno()
  await new Promise(resolve => setTimeout(resolve, 200))
  expect(h.modelo()).toBe(llamadas)
  h.mem.set('dailyFallo', Date.now() - 2 * 3_600_000)
  await turno()
  await wait(() => h.modelo() > llamadas)
  expect(h.modelo()).toBeGreaterThan(llamadas)
})

test('0.12: the private artifact carries no note of what the person wrote and no business result they have not published', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  on('turn.complete', () => ({ text: '' }) as never)
  on('ui.toast', () => ({ value: undefined }) as never)
  const acciones: string[] = []
  on('tool.call', (_$, e) => { const args = e as unknown as { action: string }; acciones.push(args.action); return { result: args.action === 'list' ? { artifacts: [] } : { url: 'https://claude.ai/code/artifact/0123456789abcdef' } } as never })
  const uso: Usage = Object.fromEntries([1, 2, 3].map(n => [hace(n), { ...emptyDay(Date.now()), prompts: 20, sessions: 2 }]))
  const talento = { days: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => [hace(n), { w: { builder: 5, strategist: 4, data: 2 }, total: 14, n: 20, c: 9 }])), evidence: { builder: ['NOTA-PRIVADA'] } }
  const mio = { id: 'r1', estado: 'propuesto', titulo: 'RESULTADO-SIN-PUBLICAR', nombre: 'RESULTADO-SIN-PUBLICAR', area: 'ventas', antes: 10, despues: 20, unidad: '%', dia: hace(1), sube: true, tipo: 'avance' }
  const h = harness($, on, [['revision', 'sesiones-1'], ['daily', ''], ['usage', uso], ['talento', talento], ['impactoMios', { r1: mio }]], { responde: '{"niveles":{"criterios":4}}' })
  await $.turn.complete({ reason: 'answer', answer: 'listo' } as never)
  await wait(() => acciones.includes('publish'))
  const pagina = [...h.files.entries()].find(([name]) => name.endsWith('.artefacto.html'))?.[1] ?? ''
  expect(pagina.length).toBeGreaterThan(10_000)
  expect(pagina.includes('NOTA-PRIVADA')).toBe(false)
  expect(pagina.includes('RESULTADO-SIN-PUBLICAR')).toBe(false)
})
