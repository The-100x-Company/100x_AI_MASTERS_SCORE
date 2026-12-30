// The combined profile (design: docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, section 6). A person with several accounts
// (several companies, one profile in 100x's `perfiles`) is scored on all of them together: per day the usage counters of
// every account add up, the text levels take the best one, and the same `buildProfile` as everywhere gives the score. Run
// by 100x's own computers with 100x's private key. Pure: no `$`, no clock (the caller passes the instant).
import type { Category } from '../types'
import { abreCon, deB64u, sellaC1 } from './cripto'
import { SCALE_VERSION, buildProfile, dayKey } from './score'
import type { DayReading, DayText, TextLevel, Usage } from './score'
import { aadCombinado, aadDe, HERRAMIENTA } from './sobres'
import type { Aporte } from './sobres'

// `x100_masters_aportes`: per profile with two or more people, their accounts, each one's public key and its sealed contributions.
export type AporteFila = { dia: string; herramienta?: string; aporte_100x: string }
export type Cuenta = { empresa: string; persona: string; clave_publica: string; aportes?: AporteFila[] }
export type RespuestaAportes = { perfiles?: { perfil: string; cuentas?: Cuenta[] }[] }
// What goes back through `x100_masters_combina`.
export type FilaCombinada = { empresa: string; persona: string; cifrado: string }
export type Combinados = { filas: FilaCombinada[]; perfiles: number; cuentas: number; omitidas: number }

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

// The most recent contribution of an account that opens (an older one is the fallback when the newest does not).
const abreAporte = (privada: Uint8Array, cuenta: Cuenta): Aporte | null => {
  const rows = [...(Array.isArray(cuenta.aportes) ? cuenta.aportes : [])].sort((a, b) => (a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : 0))
  for (const row of rows) {
    const aad = aadDe(cuenta.empresa, cuenta.persona, row.herramienta ?? HERRAMIENTA, String(row.dia).slice(0, 10), 'aporte')
    const text = typeof row.aporte_100x === 'string' ? abreCon(privada, aad, row.aporte_100x) : null
    if (text === null) continue
    try {
      const found: unknown = JSON.parse(text)
      if (isObject(found) && isObject(found.uso)) return { persona: cuenta.persona, uso: found.uso as Usage, texto: (isObject(found.texto) ? found.texto : {}) as Record<string, TextLevel>, dayText: (isObject(found.dayText) ? found.dayText : {}) as DayText }
    } catch {
      // Not a contribution: the next one.
    }
  }

  return null
}

const COUNTERS = ['prompts', 'sessions', 'gaps', 'quick', 'tokens', 'files', 'plans', 'steer', 'desktop', 'commands', 'auto', 'build', 'mobile', 'artifacts', 'cloud', 'memory'] as const
const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : 0)

// Per day: counters added, `first` the earliest non-zero, `last` the latest, the tool map added by key.
export const sumaUso = (lists: readonly Usage[]): Usage => {
  const out: Usage = {}
  for (const usage of lists) {
    for (const [key, day] of Object.entries(usage)) {
      const into = out[key]
      if (into === undefined) {
        out[key] = { ...day, tools: { ...(isObject(day.tools) ? day.tools : {}) } }
        continue
      }
      for (const name of COUNTERS) into[name] = count(into[name]) + count(day[name])
      into.first = count(into.first) === 0 ? count(day.first) : count(day.first) === 0 ? count(into.first) : Math.min(into.first, day.first)
      into.last = Math.max(count(into.last), count(day.last))
      for (const [tool, n] of Object.entries(isObject(day.tools) ? day.tools : {})) into.tools[tool] = (into.tools[tool] ?? 0) + count(n)
    }
  }

  return out
}

// The text levels: the highest of the accounts per metric. The readings per day add up (`sum`, `n`); a Sonnet reading keeps the best.
export const mejorTexto = (lists: readonly Record<string, TextLevel>[]): Record<string, TextLevel> => {
  const out: Record<string, TextLevel> = {}
  for (const texto of lists) {
    for (const [id, level] of Object.entries(texto)) {
      const value = count(level?.level)
      // 0.8.0: a level of the older scale is not mixed in.
      if (level?.v === SCALE_VERSION && value > 0 && value > (out[id]?.level ?? 0)) out[id] = level
    }
  }

  return out
}
export const sumaDiasTexto = (lists: readonly DayText[]): DayText => {
  const out: DayText = {}
  for (const days of lists) {
    for (const [key, metrics] of Object.entries(days)) {
      for (const [id, reading] of Object.entries(metrics)) {
        if (reading.v !== SCALE_VERSION) continue
        const into = ((out[key] ??= {})[id] ??= { sum: 0, n: 0, v: SCALE_VERSION } as DayReading)
        into.sum += count(reading.sum)
        into.n += count(reading.n)
        if (typeof reading.sonnet === 'number') into.sonnet = Math.max(into.sonnet ?? 0, reading.sonnet)
      }
    }
  }

  return out
}

// 0.11: `real` = the combined real level. The ranking orders by the real level, and the combined profile carried only today's score: a
// linked person fell below people whose real level was lower.
export type Calculado = { puntaje: number; nivel: string; categorias: Record<Category, number | null>; cuentas: number; calculado: string; real?: number }

// The best level per metric of several computers' memories.
export const mejorMemoria = (lists: readonly (Record<string, number> | undefined)[]): Record<string, number> => {
  const out: Record<string, number> = {}
  for (const memoria of lists) for (const [id, level] of Object.entries(memoria ?? {})) out[id] = Math.max(out[id] ?? 0, count(level))

  return out
}

// The combined profile of the contributions of one person's accounts, or null with fewer than two.
export const combina = (aportes: readonly (Aporte & { memoria?: Record<string, number> })[], now: number): Calculado | null => {
  if (aportes.length < 2) return null
  const built = buildProfile('', sumaUso(aportes.map(item => item.uso)), sumaDiasTexto(aportes.map(item => item.dayText)), mejorTexto(aportes.map(item => item.texto)), [], '', now, { [dayKey(now)]: mejorMemoria(aportes.map(item => item.memoria)) })

  return { puntaje: built.score, nivel: built.tier, categorias: built.categories, cuentas: aportes.length, calculado: new Date(now).toISOString(), ...(built.potential === null ? {} : { real: built.potential.score }) }
}

// From the server's answer to the sealed rows to send back. Each account of a profile receives the same result sealed to its
// own install key (parDeInstalacion): only that install opens it. A profile with a single account that opens makes none.
export const calculaCombinados = (respuesta: RespuestaAportes, privada: Uint8Array, now: number): Combinados => {
  const filas: FilaCombinada[] = []
  let perfiles = 0
  let cuentas = 0
  let omitidas = 0
  for (const perfil of Array.isArray(respuesta.perfiles) ? respuesta.perfiles : []) {
    const accounts = Array.isArray(perfil.cuentas) ? perfil.cuentas : []
    const opened = accounts.flatMap(cuenta => {
      const aporte = abreAporte(privada, cuenta)
      if (aporte === null) omitidas += 1

      return aporte === null ? [] : [aporte]
    })
    const result = combina(opened, now)
    if (result === null) continue
    perfiles += 1
    for (const cuenta of accounts) {
      let publica: Uint8Array
      try {
        publica = deB64u(cuenta.clave_publica)
      } catch {
        continue
      }
      if (publica.length !== 32) continue
      // 0.8 (S3): an authenticated box (c1), so the install knows the result comes from 100x and not from whoever knows its public key.
      filas.push({ empresa: cuenta.empresa, persona: cuenta.persona, cifrado: sellaC1(privada, publica, aadCombinado(cuenta.empresa, cuenta.persona), JSON.stringify(result)) })
      cuentas += 1
    }
  }

  return { filas, perfiles, cuentas, omitidas }
}
