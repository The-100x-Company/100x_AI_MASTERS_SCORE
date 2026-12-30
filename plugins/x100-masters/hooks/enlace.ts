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
import { dayKey } from './score'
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

// ── 0.11: one row per account, one entry per computer ─────────────────────────────────────────────────────────────────────────
// The server keeps ONE summary per account, so two computers of the same account overwrote each other; and the mod store belongs to the
// computer, so two accounts used on the same computer uploaded the very same usage and it was added twice. Now the sealed summary holds
// an entry per computer (`equipos`, by an id made once in the mod store): each computer replaces only its own entry, and the reader takes
// each computer once, wherever it finds it. A summary of 0.10 (no `equipos`) reads as one computer.
// `memoria`: the best level per metric this computer remembers (180 days, score.ts `remembered`), so the real level does not drop.
export type ResumenEquipo = Resumen & { at: number; memoria?: Record<string, number> }
export type Equipos = Record<string, ResumenEquipo>
const EQUIPO_ID = /^[0-9a-f]{16}$/
const DAY = 86_400_000
// A computer that has not uploaded for this long is no longer counted.
export const EQUIPO_VENCE = 60 * DAY
// `x100_masters_resumen` refuses more than 200 000 bytes.
export const RESUMEN_MAX = 200_000

const equipoDe = (value: unknown): ResumenEquipo | null => {
  if (!isObject(value) || !isObject(value.uso)) return null
  const memoria = isObject(value.memoria) ? Object.fromEntries(Object.entries(value.memoria).filter((pair): pair is [string, number] => typeof pair[1] === 'number' && pair[1] >= 1 && pair[1] <= 5)) : undefined

  return { at: typeof value.at === 'number' && Number.isFinite(value.at) ? value.at : 0, uso: value.uso as Usage, texto: (isObject(value.texto) ? value.texto : {}) as Record<string, TextLevel>, dayText: (isObject(value.dayText) ? value.dayText : {}) as DayText, ...(memoria === undefined ? {} : { memoria }) }
}

// Every computer inside one account's summary. Empty when it does not open.
export const abreEquipos = (p: Uint8Array, grupo: string, empresa: string, persona: string, sobre: unknown): Equipos => {
  if (typeof sobre !== 'string') return {}
  const text = abre([llaveDe(p)], aadResumen(grupo, empresa, persona), sobre)
  if (text === null) return {}
  try {
    const found: unknown = JSON.parse(text)
    if (!isObject(found)) return {}
    if (!isObject(found.equipos)) {
      const uno = equipoDe(found)

      // 0.10 wrote no instant: it counts as just uploaded, under an id of its own.
      return uno === null ? {} : { [`v1:${empresa}|${persona}`]: { ...uno, at: Number.MAX_SAFE_INTEGER } }
    }

    return Object.fromEntries(Object.entries(found.equipos).flatMap(([id, value]) => {
      const uno = EQUIPO_ID.test(id) ? equipoDe(value) : null

      return uno === null ? [] : [[id, uno]]
    }))
  } catch {
    return {}
  }
}

// The computers of the whole group, each one once (its newest entry), without this very computer nor the expired ones.
export const otrosEquipos = (p: Uint8Array, grupo: string, respuesta: RespuestaGrupo, equipo: string, now: number): Equipos => {
  const out: Equipos = {}
  for (const fila of Array.isArray(respuesta.cuentas) ? respuesta.cuentas : []) {
    if (!isObject(fila) || typeof fila.empresa !== 'string' || typeof fila.persona !== 'string') continue
    for (const [id, uno] of Object.entries(abreEquipos(p, grupo, fila.empresa, fila.persona, fila.sobre))) {
      if (id === equipo || now - uno.at > EQUIPO_VENCE) continue
      // The own row of 0.10 is this same computer.
      if (id.startsWith('v1:') && fila.yo === true) continue
      if (out[id] === undefined || uno.at > (out[id] as ResumenEquipo).at) out[id] = uno
    }
  }

  return out
}

// The entries this account's row keeps besides this computer's: the ones already in it.
export const equiposPropios = (p: Uint8Array, grupo: string, respuesta: RespuestaGrupo, equipo: string, now: number): Equipos => {
  const mia = (Array.isArray(respuesta.cuentas) ? respuesta.cuentas : []).find(fila => isObject(fila) && fila.yo === true)
  if (mia === undefined || typeof mia.empresa !== 'string' || typeof mia.persona !== 'string') return {}

  return Object.fromEntries(Object.entries(abreEquipos(p, grupo, mia.empresa, mia.persona, mia.sobre)).filter(([id, uno]) => id !== equipo && !id.startsWith('v1:') && now - uno.at <= EQUIPO_VENCE))
}

const recorta = (uno: ResumenEquipo, now: number, dias: number): ResumenEquipo => {
  const from = dayKey(now - dias * DAY)
  const days = <T,>(record: Record<string, T>) => Object.fromEntries(Object.entries(record).filter(([key]) => key >= from))

  return { ...uno, uso: days(uno.uso), dayText: days(uno.dayText) }
}

// Seals the row with every computer. Over the server's limit, the oldest days go first (all computers alike); then the computers that
// uploaded longest ago. This computer's entry always stays.
export const sellaEquipos = (p: Uint8Array, grupo: string, empresa: string, persona: string, equipo: string, propio: ResumenEquipo, otros: Equipos, now: number): string => {
  const seal = (equipos: Equipos) => sella(llaveDe(p), aadResumen(grupo, empresa, persona), JSON.stringify({ v: 2, equipos }))
  // Base64url alone takes 4/3 of the bytes: what cannot fit is not sealed just to measure it (each try took most of a second).
  const cabe = (equipos: Equipos) => Math.ceil((utf8(JSON.stringify({ v: 2, equipos })).length * 4) / 3) <= RESUMEN_MAX
  const ids = Object.keys(otros).sort((a, b) => (otros[b] as ResumenEquipo).at - (otros[a] as ResumenEquipo).at)
  for (;;) {
    for (const dias of [DIAS_RESUMEN, 30, 20]) {
      const equipos = { ...Object.fromEntries(ids.map(id => [id, recorta(otros[id] as ResumenEquipo, now, dias)])), [equipo]: recorta(propio, now, dias) }
      if (!cabe(equipos)) continue
      const text = seal(equipos)
      if (text.length <= RESUMEN_MAX) return text
    }
    if (ids.pop() === undefined) return seal({ [equipo]: recorta(propio, now, 10) })
  }
}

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
export const combinaGrupo = (propio: Resumen & { memoria?: Record<string, number> }, otros: readonly (Resumen & { memoria?: Record<string, number> })[], now: number): Calculado | null => combina([propio, ...otros].map(item => ({ persona: '', ...item })), now)
