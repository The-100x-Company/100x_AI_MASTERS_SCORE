import { expect, test } from 'claude-code/testing'
import { anotaComando, anotaUso, leeEntorno, parseEntorno, podaUsos, usosVacios } from './entorno'
import type { Usos } from './entorno'

const DAY = 86_400_000
// Noon in Mexico City.
const NOW = Date.parse('2026-12-30T18:00:00Z')
const dia = (n: number) => new Date(NOW - 6 * 3_600_000 - n * DAY).toISOString().slice(0, 10)

// Files are given with contents or a time; folders are implied by the paths.
type Nodo = { texto?: string; mtime?: number; dir?: boolean }
const fake = (nodos: Record<string, Nodo>) => {
  const todos = new Map<string, Nodo>()
  for (const [path, n] of Object.entries(nodos)) {
    const partes = path.split('/')
    for (let i = 2; i < partes.length; i++) todos.set(partes.slice(0, i).join('/'), { dir: true })
    todos.set(path, n)
  }
  const leidos: string[] = []
  const $ = {
    fs: {
      read: async (path: string) => {
        leidos.push(path)
        const n = todos.get(path)
        if (n?.texto === undefined) throw new Error('ENOENT')
        return n.texto
      },
      list: async (path: string) => {
        if (!todos.has(path)) throw new Error('ENOENT')
        return [...todos].filter(([p]) => p.startsWith(`${path}/`) && !p.slice(path.length + 1).includes('/'))
          .map(([p, n]) => ({ name: p.slice(path.length + 1), kind: n.dir ? 'dir' : 'file', size: 0, mtimeMs: n.dir ? 0 : (n.mtime ?? 0) }))
      },
    },
  }

  return { $: $ as never, leidos }
}

const mapa = (r: { id: string; hay: number; usadas: number | null }[]) => Object.fromEntries(r.map(p => [p.id, [p.hay, p.usadas]]))
const ORDEN = ['skills', 'comandos', 'agentes', 'reglas', 'hooks', 'plugins', 'conectores', 'tareas', 'memoria']

test('nothing installed: the nine pieces in order, all zero', async () => {
  const r = await leeEntorno(fake({}).$, '/h', '/', NOW, usosVacios())
  expect(r.map(p => p.id)).toEqual(ORDEN)
  expect(mapa(r)).toEqual({ skills: [0, 0], comandos: [0, 0], agentes: [0, 0], reglas: [0, null], hooks: [0, 0], plugins: [0, null], conectores: [0, 0], tareas: [0, null], memoria: [0, 0] })
})

const hooks = JSON.stringify({ hooks: { PreToolUse: [{ hooks: [{ type: 'command', command: 'a' }, { type: 'prompt' }] }, null], Stop: 'x' }, enabledPlugins: { 'uno@m': true, 'dos@m': false, 'tres@m': 'true' } })
const CASA: Record<string, Nodo> = {
  '/h/.claude/skills/informe': { dir: true },
  '/h/.claude/skills/viejo': { dir: true },
  '/h/.claude/skills/tecleado': { dir: true },
  '/h/.claude/skills/suelto.md': {},
  '/h/.claude/commands/sube.md': {},
  '/h/.claude/commands/nota.txt': {},
  '/h/.claude/agents/revisor.md': {},
  '/h/.claude/rules/una.md': {},
  '/h/.claude/settings.json': { texto: hooks },
  '/h/.claude/settings.local.json': { texto: JSON.stringify({ hooks: { Stop: [{ hooks: [{ type: 'command', command: 'b' }] }] } }) },
  '/h/.claude.json': { texto: JSON.stringify({ mcpServers: { 'mi-crm.local': {}, otro: {} } }) },
  '/h/.claude/scheduled-tasks/diaria': { dir: true },
  '/h/.claude/projects/p/memory/a.md': { mtime: NOW - 60 * DAY },
  '/h/.claude/projects/p/memory/b.md': { mtime: NOW - 61 * DAY },
  '/h/.claude/projects/q/memory/c.md': { mtime: NOW + 3 * DAY },
}

test('counts what exists and what was used in 60 days, and returns no names', async () => {
  const usos: Usos = {
    skills: { informe: dia(60), viejo: dia(61), 'plugin:viejo': dia(0), fantasma: dia(0) },
    comandos: { tecleado: dia(1), sube: dia(5) },
    agentes: { revisor: dia(2) },
    conectores: { mi_crm_local: dia(3), otro: dia(61) },
  }
  const f = fake(CASA)
  const r = await leeEntorno(f.$, '/h', '/', NOW, usos)
  expect(mapa(r)).toEqual({ skills: [3, 2], comandos: [1, 1], agentes: [1, 1], reglas: [1, null], hooks: [2, 2], plugins: [1, null], conectores: [2, 1], tareas: [1, null], memoria: [3, 1] })
  expect(f.leidos).toEqual(['/h/.claude/settings.json', '/h/.claude/settings.local.json', '/h/.claude.json'])
  expect(/informe|revisor|sube|crm|diaria|uno@m/.test(JSON.stringify(r))).toBe(false)
})

test('malformed or odd JSON counts zero', async () => {
  for (const texto of ['{no', 'null', '[1]', '"x"', '{"hooks":[1],"enabledPlugins":"x","mcpServers":["a"]}']) {
    const r = await leeEntorno(fake({ '/h/.claude/settings.json': { texto }, '/h/.claude.json': { texto } }).$, '/h', '/', NOW, usosVacios())
    expect([mapa(r).hooks, mapa(r).plugins, mapa(r).conectores]).toEqual([[0, 0], [0, null], [0, 0]])
  }
})

test('prototype names are not uses, and at most 300 project folders are walked', async () => {
  const nodos: Record<string, Nodo> = { '/h/.claude/skills/constructor': { dir: true }, '/h/.claude/skills/__proto__': { dir: true }, '/h/.claude/skills/toString': { dir: true } }
  for (let i = 0; i < 305; i++) nodos[`/h/.claude/projects/p${i}/memory/m.md`] = { mtime: NOW }
  const r = await leeEntorno(fake(nodos).$, '/h', '/', NOW, usosVacios())
  expect([mapa(r).skills, mapa(r).memoria]).toEqual([[3, 0], [300, 300]])
  const u = anotaUso(usosVacios(), 'Skill', { skill: '__proto__' }, dia(0))!
  expect(mapa(await leeEntorno(fake(nodos).$, '/h', '/', NOW, podaUsos(u, NOW))).skills).toEqual([3, 1])
})

test('anotaUso notes skills, agents and connectors, and says null when nothing changes', () => {
  const v = usosVacios()
  expect(anotaUso(v, 'Skill', { skill: 'p:x' }, dia(0))?.skills).toEqual({ 'p:x': dia(0) })
  expect(anotaUso(v, 'Agent', { subagent_type: 'r' }, dia(0))?.agentes).toEqual({ r: dia(0) })
  expect(anotaUso(v, 'Task', { subagent_type: 'r' }, dia(0))?.agentes).toEqual({ r: dia(0) })
  expect(anotaUso(v, 'mcp__claude-in-chrome__navigate', {}, dia(0))?.conectores).toEqual({ 'claude-in-chrome': dia(0) })
  expect([anotaUso(v, 'Bash', {}, dia(0)), anotaUso(v, 'Skill', { skill: 7 }, dia(0)), anotaUso(v, 'mcp__solo', {}, dia(0))]).toEqual([null, null, null])
  const u = anotaUso(v, 'Skill', { skill: 'x' }, dia(1))!
  expect(anotaUso(u, 'Skill', { skill: 'x' }, dia(1))).toBe(null)
  expect(anotaUso(u, 'Skill', { skill: 'x' }, dia(0))?.skills).toEqual({ x: dia(0) })
  expect(v).toEqual(usosVacios())
})

test('anotaComando takes the first token of a slash prompt only', () => {
  expect(anotaComando(usosVacios(), '/sube todo ya', dia(0))?.comandos).toEqual({ sube: dia(0) })
  expect(anotaComando(usosVacios(), '/p:x', dia(0))?.comandos).toEqual({ 'p:x': dia(0) })
  for (const t of ['sube', ' /sube', '/', '/home/ana/a.md', 'ver /sube']) expect(anotaComando(usosVacios(), t, dia(0))).toBe(null)
})

test('podaUsos keeps 60 days and the 300 most recent names', () => {
  const muchos = Object.fromEntries(Array.from({ length: 301 }, (_, i) => [`n${i}`, i === 150 ? dia(10) : dia(1)]))
  const r = podaUsos({ ...usosVacios(), skills: muchos, agentes: { a: dia(60), b: dia(61) } }, NOW)
  expect(Object.keys(r.skills).length).toBe(300)
  expect(r.skills.n150).toBe(undefined)
  expect(r.agentes).toEqual({ a: dia(60) })
  expect(podaUsos({} as never, NOW)).toEqual(usosVacios())
})

test('parseEntorno keeps only known shapes', () => {
  const bueno = { id: 'skills', hay: 10_000, usadas: null }
  expect(parseEntorno(null)).toBe(null)
  expect(parseEntorno([null, '<b>', { ...bueno, id: '<img>' }, { ...bueno, hay: 10_001 }, { ...bueno, hay: -1 }, { ...bueno, hay: Number.NaN }, { ...bueno, hay: '3' },
    { ...bueno, usadas: 1.5 }, { ...bueno, usadas: '<b>' }, { id: 'skills', hay: 1 }])).toEqual([])
  expect(parseEntorno([{ ...bueno, nombre: 'x' }])).toEqual([bueno])
  expect(parseEntorno(Array.from({ length: 100_000 }, () => bueno))).toEqual([bueno])
})
