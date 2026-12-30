// The envelopes of the AI Score (design: docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, sections 3 and 5). Pure: no `$`, no
// clock (the caller passes the day and the instant). Everything that leaves the machine is sealed here; what the server
// sees in plain is the company, the person's hash, the tool, the day, the dates, the version, the schema and the key id.
import type { AreasPayload, Category, Consumo, MastersProfile, TeamTalent } from '../types'
import { abreC1, b64u, deB64u, parDeInstalacion, sella, sellaPara, semillaDe, seudonimo } from './cripto'
import type { Llave } from './cripto'
import { X100_PUBLIC } from './llaves'
import { aclara, soloPuntajes } from './historia'
import type { Historia } from './historia'
import { copiaAreas } from './perfil'
import type { CopiaAreas } from './perfil'
import type { DayText, TextLevel, Usage } from './score'

export const ESQUEMA = 'x100-masters/6'
// 0.8 (S5): queued /5 envelopes are not sent (they are bound to the person in plain and the server shows only /6); the outbox
// keeps only ESQUEMA and the past-days resend rebuilds that window under persona_k.
export const HERRAMIENTA = 'claude-code'

// The profile that 100x computed from all the accounts of one person (design section 6). Arrives sealed to the install.
export type Combinado = { puntaje: number; nivel: string; categorias: Record<Category, number | null>; cuentas: number; calculado?: string; real?: number }

// What the company's own computers read (key K): the ranking row.
export type Cifrado = {
  nombre: string
  puntaje: number
  nivel: string
  categorias: Record<Category, number | null>
  metricas: { id: string; nivel: number; potencial: number | null }[]
  potencial: { puntaje: number; nivel: string; categorias: Record<Category, number | null>; confianza: number; crack: boolean } | null
  dias: number
  licencia: string | null
  talento: TeamTalent
  areas: AreasPayload | null
  tendencia: MastersProfile['trend']
  // 0.12: the same figures over time (historia.ts), 24 points at most.
  historia?: Historia
  combinado?: CopiaCombinado
  // 0.8: the real instant of the send (the server keeps only the day).
  enviado?: string
}
// Only owners and admins of the company get this one back from the server. 0.10 (D7): it carries only the spend and the role; the
// summary and the advice stay on the person's computer (the reader tolerates them when an older install still sends them).
export type CifradoAdmin = { consumo: Consumo; rol: string; resumen?: string; recomendaciones?: { categoria: Category; texto: string }[] }
// 0.10 (D2, D17): what 100x sees: `anonimo` (no organization, no name: only scores), `organizacion` (the organization and the scores,
// no name) or `todo` (also the person's name, after the notice). Every level sends the copy. Default `todo`.
export type Ve = 'anonimo' | 'organizacion' | 'todo'
export const esVe = (value: unknown): value is Ve => value === 'anonimo' || value === 'organizacion' || value === 'todo'
// What 0.9.x and early 0.10 stored (`nombres`, `numeros`, `nada`) reads as the new level (D15: no reinstall, no data deleted).
const VE_VIEJO: Record<string, Ve> = { nombres: 'todo', numeros: 'organizacion', nada: 'anonimo' }
export const veDe = (value: unknown): Ve | undefined => (esVe(value) ? value : typeof value === 'string' && Object.hasOwn(VE_VIEJO, value) ? VE_VIEJO[value] : undefined)
// What 100x's copy carries (schema /6): nothing that names the person or says what they wrote. `potencial` = the real
// level (score, tier name, confidence); `talento` = the DNA column (ready, pair name, the two archetype ids; no scores,
// no text); `areas` = Expertise levels 0-5 per parent area and subarea (no Ocupación, no evidence, no phrases). Each of
// the three is null while it is not ready. Copies /5 lack them and open with «—».
export type CopiaPotencial = { puntaje: number; nivel: string; confianza: number }
export type CopiaTalento = { listo: boolean; par: string | null; top: string[] }
// 0.10: `nombre` only with `nombres` and once the person saw the notice (D8); `combinado` when a combined profile is at hand (D4).
export type CopiaCombinado = { puntaje: number; nivel: string; categorias: Record<Category, number | null>; cuentas: number; real?: number }
const combinadoSellado = (found: Combinado): CopiaCombinado => ({ puntaje: found.puntaje, nivel: found.nivel, categorias: found.categorias, cuentas: found.cuentas, ...(found.real === undefined ? {} : { real: found.real }) })
export type Copia = { org: string; seudo: string; puntaje: number; nivel: string; categorias: Record<Category, number | null>; niveles: Record<string, number>; dia: string; potencial: CopiaPotencial | null; talento: CopiaTalento | null; areas: CopiaAreas | null; nombre?: string; combinado?: CopiaCombinado; historia?: Historia }
export type Aporte = { persona: string; uso: Usage; texto: Record<string, TextLevel>; dayText: DayText }

export type Sobre = {
  esquema: string
  version: string
  herramienta: string
  dia: string
  llave_id: string
  enviado: string
  cifrado: string
  cifrado_admin?: string
  // 0.10: every level of `ve` sends it.
  copia_100x?: string
}

// Who seals, for whom: the company key, the company (id and name), the person, whether the person has a profile.
// 0.8: `persona` is persona_k (cripto.ts `personaK`): it binds every AAD and the pseudonym. `abierta` is the plain sha256 of the email,
// which travels only inside the contribution sealed for 100x (100x needs it to join the accounts of one person).
// `para`: 100x's public key; only tests pass another one (the real private half is not in the repo).
// 0.10: `ve` = what 100x sees (absent = `todo`); `avisado` = the person already saw the notice (D8), which
// opens the name in the copy. `abierta` and `perfil` are no longer used: 0.10 sends no contribution for 100x's combine job.
export type Contexto = { llave: Llave; empresaId: string; empresa: string; persona: string; abierta?: string; perfil: boolean; version: string; para?: Uint8Array; solo?: boolean; ve?: Ve; avisado?: boolean }

// The envelope is bound to its row: a sealed field moved to another row, person, day or field does not open.
export const aadDe = (empresaId: string, persona: string, herramienta: string, dia: string, campo: string) => `${empresaId}|${persona}|${herramienta}|${dia}|${campo}`
export const aadCombinado = (empresaId: string, persona: string) => `${empresaId}|${persona}|combinado`
// 100x's copy is bound to what `x100_masters_global` hands back: company, tool and day, never the person.
export const aadCopia = (empresaId: string, herramienta: string, dia: string) => `${empresaId}|${herramienta}|${dia}|copia`
// 0.10 (D17): the server's `global` returns `empresa = null` for an `anonimo` organization, so that copy is sealed with an EMPTY company
// in the AAD. A person on their own (`solo`) is the community's row: the server hands back its id, so the AAD keeps it.
export const empresaCopia = (ctx: { empresaId: string; ve?: Ve; solo?: boolean }): string => (ctx.ve === 'anonimo' && ctx.solo !== true ? '' : ctx.empresaId)

export type Entrada = {
  nombre: string
  rol: string
  licencia: string | null
  built: MastersProfile
  talento: TeamTalent
  areas: AreasPayload | null
  consumo: Consumo
  combinado: Combinado | null
  historia?: Historia | null
}

const conHistoria = (h: Historia | null | undefined, corta: (found: Historia) => Historia): { historia?: Historia } => (h === null || h === undefined || h.d.length === 0 ? {} : { historia: corta(aclara(h)) })
const rounded = (level: number | null) => (level === null ? null : Math.round(level))

// 0.10: the name travels in the copy only when the person's choice (or the organization's) is `todo` (the default) and the notice was shown.
const conNombre = (ctx: Contexto) => (ctx.ve ?? 'todo') === 'todo' && ctx.avisado === true
// The organization's name travels in the copy at `organizacion` and `todo`; `anonimo` sends none.
const orgCopia = (ctx: Contexto) => (ctx.ve === 'anonimo' ? '' : ctx.empresa)

// What 100x's copy carries (esquema /6): no email, no text; the name only under `nombres` after the notice (0.10).
const copiaDe = (ctx: Contexto, dia: string, entrada: Entrada): Copia => {
  const { built } = entrada
  const niveles: Record<string, number> = {}
  for (const metric of built.metrics) {
    const level = rounded(metric.level)
    if (level !== null) niveles[metric.id] = level
  }

  return {
    org: orgCopia(ctx),
    seudo: seudonimo(ctx.llave, ctx.persona),
    puntaje: built.score,
    nivel: built.tier,
    categorias: built.categories,
    niveles,
    dia,
    potencial: built.potential === null ? null : { puntaje: built.potential.score, nivel: built.potential.tier, confianza: built.potential.confidence },
    talento: entrada.talento.listo ? { listo: true, par: entrada.talento.par, top: entrada.talento.top.slice(0, 2) } : null,
    areas: copiaAreas(entrada.areas),
    ...conHistoria(entrada.historia, soloPuntajes),
    ...(conNombre(ctx) && entrada.nombre.trim() !== '' ? { nombre: entrada.nombre.trim().slice(0, 60) } : {}),
    ...(entrada.combinado === null ? {} : { combinado: combinadoSellado(entrada.combinado) }),
  }
}

// The plain pieces of an envelope, exactly what is sealed: what the company reads (`cifrado`), what its admins read (`cifrado_admin`)
// and what 100x reads (`copia_100x`). `/masters-datos` shows them as they left.
export type Claro = { cifrado: unknown; cifrado_admin?: unknown; copia_100x?: unknown }

// Today's envelope, complete. 0.9.0 `ctx.solo` (a person with no company): the sealed fields are minimal (nobody else reads them)
// and there is no `cifrado_admin`; the copy for 100x is the same. 0.10: `armaSobreCon` also hands back the plain pieces that were sealed.
export const armaSobreCon = (ctx: Contexto, dia: string, enviado: string, entrada: Entrada): { sobre: Sobre; claro: Claro } => {
  const { built } = entrada
  const aad = (campo: string) => aadDe(ctx.empresaId, ctx.persona, HERRAMIENTA, dia, campo)
  // 0.10 (D17): every level sends the copy; `anonimo` seals it with an empty company in the AAD.
  const copia = copiaDe(ctx, dia, entrada)
  const sellaCopia = (): { copia_100x: string } => ({ copia_100x: sellaPara(ctx.para ?? deB64u(X100_PUBLIC), semillaDe(ctx.llave), aadCopia(empresaCopia(ctx), HERRAMIENTA, dia), JSON.stringify(copia)) })
  const marco = { esquema: ESQUEMA, version: ctx.version, herramienta: HERRAMIENTA, dia, llave_id: ctx.llave.id, enviado: enviado.slice(0, 10) }
  if (ctx.solo === true) {
    const minimo = { nombre: '', puntaje: built.score, enviado }

    return {
      sobre: { ...marco, cifrado: sella(ctx.llave, aad('cifrado'), JSON.stringify(minimo)), ...sellaCopia() },
      claro: { cifrado: minimo, copia_100x: copia },
    }
  }
  const cifrado: Cifrado = {
    nombre: entrada.nombre,
    puntaje: built.score,
    nivel: built.tier,
    categorias: built.categories,
    metricas: built.metrics.flatMap(metric => (metric.level === null ? [] : [{ id: metric.id, nivel: Math.round(metric.level), potencial: metric.potential ?? null }])),
    potencial: built.potential === null ? null : { puntaje: built.potential.score, nivel: built.potential.tier, categorias: built.potential.categories, confianza: built.potential.confidence, crack: built.potential.crack },
    dias: built.days,
    licencia: entrada.licencia,
    talento: entrada.talento,
    areas: entrada.areas,
    tendencia: built.trend,
    ...conHistoria(entrada.historia, found => found),
    enviado,
    ...(entrada.combinado === null ? {} : { combinado: combinadoSellado(entrada.combinado) }),
  }
  // 0.10 (D7): the summary and the advice do not leave the computer.
  const admin: CifradoAdmin = { consumo: entrada.consumo, rol: entrada.rol }
  const sobre: Sobre = {
    ...marco,
    // 0.8: only the day leaves in plain; the instant travels sealed inside `cifrado`.
    cifrado: sella(ctx.llave, aad('cifrado'), JSON.stringify(cifrado)),
    cifrado_admin: sella(ctx.llave, aad('admin'), JSON.stringify(admin)),
    ...sellaCopia(),
  }

  return { sobre, claro: { cifrado, cifrado_admin: admin, copia_100x: copia } }
}

export const armaSobre = (ctx: Contexto, dia: string, enviado: string, entrada: Entrada): Sobre => armaSobreCon(ctx, dia, enviado, entrada).sobre

// 0.10: the contribution for 100x's combine job is no longer part of the envelope (nothing sends `aporte_100x`). This seals one the way
// 0.9 did, only so `combinado.ts` (the combine code that stays in the repo) and its tests can still build them.
export const sellaAporte = (ctx: Contexto, dia: string, aporte: Aporte): string => sellaPara(ctx.para ?? deB64u(X100_PUBLIC), semillaDe(ctx.llave), aadDe(ctx.empresaId, ctx.persona, HERRAMIENTA, dia, 'aporte'), JSON.stringify(aporte))

// A past day, from the local score log (the resend of 0.7.0): the name and the score, nothing else.
export const armaSobrePasado = (ctx: Contexto, dia: string, enviado: string, nombre: string, puntaje: number): Sobre => {
  const aad = (campo: string) => aadDe(ctx.empresaId, ctx.persona, HERRAMIENTA, dia, campo)

  return {
    esquema: ESQUEMA,
    version: ctx.version,
    herramienta: HERRAMIENTA,
    dia,
    llave_id: ctx.llave.id,
    // 0.8: only the day leaves in plain; the instant travels sealed inside `cifrado`.
    enviado: enviado.slice(0, 10),
    // 0.9.1 (CR7): a person on their own («Comunidad») sends no name, as in today's envelope.
    cifrado: sella(ctx.llave, aad('cifrado'), JSON.stringify({ nombre: ctx.solo === true ? '' : nombre, puntaje, enviado })),
    copia_100x: sellaPara(ctx.para ?? deB64u(X100_PUBLIC), semillaDe(ctx.llave), aadCopia(empresaCopia(ctx), HERRAMIENTA, dia), JSON.stringify({ org: orgCopia(ctx), seudo: seudonimo(ctx.llave, ctx.persona), puntaje, dia, ...(conNombre(ctx) && nombre.trim() !== '' ? { nombre: nombre.trim().slice(0, 60) } : {}) })),
  }
}

// The install's key pair, as the server stores the public half.
export const clavePublica = (llave: Llave, persona: string) => b64u(parDeInstalacion(llave, persona).publica)

const numberOr = (value: unknown, fallback: number | null) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback)

// Opens the combined profile 100x sealed to this install; null when it is not for this install or is malformed.
// 0.8 (S3): only an authenticated `c1.` box opens (X25519 of the install's private key and 100x's public one): a `p1.` box,
// which anyone could seal to the install's public key, is ignored. `x100`: 100x's public key; tests pass their own.
export const abreCombinado = (llave: Llave, empresaId: string, persona: string, sobre: string | null | undefined, x100?: Uint8Array): Combinado | null => {
  if (typeof sobre !== 'string' || !sobre.startsWith('c1.')) return null
  const text = abreC1(parDeInstalacion(llave, persona).privada, x100 ?? deB64u(X100_PUBLIC), aadCombinado(empresaId, persona), sobre)
  if (text === null) return null
  try {
    const found = JSON.parse(text) as Partial<Combinado> & { cuentas?: unknown }
    const puntaje = numberOr(found.puntaje, null)
    if (puntaje === null) return null
    const categorias = Object.fromEntries((['herramienta', 'estructura', 'sistema', 'valor'] as const).map(category => [category, numberOr(found.categorias?.[category], null)])) as Record<Category, number | null>
    const cuentas = Array.isArray(found.cuentas) ? found.cuentas.length : (numberOr(found.cuentas, 2) ?? 2)

    return { puntaje, nivel: typeof found.nivel === 'string' ? found.nivel : '', categorias, cuentas, ...(typeof found.calculado === 'string' ? { calculado: found.calculado } : {}) }
  } catch {
    return null
  }
}
