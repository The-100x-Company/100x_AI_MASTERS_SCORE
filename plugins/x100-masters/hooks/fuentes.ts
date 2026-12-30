// 0.12 (Tomás, 2026-12-30): the score measures the person, not one tool. Claude Code is counted live; this module adds the rest of Claude that
// can be read by an official road:
//  - Cowork: its sessions stay on this computer, in the desktop app's own folder, written the way Claude Code writes its own. Read on its own.
//  - Chat (web, desktop, phone and what is asked inside projects): claude.ai has no way to read it from a program on Pro, Max or Team, and
//    its terms forbid scraping it. The road is the person's own export (Settings › Privacy › Export data): the person asks for the ZIP and
//    this module reads it here.
// Only the usual daily counters come out, and a few prompts per day for the same readers as always. Nothing else is kept.
import type { EngineInterface } from 'claude-code'
import { dayKey, emptyDay, mentionsFile, mentionsPlan } from './score'
import type { DayText, Usage } from './score'
import { scanLine } from './backfill'
import type { Sweep } from './backfill'
import { cleanPromptText, clipPrompt } from './prompt-text'

export type FuenteId = 'code' | 'cowork' | 'chat'
// dias: days with prompts in the last 60; null = not connected.
export type Fuente = { id: FuenteId; dias: number | null; ultimo: string | null }
// `texto`: what the readers said of that source's prompts, kept with it.
export type Fuentes = { cowork?: { usage: Usage; dia: string; texto?: DayText }; chat?: { usage: Usage; al: string; texto?: DayText } }

type Fs = Pick<EngineInterface, 'fs'>
type Entrada = { name: string; kind: string; size: number; mtimeMs: number }
const objeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const SAMPLE = 40

async function lista($: Fs, path: string): Promise<Entrada[]> {
  try {
    return await $.fs.list(path)
  } catch {
    return []
  }
}

// ── Cowork ───────────────────────────────────────────────────────────────────────────────────────────
const SESIONES = 'local-agent-mode-sessions'
const NIVELES = 8
const TOPE_CARPETAS = 3_000
// What the person or Claude left inside a session is not the session's record.
const AJENAS = new Set(['outputs', 'uploads', 'node_modules', 'rpm', 'skills', 'plugins', 'cowork_plugins', 'memory', '.git'])

// Every place the desktop app keeps its data in: the classic one, the Windows Store one and the one with a folder per account.
export async function raicesCowork($: Fs, home: string, sep: string): Promise<string[]> {
  if (sep !== '\\') return [[home, 'Library', 'Application Support', 'Claude', SESIONES].join(sep), [home, '.config', 'Claude', SESIONES].join(sep)]
  const local = [home, 'AppData', 'Local'].join(sep)
  const out = [[home, 'AppData', 'Roaming', 'Claude', SESIONES].join(sep)]
  for (const e of await lista($, `${local}${sep}Claude-Data`)) if (e.kind === 'dir') out.push([local, 'Claude-Data', e.name, SESIONES].join(sep))
  for (const e of await lista($, `${local}${sep}Packages`)) if (e.kind === 'dir' && /^Claude_/.test(e.name)) out.push([local, 'Packages', e.name, 'LocalCache', 'Roaming', 'Claude', SESIONES].join(sep))

  return out
}

// The sessions' files changed since `desde`. The transcript wins; the audit log of a session counts only when it has no transcript.
export async function archivosCowork($: Fs, raices: readonly string[], sep: string, desde: number): Promise<{ path: string; size: number }[]> {
  const out: { path: string; size: number }[] = []
  let vistas = 0
  const entra = async (dir: string, nivel: number): Promise<boolean> => {
    if (nivel > NIVELES || ++vistas > TOPE_CARPETAS) return false
    const dentro = await lista($, dir)
    let hay = false
    for (const e of dentro) if (e.kind === 'dir' && !AJENAS.has(e.name)) hay = (await entra(`${dir}${sep}${e.name}`, nivel + 1)) || hay
    const propios = dentro.filter(e => e.kind === 'file' && e.name.endsWith('.jsonl') && e.name !== 'audit.jsonl')
    const audit = dentro.find(e => e.kind === 'file' && e.name === 'audit.jsonl')
    for (const e of [...propios, ...(propios.length === 0 && !hay && audit !== undefined ? [audit] : [])]) {
      hay = true
      if (e.mtimeMs >= desde) out.push({ path: `${dir}${sep}${e.name}`, size: e.size })
    }

    return hay
  }
  for (const raiz of raices) await entra(raiz, 0)

  return out
}

// One Cowork record in the shape of Claude Code's own. The audit log dates its records apart, and neither says who typed: a user record with
// words, that no tool and no subagent wrote, is the person's.
export const comoCode = (line: string): string | null => {
  if (line.length > 3_000_000 || !(line.includes('"type":"user"') || line.includes('"type":"assistant"') || line.includes('"type": "user"') || line.includes('"type": "assistant"'))) return null
  let entry: Record<string, unknown>
  try {
    const found: unknown = JSON.parse(line)
    if (!objeto(found)) return null
    entry = found
  } catch {
    return null
  }
  if (typeof entry.parent_tool_use_id === 'string') return null
  const timestamp = entry.timestamp ?? entry._audit_timestamp
  const propio = entry.type === 'user' && !objeto(entry.origin) && entry.isSynthetic !== true && entry.isMeta !== true

  return JSON.stringify({ ...entry, timestamp, sessionId: entry.sessionId ?? entry.session_id, ...(propio ? { origin: { kind: 'human' } } : {}) })
}
export const leeCowork = (sweep: Sweep, line: string): void => {
  const code = comoCode(line)
  if (code !== null) scanLine(sweep, code)
}

// ── Chat ─────────────────────────────────────────────────────────────────────────────────────────────
// The export is one JSON list that can weigh hundreds of megabytes: it is read in pieces, and each conversation comes out as soon as it is whole.
export const separador = (): ((trozo: string) => string[]) => {
  let abierto = ''
  let hondo = 0
  let texto = false
  let escape = false

  return trozo => {
    const out: string[] = []
    let desde = hondo > 0 ? 0 : -1
    for (let i = 0; i < trozo.length; i++) {
      const ch = trozo.charCodeAt(i)
      if (texto) {
        if (escape) escape = false
        else if (ch === 92) escape = true
        else if (ch === 34) texto = false
        continue
      }
      if (ch === 34) texto = hondo > 0
      else if (ch === 123) {
        if (hondo === 0) desde = i
        hondo++
      } else if (ch === 125 && hondo > 0) {
        hondo--
        if (hondo === 0) {
          out.push(abierto + trozo.slice(desde, i + 1))
          abierto = ''
          desde = -1
        }
      }
    }
    if (desde >= 0) abierto += trozo.slice(desde)

    return out
  }
}

const textoDe = (m: Record<string, unknown>): string => {
  if (typeof m.text === 'string' && m.text !== '') return m.text

  return (Array.isArray(m.content) ? (m.content as unknown[]) : []).flatMap(b => (objeto(b) && b.type === 'text' && typeof b.text === 'string' ? [b.text] : [])).join('\n')
}
const creaArtefacto = (m: Record<string, unknown>, texto: string): number =>
  (Array.isArray(m.content) ? (m.content as unknown[]) : []).filter(b => objeto(b) && b.type === 'tool_use' && b.name === 'artifacts' && objeto(b.input) && b.input.command === 'create').length + (texto.match(/<antArtifact\b/g) ?? []).length
const hayLista = (v: unknown) => Array.isArray(v) && v.length > 0

// One conversation of the export into the sweep, only if it is the person's own.
export const leeConversacion = (sweep: Sweep, raw: string, now: number, dueno: Dueno | null): 'suya' | 'ajena' | 'rota' => {
  let c: unknown
  try {
    c = JSON.parse(raw)
  } catch {
    return 'rota'
  }
  if (!objeto(c) || typeof c.uuid !== 'string' || !Array.isArray(c.chat_messages)) return 'rota'
  const cuenta = objeto(c.account) && typeof c.account.uuid === 'string' ? c.account.uuid : ''
  if (dueno === null || (cuenta === '' ? !dueno.sola : dueno.id === '' ? !dueno.sola : cuenta !== dueno.id)) return 'ajena'
  for (const m of c.chat_messages as unknown[]) {
    if (!objeto(m)) continue
    const ms = Date.parse(String(m.created_at ?? ''))
    if (!Number.isFinite(ms) || ms < sweep.since || ms > now + 86_400_000) continue
    const key = dayKey(ms)
    const texto = textoDe(m)
    if (m.sender === 'assistant') {
      const day = sweep.usage[key]
      if (day === undefined) continue
      // The export has no token count: four characters are about one token.
      day.tokens += Math.ceil(texto.length / 4)
      const hechos = creaArtefacto(m, texto)
      if (hechos > 0) day.artifacts = (day.artifacts ?? 0) + hechos
      continue
    }
    if (m.sender !== 'human') continue
    const limpio = cleanPromptText(texto)
    const adjunta = hayLista(m.attachments) || hayLista(m.files)
    if (limpio === '' && !adjunta) continue
    const day = (sweep.usage[key] ??= emptyDay(ms))
    day.prompts += 1
    day.tokens += Math.ceil(texto.length / 4)
    ;(sweep.times[key] ??= []).push(ms)
    const sesion = `${key}|${c.uuid}`
    if (!sweep.sessions.has(sesion)) {
      sweep.sessions.add(sesion)
      day.sessions += 1
    }
    if (adjunta || mentionsFile(limpio)) day.files += 1
    if (mentionsPlan(limpio)) day.plans += 1
    const muestra = (sweep.samples[key] ??= [])
    if (limpio !== '' && muestra.length < SAMPLE) muestra.push({ at: ms, text: clipPrompt(limpio) })
  }

  return 'suya'
}

// The accounts of the export. An export of another account never counts; one of a whole organization brings everybody's conversations, and only
// the person's own count: each conversation names its account, and one that does not is left out when there is more than one account.
export type Cuenta = { id: string; correo: string }
export const cuentasDe = (raw: string): Cuenta[] => {
  try {
    const found: unknown = JSON.parse(raw)

    return (Array.isArray(found) ? (found as unknown[]) : [found]).flatMap(u => (objeto(u) && typeof u.email_address === 'string' ? [{ id: typeof u.uuid === 'string' ? u.uuid : '', correo: u.email_address.trim().toLowerCase() }] : []))
  } catch {
    return []
  }
}
export type Dueno = { id: string; sola: boolean }
export const duenoDe = (cuentas: readonly Cuenta[], correo: string): Dueno | null => {
  const mia = correo === '' ? undefined : cuentas.find(cuenta => cuenta.correo === correo)

  return mia === undefined ? null : { id: mia.id, sola: cuentas.every(cuenta => cuenta.correo === correo) }
}

// The newest export of a folder: «data-….zip», split into batches when it is large. At most 30 days old.
export const exportacionDe = (archivos: readonly { name: string; kind: string; mtimeMs: number }[], now: number): string[] => {
  const zips = archivos.filter(e => e.kind === 'file' && /^data-.+\.zip$/i.test(e.name) && e.mtimeMs >= now - 30 * 86_400_000).sort((a, b) => b.mtimeMs - a.mtimeMs)
  const base = (name: string) => name.replace(/-batch-\d+/i, '').replace(/( ?\(\d+\))?\.zip$/i, '')
  const ultimo = zips[0]
  if (ultimo === undefined) return []
  if (!/-batch-\d+/i.test(ultimo.name)) return [ultimo.name]

  return [...new Set(zips.filter(e => base(e.name) === base(ultimo.name) && !/\(\d+\)\.zip$/i.test(e.name)).map(e => e.name))].sort()
}

// ── What the score reads ─────────────────────────────────────────────────────────────────────────────
export const diasDe = (usage: Usage | undefined, now: number): { dias: number; ultimo: string | null } => {
  const desde = dayKey(now - 60 * 86_400_000)
  const con = Object.keys(usage ?? {}).filter(key => key >= desde && (usage?.[key]?.prompts ?? 0) > 0).sort()

  return { dias: con.length, ultimo: con.pop() ?? null }
}
export const listaFuentes = (code: Usage, fuentes: Fuentes, now: number): Fuente[] => [
  { id: 'code', ...diasDe(code, now) },
  ...(['cowork', 'chat'] as const).map((id): Fuente => (fuentes[id] === undefined || (id === 'cowork' && diasDe(fuentes[id]?.usage, now).dias === 0) ? { id, dias: null, ultimo: null } : { id, ...diasDe(fuentes[id]?.usage, now) })),
]
