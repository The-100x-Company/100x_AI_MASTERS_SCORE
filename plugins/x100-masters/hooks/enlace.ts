// The account link (design: docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, section 11, D3-D6). A person with two accounts (two
// organizations, or one organization and the community) joins them with a personal link key `P` (32 bytes) that only the
// person's accounts hold. Each account seals a summary of its own usage with `P`; every account opens the others' summaries and
// computes the same combined profile (the rule of section 6: usage added per day, the best text level per metric, the same
// `buildProfile`). Nobody else can open a summary: not the server, not the organizations, not 100x.
// Pure: no `$`, no clock (the caller passes the instant and the entropy), no Math.random.
import { abre, b64u, deB64u, derive, hexDe, sella, utf8 } from './cripto'
import type { Llave } from './cripto'
import { combina } from './combinado'
import type { Calculado } from './combinado'
import type { DayText, TextLevel, Usage } from './score'
import { sha256 } from './vendor/hashes/sha2.ts'

// What an account uploads: the usage of the last 45 days, the text levels and the per-day text readings. No email hash, no name.
export const DIAS_RESUMEN = 45
export type Resumen = { uso: Usage; texto: Record<string, TextLevel>; dayText: DayText }

// What the caller gathers for a new `P`. The engine has no secure random source, so every source it does have goes in: the account's
// key bytes (the organization key or the personal one), persona_k, the install id Claude Code keeps, 48 draws of Math.random and the clock.
export type SemillaEnlace = { k: Uint8Array | null; persona: string; instalacion: string; azar: readonly (number | string)[]; hora: number }

// P = HKDF(sha256(K bytes || persona_k || install id || draws || time), "x100-score/enlace").
export const generaEnlace = (semilla: SemillaEnlace): Uint8Array => {
  const head = semilla.k ?? new Uint8Array(0)
  const tail = utf8([semilla.persona, semilla.instalacion, ...semilla.azar.map(String), String(semilla.hora)].join('\u0000'))
  const all = new Uint8Array(head.length + tail.length)
  all.set(head, 0)
  all.set(tail, head.length)

  return derive(sha256(all), 'x100-score/enlace')
}

export const codigoDe = (p: Uint8Array): string => `e1.${b64u(p)}`

// The code a person pastes: `e1.` and 43 base64url characters. Quotes around it (a paste from chat) are not part of it. Null when it is not one.
export const parseCodigo = (texto: string | undefined): Uint8Array | null => {
  const text = (texto ?? '').trim().replace(/^[`'"“”‘’]+|[`'"“”‘’]+$/g, '')
  if (!/^e1\.[A-Za-z0-9_-]{43}$/.test(text)) return null
  try {
    const bytes = deB64u(text.slice(3))

    return bytes.length === 32 ? bytes : null
  } catch {
    return null
  }
}

// The group id the server sees: hex(HKDF(P, "x100-score/grupo"))[0..32]. It says nothing about P.
export const grupoDe = (p: Uint8Array): string => hexDe(derive(p, 'x100-score/grupo')).slice(0, 32)

// P as a symmetric key of the common envelope format (`s1.e1.<nonce>.<ct>`).
const llaveDe = (p: Uint8Array): Llave => ({ id: 'e1', bytes: p })

// The summary is bound to its row: the group, the organization and the person (persona_k) that uploads it.
export const aadResumen = (grupo: string, empresa: string, persona: string) => `${grupo}|${empresa}|${persona}|resumen`

export const sellaResumen = (p: Uint8Array, grupo: string, empresa: string, persona: string, aporte: Resumen): string => sella(llaveDe(p), aadResumen(grupo, empresa, persona), JSON.stringify(aporte))

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

// Null when the envelope does not open under P and this row, or does not hold a summary.
export const abreResumen = (p: Uint8Array, grupo: string, empresa: string, persona: string, sobre: unknown): Resumen | null => {
  if (typeof sobre !== 'string') return null
  const text = abre([llaveDe(p)], aadResumen(grupo, empresa, persona), sobre)
  if (text === null) return null
  try {
    const found: unknown = JSON.parse(text)
    if (!isObject(found) || !isObject(found.uso)) return null

    return { uso: found.uso as Usage, texto: (isObject(found.texto) ? found.texto : {}) as Record<string, TextLevel>, dayText: (isObject(found.dayText) ? found.dayText : {}) as DayText }
  } catch {
    return null
  }
}

// `x100_masters_grupo`: the accounts of the group with each one's sealed summary (`yo`: this very account).
export type FilaGrupo = { empresa?: string; persona?: string; yo?: boolean; dia?: string; sobre?: string | null }
export type RespuestaGrupo = { grupo?: string | null; max?: number; cuentas?: FilaGrupo[] }

// The summaries of the OTHER accounts that open. This account's own summary is not read back: the caller has its own data at hand.
export const abreOtros = (p: Uint8Array, grupo: string, respuesta: RespuestaGrupo): Resumen[] => {
  const out: Resumen[] = []
  for (const fila of Array.isArray(respuesta.cuentas) ? respuesta.cuentas : []) {
    if (!isObject(fila) || fila.yo === true || typeof fila.empresa !== 'string' || typeof fila.persona !== 'string') continue
    const found = abreResumen(p, grupo, fila.empresa, fila.persona, fila.sobre)
    if (found !== null) out.push(found)
  }

  return out
}

// The combined profile of this account and the others that opened: the rule of section 6 (`combina` of combinado.ts: usage added per
// day, the best text level per metric, the same `buildProfile`). Fewer than two summaries in all: no combined profile.
export const combinaGrupo = (propio: Resumen, otros: readonly Resumen[], now: number): Calculado | null => combina([propio, ...otros].map(item => ({ persona: '', ...item })), now)
