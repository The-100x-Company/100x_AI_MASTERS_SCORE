// The keys of the AI Score (design: docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, section 2).
// Since 0.7.1 the key is per ORGANIZATION, not per computer: one computer can host accounts of two companies and each one
// must seal with its own company's key. For the active account (its organization is the key's name) they are read in this order:
//   1. The Managed settings of the organization the account is signed into. 0.9.3: from the managed policy as loaded, the
//      file ~/.claude/remote-settings.json, or the process env (`managedDe`), not from the file alone.
//      0.8.1: not used when the server already refused that very key for this organization (`ajenas`): on a computer with two
//      organizations the file can still hold the other one's key, and an account must not stay locked out by it.
//   2. ~/.claude/x100-score-keys.json: the file `/masters-llave` writes, one entry per organization.
//   3. `env` of ~/.claude/settings.json, only as the fallback of the FIRST organization that used it (the mod notes it as
//      `_settings` in the file above); any other organization ignores it. That is the safest rule: a key that was typed once
//      into settings.json is never silently used for a company it was not meant for.
// X100_SCORE_PRIVATE counts only when the registered company of the active account is the internal one (100x). Since 0.8 (S4)
// it is read first from the key file above, then from Managed settings and settings.json; found only in settings.json it is
// copied to the key file (after that it can be removed from `env`).
// The keys are never written to the store, to a log, to a toast or to any package. The only file the mod writes them to is the
// one above: through `/masters-llave`, and the one-time copy of the private key.
import type { EngineInterface } from 'claude-code'
import { deB64u, generaSolo, huellaDe, parseLlave } from './cripto'
import type { Llave } from './cripto'
import { personaOf } from './hash'
import { fmt, t } from './i18n'

// 100x's public key (X25519, base64url): the copy and the contribution envelopes are sealed to it.
export const X100_PUBLIC = 'Ypq-gpdwHmBDFCL6XoJ-7T9fC38xTJPgwx4b8wVzbyw'

export const STORE_FILE = 'x100-score-keys.json'
export type Origen = 'managed' | 'bitwarden' | 'equipo' | 'settings' | 'ninguna'
// 0.11 `maestra`: 100x's own company key, when the «100x» tab is open from an account of another organization (see `llavesMaestras`).
export type Llaves = { maestra?: Llave; actual: Llave | null; anterior: Llave | null; privada100x: Uint8Array | null; origen: Origen; org: string; reclama?: string; copiaPrivada?: string }
export type Cuenta = { org: string; email: string }
// 0.8 (S4): `X100_SCORE_PRIVATE` (100x's private key) lives here too, next to the keys of 100x's own organization, so it
// does not depend on `env` (which any process of the session can read). Never the store, a log or the portal.
// 0.8.1 `ajenas`: fingerprints (huellaDe, never a key) of keys the server refused for this organization, with the time of the
// refusal. Such a key from Managed settings or settings.json is skipped for AJENA_DIAS days, then tried again.
// 0.10 (D3-D6) `enlace`: the personal link key of the account link («e1.» + 43 characters; `enlace.ts`), here and nowhere else;
// `enlaceOculto`: this account's organization does not see the combined score. Both go away together (`conEnlace`).
type Entrada = { X100_SCORE_KEY?: string; X100_SCORE_KEY_PREV?: string; X100_SCORE_PRIVATE?: string; ajenas?: Record<string, number>; enlace?: string; enlaceOculto?: boolean }
const ENLACE_FORMA = /^e1\.[A-Za-z0-9_-]{43}$/
// 0.9.2 (CR3): once a day (was 3): a verifier loaded late or a rotation ahead of the server must not leave a company without its
// ranking for days. A key the server takes again is forgotten at once (`sinAjena`).
export const AJENA_DIAS = 1
// 0.9.0 `_solo`: the personal key of a person with no company key (made on this computer by `llaveSolo`).
// 0.11 `_maestra`: this computer proved to hold 100x's private key (the server took it): from then on Bitwarden may be asked for the
// keys whatever account is active. Never set on a client's computer.
export type Almacen = { _settings?: string; _solo?: string; _maestra?: true } & Record<string, Entrada | string | true | undefined>

// Home folder, taken from where the mod is installed (under <home>/.claude/ when it comes from a marketplace or from claude.ai).
// 0.10.1: a plugin installed from a local folder (a downloaded zip, no git) is read in place, e.g. from Downloads, and that path has
// no `.claude`: then the home is the one the session's env gives (`fijaHome`, set at session start), else the root as before.
let homeEnv: string | undefined
export const fijaHome = (value: string | undefined) => {
  homeEnv = typeof value === 'string' && value.trim() !== '' ? value.trim().replace(/[\\/]+$/, '') : undefined
}
export const homeOf = (root: string) => {
  const parts = root.split(/[\\/]\.claude[\\/]/)

  return parts.length > 1 ? (parts[0] ?? root) : (homeEnv ?? root)
}
export const separatorOf = (home: string) => (/^[A-Za-z]:/.test(home) ? '\\' : '/')

const asObject = (raw: unknown): Record<string, unknown> => {
  try {
    const parsed = (typeof raw === 'string' ? (raw.trim() === '' ? null : JSON.parse(raw)) : raw) as unknown
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

const envOf = (raw: unknown): Record<string, unknown> => {
  const env = asObject(raw).env
  return typeof env === 'object' && env !== null && !Array.isArray(env) ? (env as Record<string, unknown>) : {}
}

const text = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() !== '' ? value : undefined)

// 0.9.3: the organization's Managed settings, wherever they reach this session. The Desktop app does not always write `env` to
// ~/.claude/remote-settings.json, so that file alone left whole teams without their key. Per variable, in this order:
//   1. `env` of the managed policy as the engine loaded it (`$.settings.read({ source: 'policy' })`);
//   2. `env` of ~/.claude/remote-settings.json;
//   3. the session's process env, only when ~/.claude/settings.json does not hold that very value (that one keeps its own,
//      stricter rule in `llavesDe`).
// Pure: answers an object shaped like a settings file, `{ env }`.
const MANAGED_VARS = ['X100_SCORE_KEY', 'X100_SCORE_KEY_PREV', 'X100_SCORE_PRIVATE'] as const
export const managedDe = (policy: unknown, file: unknown, proceso: Record<string, string | undefined>, local: unknown): { env: Record<string, string> } => {
  const fromPolicy = envOf(policy)
  const fromFile = envOf(file)
  const fromLocal = envOf(local)
  const env: Record<string, string> = {}
  for (const name of MANAGED_VARS) {
    const value = text(fromPolicy[name]) ?? text(fromFile[name]) ?? (text(proceso[name]) !== undefined && text(proceso[name]) !== text(fromLocal[name]) ? text(proceso[name]) : undefined)
    if (value !== undefined) env[name] = value
  }

  return { env }
}

// The file `/masters-llave` keeps: only well-formed entries survive the read.
export const almacenDe = (raw: unknown): Almacen => {
  const out: Almacen = {}
  for (const [name, value] of Object.entries(asObject(raw))) {
    if (name === '_settings') {
      if (typeof value === 'string' && value !== '') out._settings = value
    } else if (name === '_maestra') {
      if (value === true) out._maestra = true
    } else if (name === '_solo') {
      if (typeof value === 'string' && parseLlave(value) !== null) out._solo = value
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const entry = value as Record<string, unknown>
      const actual = text(entry.X100_SCORE_KEY)
      const privada = text(entry.X100_SCORE_PRIVATE)
      const ajenas = ajenasDe(entry.ajenas)
      const enlace = typeof entry.enlace === 'string' && ENLACE_FORMA.test(entry.enlace) ? entry.enlace : undefined
      if (actual === undefined && privada === undefined && ajenas === undefined && enlace === undefined) continue
      out[name] = {
        ...(enlace === undefined ? {} : { enlace }),
        ...(enlace === undefined || entry.enlaceOculto !== true ? {} : { enlaceOculto: true }),
        ...(actual === undefined ? {} : { X100_SCORE_KEY: actual }),
        ...(actual === undefined || text(entry.X100_SCORE_KEY_PREV) === undefined ? {} : { X100_SCORE_KEY_PREV: text(entry.X100_SCORE_KEY_PREV) }),
        ...(privada === undefined ? {} : { X100_SCORE_PRIVATE: privada }),
        ...(ajenas === undefined ? {} : { ajenas }),
      }
    }
  }

  return out
}

// Only well-formed fingerprints (32 hex) with a time survive the read; nothing left means no field.
const ajenasDe = (raw: unknown): Record<string, number> | undefined => {
  const found = Object.entries(asObject(raw)).filter((pair): pair is [string, number] => /^[0-9a-f]{32}$/.test(pair[0]) && typeof pair[1] === 'number' && Number.isFinite(pair[1]))

  return found.length === 0 ? undefined : Object.fromEntries(found)
}

const esAjena = (entry: Entrada | undefined, llave: Llave | null, ahora: number): boolean => {
  const at = llave === null ? undefined : entry?.ajenas?.[huellaDe(llave)]

  return at !== undefined && ahora - at < AJENA_DIAS * 86_400_000
}

// Pure: the server refused `llave` for the organization. Only its fingerprint is kept; refusals older than the window go away.
export const conAjena = (almacen: Almacen, org: string, llave: Llave, ahora: number): { almacen: Almacen } => {
  const before = almacen[org]
  const entry: Entrada = typeof before === 'object' ? { ...before } : {}
  const kept = Object.entries(entry.ajenas ?? {}).filter(([, at]) => ahora - at < AJENA_DIAS * 86_400_000)

  return { almacen: { ...almacen, [org]: { ...entry, ajenas: { ...Object.fromEntries(kept), [huellaDe(llave)]: ahora } } } }
}

// Pure: the server took `llave` for the organization, so its refusal is forgotten. Null when there was nothing to forget (nothing
// to write). An entry that held only refusals goes away; one with a key keeps it and loses the `ajenas` field when it empties.
export const sinAjena = (almacen: Almacen, org: string, llave: Llave): Almacen | null => {
  const before = almacen[org]
  const huella = huellaDe(llave)
  if (typeof before !== 'object' || before.ajenas?.[huella] === undefined) return null
  const { [huella]: _out, ...rest } = before.ajenas
  const { ajenas: _ajenas, ...entry } = before
  const next: Entrada = Object.keys(rest).length === 0 ? entry : { ...entry, ajenas: rest }
  const { [org]: _old, ...others } = almacen
  if (Object.keys(next).length === 0) return others

  return { ...others, [org]: next }
}

// Pure: what a new key does to the file. The key that was there under another id moves to PREV; the same id only rewrites.
export const conLlave = (almacen: Almacen, org: string, llave: string): { almacen: Almacen; rotada: boolean } => {
  const before = almacen[org]
  const old = typeof before === 'object' ? text(before.X100_SCORE_KEY) : undefined
  const oldId = old === undefined ? undefined : parseLlave(old)?.id
  const nextId = parseLlave(llave)?.id
  const rotada = old !== undefined && oldId !== nextId
  const entry: Entrada = { X100_SCORE_KEY: llave }
  const prev = rotada ? old : typeof before === 'object' ? text(before.X100_SCORE_KEY_PREV) : undefined
  if (prev !== undefined) entry.X100_SCORE_KEY_PREV = prev
  const privada = typeof before === 'object' ? text(before.X100_SCORE_PRIVATE) : undefined
  if (privada !== undefined) entry.X100_SCORE_PRIVATE = privada
  const ajenas = typeof before === 'object' ? before.ajenas : undefined
  if (ajenas !== undefined) entry.ajenas = ajenas
  // 0.10: the link key and its flag survive a new company key.
  if (typeof before === 'object' && before.enlace !== undefined) entry.enlace = before.enlace
  if (typeof before === 'object' && before.enlaceOculto === true) entry.enlaceOculto = true

  return { almacen: { ...almacen, [org]: entry }, rotada }
}

// 0.10 (D3-D6): the link key of an organization's entry. `oculto` defaults to false (visible).
export const enlaceDe = (almacen: Almacen, org: string): { codigo: string | null; oculto: boolean } => {
  const entry = org === '' ? undefined : almacen[org]

  return typeof entry === 'object' && entry.enlace !== undefined ? { codigo: entry.enlace, oculto: entry.enlaceOculto === true } : { codigo: null, oculto: false }
}

// Pure: sets (a code) or forgets (null) the link key of an organization. Forgetting takes the hidden flag with it; a new code keeps it.
// An entry left with nothing goes away.
export const conEnlace = (almacen: Almacen, org: string, codigo: string | null): Almacen => {
  const before = almacen[org]
  const { enlace: _enlace, ...keep } = typeof before === 'object' ? before : ({} as Entrada)
  const { enlaceOculto: _oculto, ...rest } = keep
  const { [org]: _old, ...others } = almacen
  const next: Entrada = codigo === null ? rest : { ...keep, enlace: codigo }

  return Object.keys(next).length === 0 ? others : { ...others, [org]: next }
}

// Pure: the hidden flag of an account that has a link key (null: there is none, nothing to change).
export const conOculto = (almacen: Almacen, org: string, oculto: boolean): Almacen | null => {
  const before = almacen[org]
  if (typeof before !== 'object' || before.enlace === undefined) return null
  const { enlaceOculto: _oculto, ...rest } = before

  return { ...almacen, [org]: oculto ? { ...rest, enlaceOculto: true } : rest }
}

// Pure. The keys of the active account out of the three files. `cuenta.interna`: the registered company is 100x's.
export const llavesDe = (remote: unknown, local: unknown, almacen: Almacen | string | undefined, cuenta: { org: string; interna: boolean }, ahora = Date.now()): Llaves => {
  const managed = envOf(remote)
  const settings = envOf(local)
  const file = typeof almacen === 'string' || almacen === undefined ? almacenDe(almacen) : almacen
  const entry = cuenta.org === '' ? undefined : file[cuenta.org]
  let origen: Origen = 'ninguna'
  let actual: Llave | null = null
  let anterior: Llave | null = null
  let reclama: string | undefined

  const refused = typeof entry === 'object' ? entry : undefined
  const managedKey = parseLlave(text(managed.X100_SCORE_KEY))
  const settingsKey = parseLlave(text(settings.X100_SCORE_KEY))
  // 0.8.1: a key the server refused for this organization is not one of its keys: the next source gets its turn.
  const fromManaged = esAjena(refused, managedKey, ahora) ? null : managedKey
  const fromFile = typeof entry === 'object' && entry.X100_SCORE_KEY !== undefined ? parseLlave(entry.X100_SCORE_KEY) : null
  const fromSettings = esAjena(refused, settingsKey, ahora) ? null : settingsKey
  if (fromManaged !== null) {
    origen = 'managed'
    actual = fromManaged
    anterior = parseLlave(text(managed.X100_SCORE_KEY_PREV))
  } else if (fromFile !== null && typeof entry === 'object') {
    origen = 'equipo'
    actual = fromFile
    anterior = parseLlave(entry.X100_SCORE_KEY_PREV)
  } else if (fromSettings !== null && cuenta.org !== '' && (file._settings === undefined || file._settings === cuenta.org)) {
    origen = 'settings'
    actual = fromSettings
    anterior = parseLlave(text(settings.X100_SCORE_KEY_PREV))
    if (file._settings === undefined) reclama = cuenta.org
  }

  // 0.8 (S4): 100x's private key, first from this computer's key file (entry of the active organization), then from `env`.
  // Found only in `env` of settings.json, it is handed back as `copiaPrivada` so the caller copies it to the file; after that
  // it can be removed from `env`.
  let privada100x: Uint8Array | null = null
  let copiaPrivada: string | undefined
  if (cuenta.interna) {
    const fromFile = typeof entry === 'object' ? text(entry.X100_SCORE_PRIVATE) : undefined
    const fromSettings = text(settings.X100_SCORE_PRIVATE)
    const found = fromFile ?? text(managed.X100_SCORE_PRIVATE) ?? fromSettings
    try {
      const bytes = deB64u((found ?? '').trim())
      if (bytes.length === 32) {
        privada100x = bytes
        if (fromFile === undefined && found === fromSettings && cuenta.org !== '') copiaPrivada = (found ?? '').trim()
      }
    } catch {
      // Not a key: this computer is not 100x's.
    }
  }

  return { actual, anterior, privada100x, origen, org: cuenta.org, ...(reclama === undefined ? {} : { reclama }), ...(copiaPrivada === undefined ? {} : { copiaPrivada }) }
}

type Reach = Pick<EngineInterface, 'fs' | 'plugin' | 'store' | 'session' | 'settings' | 'env' | 'process'>

// 0.10.2: 100x's own computers read both keys from Bitwarden, by id (a rename does not break it). Memory only: never a file, the
// store nor a log. No `bws`, no token or no network: an empty answer, and the older sources get their turn. Tried again after 10 min.
const BW_DOMINIO = '@the100xco.com'
const BW_IDS = { X100_SCORE_KEY: '95c67091-dd78-4219-bf84-b51200481c8e', X100_SCORE_PRIVATE: '273b9844-bebd-4f05-9447-b51200481ce2' } as const
const BW_REINTENTO = 600_000
let bitwarden: { at: number; completo: boolean; env: Promise<Record<string, string>> } | null = null
export const olvidaBitwarden = () => { bitwarden = null }
// Function declarations on purpose: the engine follows `$` into an imported function only if it is one.
async function leeBitwarden($: Pick<EngineInterface, 'process'>): Promise<Record<string, string>> {
  const env: Record<string, string> = {}
  for (const [name, id] of Object.entries(BW_IDS)) {
    const run = await $.process.run(['bws', 'secret', 'get', id, '--output', 'json'], { timeoutMs: 8_000 }).catch(() => null)
    const value = run !== null && run.exitCode === 0 ? text(asObject(run.stdout).value) : undefined
    if (value !== undefined) env[name] = value
  }

  return env
}
async function deBitwarden($: Pick<EngineInterface, 'process'>): Promise<Record<string, string>> {
  if (bitwarden !== null && (bitwarden.completo || Date.now() - bitwarden.at < BW_REINTENTO)) return bitwarden.env
  const mine = { at: Date.now(), completo: false, env: leeBitwarden($) }
  bitwarden = mine
  mine.completo = Object.keys(await mine.env).length === Object.keys(BW_IDS).length

  return mine.env
}
// Where the keys came from, in the store (never a value nor an id): a check from outside needs no command typed.
type Marca = { origen: Origen; empresa: boolean; privada: boolean; at: number }
async function anotaOrigen($: Pick<EngineInterface, 'store'>, origen: Origen, bw: Record<string, string>): Promise<void> {
  const next = { origen, empresa: bw.X100_SCORE_KEY !== undefined, privada: bw.X100_SCORE_PRIVATE !== undefined }
  const last = (await $.store.get('llaveOrigen').catch(() => undefined)) as Marca | undefined
  if (last?.origen === next.origen && last.empresa === next.empresa && last.privada === next.privada && Date.now() - last.at < 3_600_000) return
  await $.store.set('llaveOrigen', { ...next, at: Date.now() }).catch(() => undefined)
}

// The active account: the organization names the key. The session's identity first, then ~/.claude.json (oauthAccount),
// because on Team the organization's guard denies the first. With no organization the email's domain stands in.
// 0.8: the Pane reads the account on every render; with `reciente` ~/.claude.json is read at most every 30 s per module.
// Every other read goes to the file (and refreshes the copy). Its text stays in memory only.
let claudeJson: { at: number; path: string; raw: string } | null = null
export async function leeClaudeJson($: Pick<EngineInterface, 'fs' | 'plugin'>, reciente = false): Promise<string> {
  const home = homeOf($.plugin.root)
  const path = `${home}${separatorOf(home)}.claude.json`
  if (reciente && claudeJson !== null && claudeJson.path === path && Date.now() - claudeJson.at < 30_000) return claudeJson.raw
  const read = await $.fs.read(path).catch(() => '')
  const raw = typeof read === 'string' ? read : ''
  claudeJson = { at: Date.now(), path, raw }
  return raw
}
// 0.11: the account of THIS session. ~/.claude.json is written by the login of the terminal: a computer that only has the desktop app may
// not have it, or it may hold another account. The app hands its account over in the environment; when they differ, the session's wins and
// what only the file knows (role, name, seat) is unknown.
export const cuentaDeSesion = (raw: unknown, correo: string | undefined, organizacion: string | undefined): Record<string, unknown> => {
  const account = asObject(asObject(raw).oauthAccount)
  const email = (correo ?? '').trim().toLowerCase()
  const org = (organizacion ?? '').trim()
  if (email === '') return account
  const mismo = String(account.emailAddress ?? '').trim().toLowerCase() === email && (org === '' || account.organizationUuid === org)

  return mismo ? account : { emailAddress: email, ...(org === '' ? {} : { organizationUuid: org }) }
}
export async function leeCuenta($: Pick<EngineInterface, 'fs' | 'plugin' | 'env'>, reciente = false): Promise<Record<string, unknown>> {
  const raw = await leeClaudeJson($, reciente)

  return cuentaDeSesion(raw, await $.env.get('CLAUDE_CODE_USER_EMAIL').catch(() => undefined), await $.env.get('CLAUDE_CODE_ORGANIZATION_UUID').catch(() => undefined))
}
export async function cuentaActiva($: Reach, reciente = false): Promise<Cuenta> {
  const who = await $.session.identity().catch(() => undefined)
  let email = who?.email ?? ''
  let org = who?.organizationId ?? ''
  const account = await leeCuenta($, reciente)
  email ||= typeof account.emailAddress === 'string' ? account.emailAddress : ''
  org ||= typeof account.organizationUuid === 'string' ? account.organizationUuid : ''
  email = email.trim().toLowerCase()
  if (org === '') org = email.split('@')[1] ?? ''

  return { org, email }
}

// 0.10 (D1): the name a new organization gets at 100x: `organizationName` of ~/.claude.json (oauthAccount) when it has one, else the
// email's domain without its TLD («acme.com» → «Acme»). 2 to 60 characters, no control characters nor angle brackets.
export const nombreOrg = (claudeJson: unknown, dominio: string): string => {
  const account = asObject(asObject(claudeJson).oauthAccount)
  const limpia = (value: string) => value.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 60)
  const given = typeof account.organizationName === 'string' ? limpia(account.organizationName) : ''
  // A personal account's organization is named after the person's email: that never travels as a company name.
  if (given.length >= 2 && !given.includes('@')) return given
  const label = limpia(dominio.split('.')[0] ?? '')
  const name = label === '' ? '' : `${label.charAt(0).toUpperCase()}${label.slice(1)}`

  return name.length >= 2 ? name : limpia(dominio)
}

export const almacenPath =(root: string) => {
  const home = homeOf(root)
  const sep = separatorOf(home)

  return `${home}${sep}.claude${sep}${STORE_FILE}`
}

export async function leeAlmacen($: Pick<EngineInterface, 'fs' | 'plugin'>): Promise<Almacen> {
  // 0.10: a BOM (PowerShell 5.1 `-Encoding utf8`) is not damage here either, as in `leeAlmacenSeguro`.
  const raw = await $.fs.read(almacenPath($.plugin.root)).catch(() => '')

  return almacenDe(typeof raw === 'string' ? raw.replace(/^﻿/, '') : raw)
}

export async function escribeAlmacen($: Pick<EngineInterface, 'fs' | 'plugin'>, almacen: Almacen): Promise<void> {
  await $.fs.write(almacenPath($.plugin.root), `${JSON.stringify(almacen, null, 2)}\n`)
}

// 0.9.2 (CR4): the file as it is, and whether it may be rewritten. `fs.read` rejects both for a file that is not there and for one
// that cannot be read, so `fs.exists` tells them apart: a missing file is empty and may be created; a file that exists but cannot
// be read, or whose text is not a JSON object (half written by another session), is NOT empty and is never rewritten: that would
// drop the company key and, in 100x, the private one.
export async function leeAlmacenSeguro($: Pick<EngineInterface, 'fs' | 'plugin'>): Promise<{ almacen: Almacen; legible: boolean }> {
  const path = almacenPath($.plugin.root)
  let raw: unknown = ''
  let failed = false
  try {
    raw = await $.fs.read(path)
  } catch {
    failed = true
  }
  if (failed) return { almacen: {}, legible: !(await $.fs.exists(path).catch(() => false)) }
  // A BOM (PowerShell 5.1 `-Encoding utf8`) is not damage.
  const text = typeof raw === 'string' ? raw.replace(/^﻿/, '') : ''
  if (text.trim() === '') return { almacen: {}, legible: true }
  try {
    const parsed = JSON.parse(text) as unknown
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) return { almacen: almacenDe(parsed), legible: true }
  } catch {
    // Not JSON: unreadable.
  }

  return { almacen: {}, legible: false }
}

// 0.9.2: the way out of a damaged key file. Only when it was read and its text is not a JSON object (never on a read that failed,
// which may be passing): the text is copied to `<file>.corrupto` and the file starts empty. true: it was set aside.
export async function apartaCorrupto($: Pick<EngineInterface, 'fs' | 'plugin'>): Promise<boolean> {
  const path = almacenPath($.plugin.root)
  const raw = await $.fs.read(path).catch(() => null)
  if (typeof raw !== 'string') return false
  const text = raw.replace(/^﻿/, '')
  if (text.trim() === '') return false
  try {
    const parsed = JSON.parse(text) as unknown
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) return false
  } catch {
    // Damaged: set aside below.
  }
  // 0.10: an earlier `.corrupto` is never overwritten: the next free name is `.corrupto2`, `.corrupto3`...
  let aparte = `${path}.corrupto`
  for (let n = 2; n <= 50 && (await $.fs.exists(aparte).catch(() => false)); n++) aparte = `${path}.corrupto${n}`
  try {
    await $.fs.write(aparte, raw)
    await escribeAlmacen($, {})
  } catch {
    return false
  }

  return true
}

// The only way the mod writes the key file: it reads it again just before, and does nothing when it is unreadable. `cambia`
// gets the current content and answers the new one, or null for «nothing to write». false: it could not be written.
export async function cambiaAlmacen($: Pick<EngineInterface, 'fs' | 'plugin'>, cambia: (almacen: Almacen) => Almacen | null): Promise<boolean> {
  const { almacen, legible } = await leeAlmacenSeguro($)
  if (!legible) return false
  const next = cambia(almacen)
  if (next === null) return true
  try {
    await escribeAlmacen($, next)
  } catch {
    return false
  }

  return true
}

// Reads the files for the active account. A missing or unreadable file is just empty. A function declaration on purpose: the
// engine follows `$` into an imported function only if it is one.
export async function llaves($: Reach, reciente = false): Promise<Llaves> {
  const home = homeOf($.plugin.root)
  const sep = separatorOf(home)
  const file = await $.fs.read(`${home}${sep}.claude${sep}remote-settings.json`).catch(() => '')
  const local = await $.fs.read(`${home}${sep}.claude${sep}settings.json`).catch(() => '')
  // 0.9.3: the managed policy as loaded, and the process env, besides the file (see `managedDe`).
  const policy = await $.settings.read({ source: 'policy' }).catch(() => ({}))
  const proceso = {
    X100_SCORE_KEY: await $.env.get('X100_SCORE_KEY').catch(() => undefined),
    X100_SCORE_KEY_PREV: await $.env.get('X100_SCORE_KEY_PREV').catch(() => undefined),
    X100_SCORE_PRIVATE: await $.env.get('X100_SCORE_PRIVATE').catch(() => undefined),
  }
  const remote = managedDe(policy, file, proceso, local)
  const almacen = await leeAlmacen($)
  const cuenta = await cuentaActiva($, reciente)
  // 100x's private key counts only for a registered 100x account: the alta says so, and only for this person.
  const alta = (await $.store.get('alta').catch(() => undefined)) as { interna?: boolean; persona?: string } | undefined
  const interna = alta?.interna === true && cuenta.email !== '' && alta.persona === personaOf(cuenta.email)
  const bw = cuenta.email.endsWith(BW_DOMINIO) ? await deBitwarden($) : {}
  const result = llavesDe({ env: { ...bw, ...remote.env } }, local, almacen, { org: cuenta.org, interna })
  if (result.origen === 'managed' && remote.env.X100_SCORE_KEY === undefined) result.origen = 'bitwarden'
  if (cuenta.email.endsWith(BW_DOMINIO)) await anotaOrigen($, result.origen, bw)
  const claim = result.reclama
  // 0.10.2: never for 100x's own accounts: Bitwarden holds the key, and a copy on disk is what this version takes away.
  const copy = cuenta.email.endsWith(BW_DOMINIO) ? undefined : result.copiaPrivada
  // 0.8 (S4): 100x's private key found only in settings.json is copied to the key file, under 100x's organization.
  // 0.9.2 (CR4): through `cambiaAlmacen`: an unreadable file is left alone.
  if (claim !== undefined || copy !== undefined)
    await cambiaAlmacen($, base => {
      let next: Almacen = claim === undefined ? base : { ...base, _settings: claim }
      if (copy !== undefined) {
        const before = next[cuenta.org]
        next = { ...next, [cuenta.org]: { ...(typeof before === 'object' ? before : {}), X100_SCORE_PRIVATE: copy } }
      }

      return next
    })
  const { reclama: _reclama, copiaPrivada: _copia, ...rest } = result

  return rest
}

// 0.9.0: the personal key of a person with no company. Made once and kept in the key file. The engine has no secure random
// source, so every source it has goes in: the install id Claude Code keeps in ~/.claude.json, 48 draws of Math.random, the clock
// and the home folder. It protects only a pseudonym (see cripto.ts `generaSolo`). A function declaration on purpose.
let soloEnMemoria: { home: string; llave: Llave } | null = null
export async function llaveSolo($: Reach): Promise<Llave | null> {
  const { almacen: current, legible } = await leeAlmacenSeguro($)
  const kept = parseLlave(current._solo)
  if (kept !== null) return kept
  // The file may refuse the write: what was made stays in memory so every send of this session uses the same key.
  if (soloEnMemoria !== null && soloEnMemoria.home === homeOf($.plugin.root)) return soloEnMemoria.llave
  // 0.9.2 (CR4): a file that exists and cannot be read may hold a personal key already: no new one (a second pseudonym would count
  // the person twice in the community). The next send tries again.
  if (!legible) return null
  const account = asObject(await leeClaudeJson($))
  const parts: string[] = [homeOf($.plugin.root), String(Date.now())]
  for (const field of ['userID', 'anonymousId', 'installId']) if (typeof account[field] === 'string') parts.push(account[field] as string)
  for (let i = 0; i < 48; i++) parts.push(String(Math.random()))
  const made = generaSolo(parts)
  // Another session may have written its own since the read: then nothing is written and theirs stays.
  await cambiaAlmacen($, base => (parseLlave(base._solo) !== null ? null : { ...base, _solo: made }))
  // Two sessions that start together each make one: the one that stayed in the file is the key.
  const llave = parseLlave((await leeAlmacen($))._solo) ?? parseLlave(made)
  soloEnMemoria = llave === null ? null : { home: homeOf($.plugin.root), llave }

  return llave
}

// 0.11: 100x's pair of keys (the company key and the private one) on a computer of 100x, whatever account is active: the owner works from a
// client's account too and must see every company there. Only a computer that already holds the private key has them: `env` of
// ~/.claude/settings.json, an entry of the key file, or Bitwarden once the computer was proved (`_maestra`). A client's computer has none
// of the three, and `bws` is never run there. Holding them proves nothing by itself: the server decides (registro3 says `interna`).
export type Maestras = { llave: Llave; privada: Uint8Array }
const privadaDe = (value: unknown): Uint8Array | null => {
  try {
    const bytes = deB64u((text(value) ?? '').trim())

    return bytes.length === 32 ? bytes : null
  } catch {
    return null
  }
}
export async function llavesMaestras($: Reach): Promise<Maestras | null> {
  const home = homeOf($.plugin.root)
  const sep = separatorOf(home)
  const almacen = await leeAlmacen($)
  const local = envOf(await $.fs.read(`${home}${sep}.claude${sep}settings.json`).catch(() => ''))
  const pares: Record<string, unknown>[] = [local, ...Object.values(almacen).filter((entry): entry is Entrada => typeof entry === 'object')]
  if (almacen._maestra === true) pares.unshift(await deBitwarden($))
  for (const par of pares) {
    const llave = parseLlave(text(par.X100_SCORE_KEY))
    const privada = privadaDe(par.X100_SCORE_PRIVATE)
    if (llave !== null && privada !== null) return { llave, privada }
  }

  return null
}

// What a person is told about where the key comes from (never its value).
export const origenTexto = (llaves: Llaves): string => {
  const id = llaves.actual?.id
  switch (llaves.origen) {
    case 'bitwarden':
      return fmt(t().panel.llave.origenBitwarden, { id: id ?? '' })
    case 'managed':
      return fmt(t().panel.llave.origenManaged, { id: id ?? '' })
    case 'equipo':
      return fmt(t().panel.llave.origenEquipo, { id: id ?? '' })
    case 'settings':
      return fmt(t().panel.llave.origenSettings, { id: id ?? '' })
    default:
      return t().panel.llave.origenNinguna
  }
}
