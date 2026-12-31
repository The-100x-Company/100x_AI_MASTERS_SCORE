import { expect, test, mock } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import { HAIKU_SYSTEM } from './rubric'
import { SCALE_VERSION, dayKey } from './score'

// 0.9.2 (CR2): the first sweep reads each day of the last 60 with Haiku. A day whose reading failed is not marked done, and the
// sweep is closed (`barrido` = the sweep version) only when no day is left, or after three attempts. An install whose sweep
// is already closed makes no model call at all after updating.
const SWEEP = `v4-${SCALE_VERSION}`
const DAY = 86_400_000
const wait = async (until: () => boolean) => {
  for (let i = 0; i < 600 && !until(); i++) await new Promise(resolve => setTimeout(resolve, 5))
}

const transcript = (days: number[]) =>
  days
    .map(back => JSON.stringify({ type: 'user', timestamp: new Date(Date.now() - back * DAY).toISOString(), origin: { kind: 'human' }, sessionId: 's1', message: { content: `revisa el error ${back} del formulario de registro y dime cómo quedó` } }))
    .join('\n')

type Options = { barrido: string; days?: number[]; haiku: (n: number) => boolean; store?: [string, unknown][]; ilegible?: boolean }
const harness = ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], options: Options) => {
  const mem = new Map<string, unknown>([['barrido', options.barrido], ['areasFallo', Date.now()], ...(options.store ?? [])])
  const text = transcript(options.days ?? [3, 2, 1])
  let haiku = 0
  let closed = 0
  const systems: (readonly { text: string; cache?: boolean }[] | undefined)[] = []
  on('store.get', (_$, e) => ({ value: mem.get(e.key) }))
  on('store.set', (_$, e) => {
    mem.set(e.key, e.value)
    if (e.key === 'barridoEnCurso' && e.value === 0) closed += 1

    return { value: undefined }
  })
  on('session.identity', () => ({ value: { kind: 'claude.ai', email: 'ana.ruiz@acme.com', organizationId: 'org-acme', isVerified: true } }))
  on('fs.exists', () => ({ value: false }))
  on('fs.list', (_$, e) => {
    if (/projects$/.test(e.path) && options.ilegible === true) return { deny: 'no access' }
    if (/projects$/.test(e.path)) return { value: [{ name: 'p1', kind: 'dir', size: 0, mtimeMs: Date.now(), isLink: false }] } as never
    if (/p1$/.test(e.path)) return { value: [{ name: 'a.jsonl', kind: 'file', size: text.length, mtimeMs: Date.now(), isLink: false }] } as never

    return { deny: 'no folder' }
  })
  on('fs.read', (_$, e) => (/a\.jsonl$/.test(e.path) ? { value: text } : { deny: 'no file' }))
  on('fs.write', () => ({ value: undefined }))
  on('session.start', () => ({ cwd: '/work' }) as never)
  on('command.register', () => ({ value: undefined }) as never)
  on('http.fetch', () => ({ deny: 'offline' }))
  on('model.complete', (_$, e) => {
    if (!String(e.prompt).includes('### Prompt 1')) return { value: { isAnswered: false, reason: 'no' } } as never
    haiku += 1
    systems.push(e.systemBlocks)
    const ok = options.haiku(haiku)
    const usage = { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }

    return { value: ok ? { isAnswered: true, text: '{"niveles":{"criterios":4}}', usage } : { isAnswered: false, reason: 'api-error' } } as never
  })
  const start = () => $.session.start({ cwd: '/work', surface: 'terminal', isInteractive: true } as never)

  return { mem, start, systems, haiku: () => haiku, closed: () => closed }
}

test('a sweep whose readings all fail is not closed: it tries again at the next start and closes after three attempts', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { barrido: 'v3', haiku: () => false })
  await h.start()
  await wait(() => h.closed() >= 1)
  expect(h.haiku()).toBe(3)
  expect(h.mem.get('barrido')).toBe('v3')
  expect(h.mem.get('barridoLeidos')).toEqual([])
  await h.start()
  await wait(() => h.closed() >= 2)
  expect(h.haiku()).toBe(6)
  expect(h.mem.get('barrido')).toBe('v3')
  await h.start()
  await wait(() => h.closed() >= 3)
  expect(h.mem.get('barrido')).toBe(SWEEP)
  const calls = h.haiku()
  await h.start()
  await new Promise(resolve => setTimeout(resolve, 150))
  expect(h.haiku()).toBe(calls)
})

test('a day whose reading failed is read again alone; the sweep closes when none is left', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  // The second reading of the first start fails; every other one answers.
  const h = harness($, on, { barrido: 'v3', haiku: n => n !== 2 })
  await h.start()
  await wait(() => h.closed() >= 1)
  expect(h.haiku()).toBe(3)
  expect(h.mem.get('barrido')).toBe('v3')
  expect((h.mem.get('barridoLeidos') as string[]).length).toBe(2)
  await h.start()
  await wait(() => h.closed() >= 2)
  expect(h.haiku()).toBe(4)
  expect(h.mem.get('barrido')).toBe(SWEEP)
  expect(h.mem.get('barridoLeidos')).toEqual([])
})

test('an install whose sweep is already closed makes no model call after updating (the control below proves the same files do read with an older sweep)', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const closed = harness($, on, { barrido: SWEEP, haiku: () => true })
  await closed.start()
  await new Promise(resolve => setTimeout(resolve, 250))
  expect(closed.haiku()).toBe(0)
  expect(closed.mem.get('barrido')).toBe(SWEEP)
})

test('control: with an older sweep version the same transcripts are read with Haiku', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const older = harness($, on, { barrido: 'v3', haiku: () => true })
  await older.start()
  await wait(() => older.closed() >= 1)
  expect(older.haiku()).toBe(3)
  expect(older.mem.get('barrido')).toBe(SWEEP)
})

// 0.9.2 (CR8): the rubric of Haiku (the stable prefix of every call) goes as a system block marked for the prompt cache.
test('the Haiku rubric is a system block marked for the prompt cache', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { barrido: 'v3', haiku: () => true })
  await h.start()
  await wait(() => h.closed() >= 1)
  expect(h.systems.length).toBe(3)
  for (const blocks of h.systems) {
    expect(blocks?.length).toBe(1)
    expect(blocks?.[0]?.cache).toBe(true)
    expect(blocks?.[0]?.text).toBe(HAIKU_SYSTEM)
  }
})

test('0.12: a folder of records that cannot be read is not «no records»: the sweep stays open and is tried again', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { barrido: 'v3', haiku: () => true, ilegible: true })
  await h.start()
  await wait(() => h.closed() >= 1)
  expect(h.mem.get('barrido')).toBe('v3')
})

test('0.12: what the live log noted before the sweep, when this computer knew one day, does not stay over the rebuilt scores', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const ayer = dayKey(Date.now() - 86_400_000)
  const vacio = dayKey(Date.now() - 5 * 86_400_000)
  const h = harness($, on, { barrido: 'v3', haiku: () => true, store: [['scoreLog', { [ayer]: { real: 1, actual: -1, escala: SCALE_VERSION }, [vacio]: { real: 0, actual: 0, escala: SCALE_VERSION } }]] })
  await h.start()
  await wait(() => h.closed() >= 1)
  const log = h.mem.get('scoreLog') as Record<string, { actual: number }>
  expect(log[ayer]?.actual).toBeGreaterThan(-1)
  expect(log[vacio]).toBeUndefined()
})

test('0.12: a person with no Claude Code records at all: the sweep closes at the third start and does not stay open for ever', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const h = harness($, on, { barrido: 'v3', haiku: () => true, ilegible: true })
  for (const n of [1, 2, 3]) {
    await h.start()
    await wait(() => h.closed() >= n)
    expect(h.mem.get('barrido')).toBe(n < 3 ? 'v3' : SWEEP)
  }
})

test('0.12: a long sweep renews its lock after each day it reads', async ($, on) => {
  mock.env(on, { LC_ALL: 'es_MX.UTF-8' })
  const vistos: unknown[] = []
  const h: { mem?: Map<string, unknown> } = {}
  const real = harness($, on, { barrido: 'v3', haiku: () => { vistos.push(h.mem?.get('barridoEnCurso')); return true } })
  h.mem = real.mem
  await real.start()
  await wait(() => real.closed() >= 1)
  expect(vistos.length).toBe(3)
  expect(new Set(vistos).size).toBe(3)
})
