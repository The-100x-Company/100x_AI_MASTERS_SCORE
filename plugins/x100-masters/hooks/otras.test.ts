import { expect, test } from 'claude-code/testing'
import { leeOtras, parseOtras } from './otras'

const DAY = 86_400_000
// Noon in Mexico City.
const NOW = Date.parse('2026-12-30T18:00:00Z')
const dia = (n: number) => new Date(NOW - 6 * 3_600_000 - n * DAY).toISOString().slice(0, 10)

type Nodo = { kind?: 'file' | 'dir'; mtime?: number }
// A tree of paths; parents are implied. Reading anything throws and is counted: the module must never try.
const fake = (nodos: Record<string, Nodo>, sep = '/') => {
  const listados: string[] = []
  let lecturas = 0
  let stats = 0
  const todos = new Map<string, Required<Nodo>>()
  for (const [path, n] of Object.entries(nodos)) {
    const partes = path.split('/')
    for (let i = 2; i < partes.length; i++) {
      const padre = partes.slice(0, i).join(sep)
      if (!todos.has(padre)) todos.set(padre, { kind: 'dir', mtime: 0 })
    }
    todos.set(partes.join(sep), { kind: n.kind ?? 'dir', mtime: n.mtime ?? 0 })
  }
  const $ = {
    fs: {
      read: async () => { lecturas++; throw new Error('read') },
      list: async (path: string) => {
        listados.push(path)
        if (!todos.has(path)) throw new Error('ENOENT')
        return [...todos].filter(([p]) => p.startsWith(path + sep) && !p.slice(path.length + 1).includes(sep))
          .map(([p, n]) => ({ name: p.slice(path.length + 1), kind: n.kind, size: 0, mtimeMs: n.kind === 'dir' ? 0 : n.mtime }))
      },
      stat: async (path: string) => {
        stats++
        const n = todos.get(path)
        if (n === undefined) throw new Error('ENOENT')
        return { mtimeMs: n.mtime }
      },
    },
  }

  return { $: $ as never, listados, lecturas: () => lecturas, stats: () => stats }
}

const rollout = (n: number) => ({ [`/h/.codex/sessions/${dia(n).replace(/-/g, '/')}/rollout-a.jsonl`]: { kind: 'file' as const } })
const de = async (nodos: Record<string, Nodo>, id: string) => (await leeOtras(fake(nodos).$, '/h', '/', NOW)).find(o => o.id === id)!

test('no folders: the four tools, in order, none seen', async () => {
  const r = await leeOtras(fake({}).$, '/h', '/', NOW)
  expect(r).toEqual(['codex', 'copilot', 'antigravity', 'opencode'].map(id => ({ id, estado: 'no_vista', dias: null, ultimo: null })))
})

test('codex counts the days with a rollout inside 60 days and opens nothing older', async () => {
  const f = fake({ ...rollout(0), ...rollout(60), ...rollout(61), [`/h/.codex/sessions/${dia(3).replace(/-/g, '/')}/otro.txt`]: { kind: 'file' } })
  const [codex] = await leeOtras(f.$, '/h', '/', NOW)
  expect(codex).toEqual({ id: 'codex', estado: 'activa', dias: 2, ultimo: dia(0) })
  const dias = f.listados.filter(p => /sessions\/\d{4}\/\d\d\/\d\d$/.test(p)).map(p => p.slice(-10).replace(/\//g, '-'))
  expect(dias.every(d => d >= dia(60) && d <= dia(0))).toBe(true)
  expect(dias.length <= 61).toBe(true)
})

test('estado limits: 7 and 8 days, 60 and 61', async () => {
  expect((await de(rollout(7), 'codex')).estado).toBe('activa')
  expect((await de(rollout(8), 'codex')).estado).toBe('reciente')
  expect((await de(rollout(60), 'codex')).estado).toBe('reciente')
  expect(await de(rollout(61), 'codex')).toEqual({ id: 'codex', estado: 'antes', dias: 0, ultimo: null })
})

const sesion = (n: number, id = `s${n}`) => ({ [`/h/.copilot/session-state/${id}`]: { mtime: NOW - n * DAY } })

test('copilot asks each session folder and counts distinct days, up to 200 folders', async () => {
  expect(await de({ ...sesion(2), ...sesion(2, 'otra'), ...sesion(60), ...sesion(61) }, 'copilot')).toEqual({ id: 'copilot', estado: 'activa', dias: 2, ultimo: dia(2) })
  expect(await de(sesion(90), 'copilot')).toEqual({ id: 'copilot', estado: 'antes', dias: 0, ultimo: dia(90) })
  const muchas = Object.assign({}, ...Array.from({ length: 250 }, (_, i) => sesion(1, `x${i}`)))
  const f = fake(muchas)
  await leeOtras(f.$, '/h', '/', NOW)
  expect(f.stats()).toBe(200)
})

test('unreadable and future dates: a trace without a date', async () => {
  for (const mtime of [0, Number.NaN, NOW + 2 * DAY]) {
    expect(await de({ '/h/.copilot/session-state/a': { mtime } }, 'copilot')).toEqual({ id: 'copilot', estado: 'antes', dias: null, ultimo: null })
  }
})

test('antigravity gives only the last use, from files and folders of both apps', async () => {
  const r = await de({
    '/h/.gemini/antigravity/conversations/a.pb': { kind: 'file', mtime: NOW - 20 * DAY },
    '/h/.gemini/antigravity-ide/brain/b': { mtime: NOW - 9 * DAY },
    '/h/.gemini/antigravity/brain/c.md': { kind: 'file', mtime: NOW + 5 * DAY },
  }, 'antigravity')
  expect(r).toEqual({ id: 'antigravity', estado: 'reciente', dias: null, ultimo: dia(9) })
})

test('opencode takes the newest of the database and its log; a Windows separator works; nothing is ever read', async () => {
  const f = fake({
    '/h/.local/share/opencode/opencode.db': { kind: 'file', mtime: NOW - 30 * DAY },
    '/h/.local/share/opencode/opencode.db-wal': { kind: 'file', mtime: NOW - DAY },
    ...rollout(1), ...sesion(1),
    '/h/.gemini/antigravity/brain/b': { mtime: NOW },
  }, '\\')
  const r = await leeOtras(f.$, '\\h', '\\', NOW)
  expect(r.map(o => o.estado)).toEqual(['activa', 'activa', 'activa', 'activa'])
  expect(r[3]).toEqual({ id: 'opencode', estado: 'activa', dias: null, ultimo: dia(1) })
  expect(f.lecturas()).toBe(0)
})

test('parseOtras keeps only known shapes', () => {
  const bueno = { id: 'codex', estado: 'activa', dias: 61, ultimo: '2026-12-30' }
  expect(parseOtras('x')).toBe(null)
  expect(parseOtras({ length: 1 })).toBe(null)
  expect(parseOtras([null, 1, '<b>', { ...bueno, id: '<img>' }, { ...bueno, estado: 'x' }, { ...bueno, dias: 62 }, { ...bueno, dias: Number.NaN },
    { ...bueno, dias: 1.5 }, { ...bueno, ultimo: '<script>' }, { ...bueno, ultimo: ['2026-12-30'] }])).toEqual([])
  expect(parseOtras([{ ...bueno, extra: '<b>' }])).toEqual([bueno])
  expect(parseOtras(Array.from({ length: 100_000 }, () => bueno))).toEqual([bueno])
})
