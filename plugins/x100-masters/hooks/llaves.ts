// The keys of the AI Score (design: docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, section 2).
// They live in the `env` of ~/.claude/remote-settings.json (managed) or, when a variable is missing there, in the `env`
// of ~/.claude/settings.json (a personal account that was handed the key). Read-only: the keys are never written to the
// store, to a log, to a toast or to any package. Whoever calls `llaves` holds them only for the length of the call.
import type { EngineInterface } from 'claude-code'
import { deB64u, parseLlave } from './cripto'
import type { Llave } from './cripto'

// 100x's public key (X25519, base64url): the copy and the contribution envelopes are sealed to it.
export const X100_PUBLIC = 'Ypq-gpdwHmBDFCL6XoJ-7T9fC38xTJPgwx4b8wVzbyw'

export type Llaves = { actual: Llave | null; anterior: Llave | null; privada100x: Uint8Array | null }

// Home folder, taken from where the mod is installed (always under <home>/.claude/).
export const homeOf = (root: string) => root.split(/[\\/]\.claude[\\/]/)[0] ?? root
export const separatorOf = (home: string) => (/^[A-Za-z]:/.test(home) ? '\\' : '/')

const envOf = (raw: unknown): Record<string, unknown> => {
  try {
    const parsed = (typeof raw === 'string' ? JSON.parse(raw) : raw) as { env?: unknown } | null
    const env = parsed?.env
    return typeof env === 'object' && env !== null && !Array.isArray(env) ? (env as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

// Pure: the three variables out of the two settings files (the remote one wins, per variable).
export const llavesDe = (remote: unknown, local: unknown): Llaves => {
  const first = envOf(remote)
  const second = envOf(local)
  const pick = (name: string): string | undefined => {
    const value = first[name] ?? second[name]
    return typeof value === 'string' && value.trim() !== '' ? value : undefined
  }
  let privada100x: Uint8Array | null = null
  try {
    const bytes = deB64u((pick('X100_SCORE_PRIVATE') ?? '').trim())
    if (bytes.length === 32) privada100x = bytes
  } catch {
    // Not a key: this computer is not 100x's.
  }

  return { actual: parseLlave(pick('X100_SCORE_KEY')), anterior: parseLlave(pick('X100_SCORE_KEY_PREV')), privada100x }
}

// Reads the two settings files the way `identity()` reads ~/.claude.json. A missing or unreadable file is just empty.
// A function declaration on purpose: the engine follows `$` into an imported function only if it is one.
export async function llaves($: Pick<EngineInterface, 'fs' | 'plugin'>): Promise<Llaves> {
  const home = homeOf($.plugin.root)
  const sep = separatorOf(home)
  const remote = await $.fs.read(`${home}${sep}.claude${sep}remote-settings.json`).catch(() => '')
  const local = await $.fs.read(`${home}${sep}.claude${sep}settings.json`).catch(() => '')

  return llavesDe(remote, local)
}
