// 0.12: does the person also use other AI tools? Names and dates only: what those tools wrote is nobody's business here, so this
// module never calls $.fs.read. Any path that rejects is simply no trace.
import type { EngineInterface } from 'claude-code'
import { dayKey } from './score'

export type OtraId = 'codex' | 'copilot' | 'antigravity' | 'opencode'
export type OtraIA = { id: OtraId; estado: 'activa' | 'reciente' | 'antes' | 'no_vista'; dias: number | null; ultimo: string | null }
export const OTRAS_DIAS = 60
const ACTIVA_DIAS = 7
// Stats are one call each: a long history must not turn into thousands of them.
const TOPE_STATS = 200
const DAY_MS = 86_400_000
const IDS: OtraId[] = ['codex', 'copilot', 'antigravity', 'opencode']
const ESTADOS: OtraIA['estado'][] = ['activa', 'reciente', 'antes', 'no_vista']

type Fs = Pick<EngineInterface, 'fs'>
type Entrada = { name: string; kind: string; size: number; mtimeMs: number }

async function lista($: Fs, path: string): Promise<Entrada[]> {
  try {
    return await $.fs.list(path)
  } catch {
    return []
  }
}

async function fecha($: Fs, path: string): Promise<number> {
  try {
    return (await $.fs.stat(path)).mtimeMs
  } catch {
    return 0
  }
}

// The day of a modification time, or null when it says nothing: zero, not a number, or more than a day ahead of the clock.
const diaDe = (mtimeMs: number, now: number): string | null => (Number.isFinite(mtimeMs) && mtimeMs > 0 && mtimeMs <= now + DAY_MS ? dayKey(mtimeMs) : null)

const ultimoDe = (dias: string[]): string | null => dias.reduce<string | null>((max, d) => (max === null || d > max ? d : max), null)

// One rule for the four tools: day keys compared the way `prune` does.
const estadoDe = (hayRastro: boolean, ultimo: string | null, now: number): OtraIA['estado'] => {
  if (!hayRastro) return 'no_vista'
  if (ultimo === null) return 'antes'
  if (ultimo >= dayKey(now - ACTIVA_DIAS * DAY_MS)) return 'activa'

  return ultimo >= dayKey(now - OTRAS_DIAS * DAY_MS) ? 'reciente' : 'antes'
}

// Codex keeps one folder per day: only the folders of the window are opened.
async function codex($: Fs, home: string, sep: string, now: number): Promise<OtraIA> {
  const raiz = [home, '.codex', 'sessions'].join(sep)
  const anos = (await lista($, raiz)).filter(e => e.kind === 'dir' && /^\d{4}$/.test(e.name))
  const ventana = Array.from({ length: OTRAS_DIAS + 1 }, (_, i) => dayKey(now - i * DAY_MS))
  const meses = [...new Set(ventana.map(k => k.slice(0, 7)))].filter(m => anos.some(a => a.name === m.slice(0, 4)))
  const usados: string[] = []
  for (const mes of meses) {
    const carpeta = [raiz, mes.slice(0, 4), mes.slice(5, 7)].join(sep)
    for (const dia of await lista($, carpeta)) {
      const key = `${mes}-${dia.name}`
      if (dia.kind !== 'dir' || !ventana.includes(key)) continue
      if ((await lista($, `${carpeta}${sep}${dia.name}`)).some(f => f.kind === 'file' && f.name.startsWith('rollout-'))) usados.push(key)
    }
  }
  const ultimo = ultimoDe(usados)
  // A year folder with nothing in the window is older use: its date would need a walk outside the window, so it stays unknown.
  const rastro = anos.length > 0

  return { id: 'codex', estado: estadoDe(rastro, ultimo, now), dias: rastro ? usados.length : null, ultimo }
}

// Copilot keeps one folder per session, and a listing gives folders no date: each one is asked.
async function copilot($: Fs, home: string, sep: string, now: number): Promise<OtraIA> {
  const raiz = [home, '.copilot', 'session-state'].join(sep)
  const sesiones = (await lista($, raiz)).filter(e => e.kind === 'dir').slice(0, TOPE_STATS)
  const dias: string[] = []
  for (const s of sesiones) {
    const d = diaDe(await fecha($, `${raiz}${sep}${s.name}`), now)
    if (d !== null) dias.push(d)
  }
  const desde = dayKey(now - OTRAS_DIAS * DAY_MS)
  const ultimo = ultimoDe(dias)

  return { id: 'copilot', estado: estadoDe(sesiones.length > 0, ultimo, now), dias: ultimo === null ? null : new Set(dias.filter(d => d >= desde)).size, ultimo }
}

// Antigravity's files do not tell which days were worked: only the last use.
async function antigravity($: Fs, home: string, sep: string, now: number): Promise<OtraIA> {
  const dias: string[] = []
  let rastro = false
  let stats = 0
  for (const app of ['antigravity', 'antigravity-ide']) {
    for (const sub of ['conversations', 'brain']) {
      const carpeta = [home, '.gemini', app, sub].join(sep)
      for (const e of await lista($, carpeta)) {
        rastro = true
        let mtime = e.mtimeMs
        if (e.kind === 'dir') {
          if (stats >= TOPE_STATS) continue
          stats++
          mtime = await fecha($, `${carpeta}${sep}${e.name}`)
        }
        const d = diaDe(mtime, now)
        if (d !== null) dias.push(d)
      }
    }
  }
  const ultimo = ultimoDe(dias)

  return { id: 'antigravity', estado: estadoDe(rastro, ultimo, now), dias: null, ultimo }
}

// OpenCode writes one database (and its write-ahead log): the date of those files is the last use.
async function opencode($: Fs, home: string, sep: string, now: number): Promise<OtraIA> {
  const archivos = (await lista($, [home, '.local', 'share', 'opencode'].join(sep))).filter(e => e.name === 'opencode.db' || e.name === 'opencode.db-wal')
  const ultimo = ultimoDe(archivos.map(e => diaDe(e.mtimeMs, now)).filter((d): d is string => d !== null))

  return { id: 'opencode', estado: estadoDe(archivos.length > 0, ultimo, now), dias: null, ultimo }
}

// Always the four tools, in this order.
export async function leeOtras($: Fs, home: string, sep: string, now: number): Promise<OtraIA[]> {
  return [await codex($, home, sep, now), await copilot($, home, sep, now), await antigravity($, home, sep, now), await opencode($, home, sep, now)]
}

// Pure: a value opened from another person's envelope is data from outside. Only known fields with known shapes come through.
export const parseOtras = (raw: unknown): OtraIA[] | null => {
  if (!Array.isArray(raw)) return null
  const out = new Map<OtraId, OtraIA>()
  for (const item of raw as unknown[]) {
    if (typeof item !== 'object' || item === null) continue
    const { id, estado, dias, ultimo } = item as Record<string, unknown>
    if (!IDS.includes(id as OtraId) || !ESTADOS.includes(estado as OtraIA['estado']) || out.has(id as OtraId)) continue
    if (dias !== null && !(typeof dias === 'number' && Number.isInteger(dias) && dias >= 0 && dias <= OTRAS_DIAS + 1)) continue
    if (ultimo !== null && !(typeof ultimo === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ultimo))) continue
    out.set(id as OtraId, { id: id as OtraId, estado: estado as OtraIA['estado'], dias, ultimo })
  }

  return [...out.values()]
}
