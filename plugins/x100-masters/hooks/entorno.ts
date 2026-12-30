// 0.12: the inventory of the person's Claude setup. Only counts leave this module: no names, no contents. The names it needs to
// know what was used (`Usos`) stay on the computer.
import type { EngineInterface } from 'claude-code'
import { dayKey } from './score'

export type PiezaId = 'skills' | 'comandos' | 'agentes' | 'reglas' | 'hooks' | 'plugins' | 'conectores' | 'tareas' | 'memoria'
// usadas: used in the last 60 days; null = cannot be known.
export type Pieza = { id: PiezaId; hay: number; usadas: number | null }
// name → last day used (YYYY-MM-DD).
export type Usos = { skills: Record<string, string>; agentes: Record<string, string>; comandos: Record<string, string>; conectores: Record<string, string> }

const USOS_DIAS = 60
const USOS_TOPE = 300
const PROYECTOS_TOPE = 300
const HAY_TOPE = 10_000
const DAY_MS = 86_400_000
const IDS: PiezaId[] = ['skills', 'comandos', 'agentes', 'reglas', 'hooks', 'plugins', 'conectores', 'tareas', 'memoria']

export const usosVacios = (): Usos => ({ skills: {}, agentes: {}, comandos: {}, conectores: {} })

// Names come from tool inputs and typed text: an object's inherited members (constructor, __proto__) are never a use.
const diaEn = (mapa: Record<string, string> | undefined, nombre: string): string | null => {
  if (mapa === undefined || !Object.prototype.hasOwnProperty.call(mapa, nombre)) return null
  const d: unknown = mapa[nombre]

  return typeof d === 'string' ? d : null
}

// Pure: null when there is nothing new, so the caller does not write the store on every tool call.
const anota = (usos: Usos, clase: keyof Usos, nombre: unknown, day: string): Usos | null => {
  if (typeof nombre !== 'string' || nombre === '' || nombre.length > 200) return null
  const antes = diaEn(usos[clase], nombre)
  if (antes !== null && antes >= day) return null

  return { ...usos, [clase]: { ...usos[clase], [nombre]: day } }
}

export const anotaUso = (usos: Usos, tool: string, input: Record<string, unknown>, day: string): Usos | null => {
  if (tool === 'Skill') return anota(usos, 'skills', input.skill, day)
  if (tool === 'Agent' || tool === 'Task') return anota(usos, 'agentes', input.subagent_type, day)
  const mcp = /^mcp__(.+?)__./.exec(tool)

  return mcp === null ? null : anota(usos, 'conectores', mcp[1], day)
}

// A pasted path (/home/x/file) is not a command: the token takes no further slash.
export const anotaComando = (usos: Usos, text: string, day: string): Usos | null => {
  const orden = /^\/([^\s/\\]+)(?=\s|$)/.exec(text)

  return orden === null ? null : anota(usos, 'comandos', orden[1], day)
}

// Pure: what is older than 60 days goes; at most 300 names per kind, the most recent ones.
export const podaUsos = (usos: Usos, now: number): Usos => {
  const desde = dayKey(now - USOS_DIAS * DAY_MS)
  const poda = (mapa: Record<string, string> | undefined): Record<string, string> =>
    Object.fromEntries(
      Object.entries(mapa ?? {})
        .filter(([, d]) => typeof d === 'string' && d >= desde)
        .sort(([, a], [, b]) => (a < b ? 1 : a > b ? -1 : 0))
        .slice(0, USOS_TOPE),
    )

  return { skills: poda(usos.skills), agentes: poda(usos.agentes), comandos: poda(usos.comandos), conectores: poda(usos.conectores) }
}

type Fs = Pick<EngineInterface, 'fs'>
type Entrada = { name: string; kind: string; size: number; mtimeMs: number }

async function lista($: Fs, path: string): Promise<Entrada[]> {
  try {
    return await $.fs.list(path)
  } catch {
    return []
  }
}

const objeto = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})

// The only files whose contents are read: two settings files and the list of connectors.
async function json($: Fs, path: string): Promise<Record<string, unknown>> {
  try {
    return objeto(JSON.parse(String(await $.fs.read(path))))
  } catch {
    return {}
  }
}

const cuentaHooks = (settings: Record<string, unknown>): number => {
  let n = 0
  for (const grupos of Object.values(objeto(settings.hooks))) {
    if (!Array.isArray(grupos)) continue
    for (const grupo of grupos as unknown[]) {
      const hooks = objeto(grupo).hooks
      if (Array.isArray(hooks)) n += (hooks as unknown[]).filter(h => objeto(h).type === 'command').length
    }
  }

  return n
}

const normal = (nombre: string) => nombre.replace(/[^A-Za-z0-9]/g, '_')

// Always the nine pieces, in this order.
export async function leeEntorno($: Fs, home: string, sep: string, now: number, usos: Usos): Promise<Pieza[]> {
  const claude = `${home}${sep}.claude`
  const desde = dayKey(now - USOS_DIAS * DAY_MS)
  const reciente = (d: string | null) => d !== null && d >= desde
  const carpetas = async (dir: string) => (await lista($, `${claude}${sep}${dir}`)).filter(e => e.kind === 'dir').map(e => e.name)
  const notas = async (dir: string) => (await lista($, `${claude}${sep}${dir}`)).filter(e => e.kind === 'file' && e.name.endsWith('.md')).map(e => e.name.slice(0, -3))

  const skills = await carpetas('skills')
  const comandos = await notas('commands')
  const agentes = await notas('agents')
  const settings = await json($, `${claude}${sep}settings.json`)
  const local = await json($, `${claude}${sep}settings.local.json`)
  const hooks = cuentaHooks(settings) + cuentaHooks(local)
  const plugins = Object.values(objeto(settings.enabledPlugins)).filter(v => v === true).length
  const conectores = Object.keys(objeto((await json($, `${home}${sep}.claude.json`)).mcpServers))
  const conectados = new Set(Object.keys(usos.conectores ?? {}).filter(n => reciente(diaEn(usos.conectores, n))).map(normal))

  let memorias = 0
  let memoriasUsadas = 0
  for (const proyecto of (await carpetas('projects')).slice(0, PROYECTOS_TOPE)) {
    for (const f of await lista($, [claude, 'projects', proyecto, 'memory'].join(sep))) {
      if (f.kind !== 'file' || !f.name.endsWith('.md')) continue
      memorias++
      if (f.mtimeMs <= now + DAY_MS && f.mtimeMs > 0 && reciente(dayKey(f.mtimeMs))) memoriasUsadas++
    }
  }

  const pieza = (id: PiezaId, hay: number, usadas: number | null): Pieza => ({ id, hay: Math.min(hay, HAY_TOPE), usadas: usadas === null ? null : Math.min(usadas, HAY_TOPE) })

  return [
    // A skill typed as /name arrives as a command, so both records count for it.
    pieza('skills', skills.length, skills.filter(n => reciente(diaEn(usos.skills, n)) || reciente(diaEn(usos.comandos, n))).length),
    pieza('comandos', comandos.length, comandos.filter(n => reciente(diaEn(usos.comandos, n))).length),
    pieza('agentes', agentes.length, agentes.filter(n => reciente(diaEn(usos.agentes, n))).length),
    pieza('reglas', (await notas('rules')).length, null),
    pieza('hooks', hooks, hooks),
    pieza('plugins', plugins, null),
    pieza('conectores', conectores.length, conectores.filter(n => conectados.has(normal(n))).length),
    pieza('tareas', (await carpetas('scheduled-tasks')).length, null),
    pieza('memoria', memorias, memoriasUsadas),
  ]
}

const cuenta = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= HAY_TOPE

// Pure: the same guard as parseOtras, for the inventory of another person.
export const parseEntorno = (raw: unknown): Pieza[] | null => {
  if (!Array.isArray(raw)) return null
  const out = new Map<PiezaId, Pieza>()
  for (const item of raw as unknown[]) {
    if (typeof item !== 'object' || item === null) continue
    const { id, hay, usadas } = item as Record<string, unknown>
    if (!IDS.includes(id as PiezaId) || out.has(id as PiezaId) || !cuenta(hay) || !(usadas === null || cuenta(usadas))) continue
    out.set(id as PiezaId, { id: id as PiezaId, hay, usadas })
  }

  return [...out.values()]
}
