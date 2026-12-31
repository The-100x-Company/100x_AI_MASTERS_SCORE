// The «100x» tab's data (design: docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, section 7). 100x's own computers get, from
// `x100_masters_global`, one sealed copy per (company, person, day); here each one is opened with 100x's private key and
// every figure of the tab is computed. Pure: no `$`, no clock (the caller passes today's day). Nothing opened is kept.
import { normalizaNombre } from './nombre'
import type { Category } from '../types'
import { abreCon } from './cripto'
import { CATEGORIES, LEVELS, levelName } from './rubric'
import { fmt, t } from './i18n'
import { perfilDe } from './perfil'
import type { CopiaAreas, Perfil } from './perfil'
import { claveAdn, deDias, mediaDe, parseHistoria, puntosDe } from './historia'
import type { Historia, Punto } from './historia'
import { SCALE_VERSION, scaleOfVersion } from './score'
import { aadCopia, HERRAMIENTA } from './sobres'
import type { CopiaPotencial, CopiaTalento } from './sobres'

// A row of `x100_masters_global`: `empresa` is the company's uuid, the person never comes.
// 0.8 (S3): `nombre` is the company's name as the server registered it (`empresas.nombre`); the name inside the copy is not trusted.
// 0.10 (D17): for an `anonimo` organization the server sends `empresa` and `nombre` as null; the copy was sealed with an empty company.
export type FilaGlobal = { empresa: string | null; nombre?: string | null; herramienta?: string; dia: string; copia_100x: string; version?: string }
export type RespuestaGlobal = { filas?: FilaGlobal[] }

// What a copy carries once opened (sobres.ts `Copia`), plus the company's uuid it came under. A copy /5 has no real level,
// DNA nor areas: those three are null and the tab shows «—» for them.
export type CopiaAbierta = { empresa: string; org: string; seudo: string; puntaje: number; nivel: string; categorias: Record<Category, number | null>; niveles: Record<string, number>; dia: string; potencial: CopiaPotencial | null; talento: CopiaTalento | null; areas: CopiaAreas | null; escala?: string; nombre?: string; combinado?: CopiaCombinadoAbierta; historia?: Historia }
// 0.10: the combined profile a copy may carry (D4): checked field by field before the tab draws it.
export type CopiaCombinadoAbierta = { puntaje: number; real?: number; nivel: string; categorias: Record<Category, number | null>; cuentas: number }

// Opened copies are remembered in memory (never in the store) so a refresh opens only the new rows: opening one is a
// curve multiplication in pure TypeScript.
export type Memo = Map<string, CopiaAbierta | null>

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const num = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null)

const ID = /^[a-z0-9_]{1,32}$/
const potencialOf = (value: unknown): CopiaPotencial | null => {
  if (!isObject(value)) return null
  const puntaje = num(value.puntaje)

  return puntaje === null ? null : { puntaje, nivel: typeof value.nivel === 'string' ? value.nivel.slice(0, 60) : levelName(puntaje), confianza: num(value.confianza) ?? 0 }
}
const talentoOf = (value: unknown): CopiaTalento | null => {
  if (!isObject(value) || value.listo !== true) return null
  const top = (Array.isArray(value.top) ? value.top : []).filter((id): id is string => typeof id === 'string' && ID.test(id)).slice(0, 2)

  return top.length === 0 ? null : { listo: true, par: typeof value.par === 'string' ? value.par.slice(0, 80) : null, top }
}
const levelsOf = (value: unknown): Record<string, number> => {
  const out: Record<string, number> = {}
  if (isObject(value)) for (const [id, level] of Object.entries(value)) if (ID.test(id) && typeof level === 'number' && Number.isInteger(level) && level >= 1 && level <= 5) out[id] = level

  return out
}
const areasOf = (value: unknown): CopiaAreas | null => (isObject(value) ? { v: typeof value.v === 'string' ? value.v.slice(0, 32) : '', a: levelsOf(value.a), s: levelsOf(value.s) } : null)

// 0.10: a name is plain text and short; nothing that could draw as markup or break a line survives.
const nombreOf = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined
  const clean = normalizaNombre(value.replace(/[\u0000-\u001f\u007f<>&"`]/g, '')).slice(0, 60)

  return clean === '' ? undefined : clean
}
const combinadoOf = (value: unknown): CopiaCombinadoAbierta | undefined => {
  if (!isObject(value)) return undefined
  const puntaje = num(value.puntaje)
  if (puntaje === null) return undefined
  const categorias = Object.fromEntries(CATEGORIES.map(category => [category, num(isObject(value.categorias) ? value.categorias[category] : null)])) as Record<Category, number | null>

  return { puntaje, nivel: typeof value.nivel === 'string' ? value.nivel.slice(0, 60) : levelName(puntaje), categorias, cuentas: num(value.cuentas) ?? 2, ...(num(value.real) === null ? {} : { real: num(value.real) as number }) }
}

const parseCopia = (text: string, empresa: string, dia: string): CopiaAbierta | null => {
  try {
    const found: unknown = JSON.parse(text)
    if (!isObject(found)) return null
    const puntaje = num(found.puntaje)
    if (typeof found.seudo !== 'string' || found.seudo === '' || puntaje === null) return null
    const categorias = Object.fromEntries(CATEGORIES.map(category => [category, num(isObject(found.categorias) ? found.categorias[category] : null)])) as Record<Category, number | null>
    const niveles: Record<string, number> = {}
    if (isObject(found.niveles)) for (const [id, level] of Object.entries(found.niveles)) if (num(level) !== null) niveles[id] = level as number

    const historia = parseHistoria(found.historia)

    return { ...(historia === null ? {} : { historia }), empresa, org: typeof found.org === 'string' ? found.org : '', seudo: found.seudo, puntaje, nivel: typeof found.nivel === 'string' ? found.nivel : levelName(puntaje), categorias, niveles, dia, potencial: potencialOf(found.potencial), talento: talentoOf(found.talento), areas: areasOf(found.areas), ...(nombreOf(found.nombre) === undefined ? {} : { nombre: nombreOf(found.nombre) as string }), ...(combinadoOf(found.combinado) === undefined ? {} : { combinado: combinadoOf(found.combinado) as CopiaCombinadoAbierta }) }
  } catch {
    return null
  }
}

// Opens every row. A row that does not open (another AAD, another key, corrupt, not a copy) is counted and ignored.
export const abreFilas = (privada: Uint8Array, filas: readonly FilaGlobal[], memo: Memo = new Map()): { copias: CopiaAbierta[]; omitidas: number } => {
  const copias: CopiaAbierta[] = []
  let omitidas = 0
  for (const fila of filas) {
    const dia = String(fila.dia ?? '').slice(0, 10)
    const empresa = typeof fila.empresa === 'string' ? fila.empresa : ''
    const aad = aadCopia(empresa, fila.herramienta ?? HERRAMIENTA, dia)
    const key = `${aad}\n${fila.copia_100x}`
    let copia = memo.get(key)
    if (copia === undefined) {
      const text = typeof fila.copia_100x === 'string' ? abreCon(privada, aad, fila.copia_100x) : null
      copia = text === null ? null : parseCopia(text, empresa, dia)
      memo.set(key, copia)
    }
    // 0.8: the organization's name is the server's, never the one sealed by whoever holds that company's key.
    if (copia !== null) copia = { ...copia, org: typeof fila.nombre === 'string' ? fila.nombre.slice(0, 120) : '' }
    // 0.11: a copy of 0 points with no real level is an install with no history (a cloud container until 0.10.3): it is not a person's score.
    if (copia !== null && copia.puntaje === 0 && copia.potencial === null) continue
    if (copia === null) omitidas += 1
    else copias.push(typeof fila.version === 'string' && fila.version !== '' ? { ...copia, escala: scaleOfVersion(fila.version) } : copia)
  }

  return { copias, omitidas }
}

const DAY = 86_400_000
const dayMs = (dia: string) => Date.parse(`${dia}T00:00:00Z`)
const shift = (dia: string, days: number) => new Date(dayMs(dia) + days * DAY).toISOString().slice(0, 10)

const mean = (list: readonly number[]) => (list.length === 0 ? null : list.reduce((a, b) => a + b, 0) / list.length)
const median = (list: readonly number[]) => {
  if (list.length === 0) return null
  const sorted = [...list].sort((a, b) => a - b)
  const mid = sorted.length >> 1

  return sorted.length % 2 === 1 ? (sorted[mid] as number) : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2
}

// `niveles`: the level (1 to 5) of each metric in the person's latest copy.
// 0.8.0: `potencial` = the real level, `talento` = the DNA column, `perfil` = the shape of the Expertise (perfil.ts); all
// empty for a person whose latest copy is /5.
export type Persona = { usuario: string; seudo: string; puntaje: number; nivel: string; categorias: Record<Category, number | null>; niveles: Record<string, number>; dia: string; activa: boolean; potencial: CopiaPotencial | null; talento: CopiaTalento | null; perfil: Perfil; nombre?: string; combinado?: CopiaCombinadoAbierta; historia?: Historia }
// `escala`: the scoring scale the day was measured with («0.8»); optional, drawn discreetly in the evolution when it changes.
export type PuntoDia = { dia: string; media: number; categorias: Record<Category, number | null>; escala?: string }
export type Organizacion = {
  id: string
  org: string
  // Active = scored in the last 30 days. Mean, median and best are over the active people's latest score.
  activos: number
  media: number | null
  mediana: number | null
  mejor: number | null
  // Mean real level (score) over the active people whose copy carries it; null with none.
  real: number | null
  // Mean now minus mean 30 days ago, over the people who have both; null with no base.
  cambio: number | null
  serie: PuntoDia[]
  distribucion: { nivel: string; n: number }[]
  categorias: Record<Category, number | null>
  // Average level (1 to 5) of each metric over the active people, for the Spiderweb Chart.
  niveles: Record<string, number>
  personas: Persona[]
  historia?: Historia
}
export type Bin = { desde: number; hasta: number; n: number }
export type Global = {
  organizaciones: Organizacion[]
  totales: { organizaciones: number; personas: number; media: number | null; mediana: number | null }
  histograma: Bin[]
  omitidas: number
}

const emptyCategories = () => Object.fromEntries(CATEGORIES.map(category => [category, null])) as Record<Category, number | null>
const meanCategories = (rows: readonly { categorias: Record<Category, number | null> }[]) =>
  Object.fromEntries(
    CATEGORIES.map(category => {
      const value = mean(rows.flatMap(row => (row.categorias[category] === null ? [] : [row.categorias[category] as number])))
      return [category, value === null ? null : Math.round(value)]
    }),
  ) as Record<Category, number | null>

// The ten 10-point bins of a 0-100 score (the last one includes 100).
export const histograma = (scores: readonly number[]): Bin[] => {
  const bins: Bin[] = Array.from({ length: 10 }, (_, i) => ({ desde: i * 10, hasta: i === 9 ? 100 : i * 10 + 9, n: 0 }))
  for (const score of scores) (bins[Math.max(0, Math.min(9, Math.floor(score / 10)))] as Bin).n += 1

  return bins
}

// 0.12: a person over time: the history their latest copy brings (scores since the first day) and, on it, what the copies at hand say (the server hands over two per person at most: the latest and one a month old).
// Over DETALLE people in all, only the scores: the tab stays light.
const DETALLE = 1_000
const historiaDe = (rows: readonly CopiaAbierta[], detalle: boolean): Historia | null => {
  const orden = [...rows].sort((a, b) => (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0))
  const larga = [...orden].reverse().find(row => row.historia !== undefined)?.historia
  if (larga === undefined && orden[0]?.dia === orden[orden.length - 1]?.dia) return null
  const dias: Record<string, Punto> = larga === undefined ? {} : puntosDe(larga)
  for (const row of orden) {
    const p: Punto = { n: row.puntaje }
    if (row.potencial !== null && row.potencial !== undefined) p.r = row.potencial.puntaje
    for (const category of CATEGORIES) if (row.categorias[category] !== null) p[`c:${category}`] = row.categorias[category] as number
    if (detalle) for (const [id, level] of Object.entries(row.niveles)) p[`m:${id}`] = level * 10
    // An area's Expertise comes as a level from 1 to 5: on this line, each level is 20 points.
    if (detalle) for (const [id, level] of Object.entries(row.areas?.a ?? {})) p[`e:${id}`] = level * 20
    const adn = row.talento === null || row.talento === undefined ? undefined : claveAdn(row.talento.top)
    if (adn !== undefined) p.a = adn
    dias[row.dia] = p
  }
  const all = deDias(dias)

  return all.d.length < 2 ? null : all
}

const latestOf = (rows: readonly CopiaAbierta[]) => rows.reduce((best, row) => (row.dia > best.dia ? row : best))

// `hoy`: today's day (YYYY-MM-DD, Mexico time). The window is the 60 days the server hands over; «active» is 30.
export const calculaGlobal = (copias: readonly CopiaAbierta[], hoy: string, omitidas = 0): Global => {
  const desde30 = shift(hoy, -30)
  const byCompany = new Map<string, CopiaAbierta[]>()
  for (const copia of copias) {
    const suyas = byCompany.get(copia.empresa)
    if (suyas === undefined) byCompany.set(copia.empresa, [copia])
    else suyas.push(copia)
  }
  const detalle = new Set(copias.map(copia => `${copia.empresa}|${copia.seudo}`)).size <= DETALLE
  const organizaciones: Organizacion[] = []
  const latestScores: number[] = []
  for (const [id, rows] of byCompany) {
    const byPerson = new Map<string, CopiaAbierta[]>()
    for (const row of rows) byPerson.set(row.seudo, [...(byPerson.get(row.seudo) ?? []), row])
    // «Usuario 01…NN»: the people sorted by pseudonym, so the numbering is stable between refreshes.
    const seudos = [...byPerson.keys()].sort()
    const width = Math.max(2, String(seudos.length).length)
    const latest = new Map(seudos.map(seudo => [seudo, latestOf(byPerson.get(seudo) as CopiaAbierta[])]))
    const personas: Persona[] = seudos.map((seudo, i) => {
      const row = latest.get(seudo) as CopiaAbierta
      const historia = historiaDe(byPerson.get(seudo) as CopiaAbierta[], detalle)

      return { ...(historia === null ? {} : { historia }), usuario: fmt(t().global.usuario, { n: String(i + 1).padStart(width, '0') }), seudo, puntaje: row.puntaje, nivel: row.nivel, categorias: row.categorias, niveles: row.niveles, dia: row.dia, activa: row.dia > desde30, potencial: row.potencial ?? null, talento: row.talento ?? null, perfil: perfilDe(row.areas?.a ?? {}), ...(row.nombre === undefined ? {} : { nombre: row.nombre }), ...(row.combinado === undefined ? {} : { combinado: row.combinado }) }
    })
    const active = seudos.filter(seudo => (latest.get(seudo) as CopiaAbierta).dia > desde30)
    const scores = active.map(seudo => (latest.get(seudo) as CopiaAbierta).puntaje)
    latestScores.push(...scores)
    // The change: whoever has a score from 30 days ago or before is compared with their own score today.
    const pairs = active.flatMap(seudo => {
      const before = (byPerson.get(seudo) as CopiaAbierta[]).filter(row => row.dia <= desde30)

      return before.length === 0 ? [] : [{ before: latestOf(before).puntaje, now: (latest.get(seudo) as CopiaAbierta).puntaje }]
    })
    const nowMean = mean(pairs.map(pair => pair.now))
    const beforeMean = mean(pairs.map(pair => pair.before))
    const days = [...new Set(rows.filter(row => row.dia > desde30 && row.dia <= hoy).map(row => row.dia))].sort()
    const serie: PuntoDia[] = days.map(dia => {
      const of = rows.filter(row => row.dia === dia)

      // 0.8.0: the scale of the day (from the envelope's version); the newest of the rows when they differ.
      const escalas = [...new Set(of.flatMap(row => (row.escala === undefined ? [] : [row.escala])))]
      const escala = escalas.includes(SCALE_VERSION) ? SCALE_VERSION : escalas[0]

      return { dia, media: Math.round((mean(of.map(row => row.puntaje)) as number) * 10) / 10, categorias: meanCategories(of), ...(escala === undefined ? {} : { escala }) }
    })
    const levelRows = active.map(seudo => latest.get(seudo) as CopiaAbierta)
    const ids = new Set(levelRows.flatMap(row => Object.keys(row.niveles)))
    const niveles: Record<string, number> = {}
    for (const metric of ids) niveles[metric] = mean(levelRows.flatMap(row => (row.niveles[metric] === undefined ? [] : [row.niveles[metric] as number]))) as number
    const org = [...rows].sort((a, b) => (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0)).map(row => row.org).filter(name => name !== '').pop()
    const linea = mediaDe(personas.flatMap(person => (person.activa && person.historia !== undefined ? [person.historia] : [])))
    organizaciones.push({
      ...(linea === null || linea.d.length < 2 ? {} : { historia: linea }),
      id,
      // 0.10: the rows of every `anonimo` organization come with no company (id ''): they group under «Anónimas».
      org: id === '' ? t().global.anonimas : (org ?? id),
      activos: active.length,
      media: mean(scores),
      mediana: median(scores),
      mejor: scores.length === 0 ? null : Math.max(...scores),
      real: mean(levelRows.flatMap(row => (row.potencial === null || row.potencial === undefined ? [] : [row.potencial.puntaje]))),
      cambio: nowMean === null || beforeMean === null ? null : nowMean - beforeMean,
      serie,
      distribucion: LEVELS.map(nivel => ({ nivel, n: levelRows.filter(row => levelName(row.puntaje) === nivel).length })),
      categorias: active.length === 0 ? emptyCategories() : meanCategories(levelRows),
      niveles,
      personas,
    })
  }
  organizaciones.sort((a, b) => (a.org < b.org ? -1 : a.org > b.org ? 1 : 0))

  return {
    organizaciones,
    totales: { organizaciones: organizaciones.length, personas: latestScores.length, media: mean(latestScores), mediana: median(latestScores) },
    histograma: histograma(latestScores),
    omitidas,
  }
}

// The latest copies and the older ones (0017), each row once.
export const juntaFilas = (nuevas: readonly FilaGlobal[], viejas: readonly FilaGlobal[]): FilaGlobal[] => {
  const vistas = new Set(nuevas.map(fila => fila.copia_100x))

  return [...nuevas, ...viejas.filter(fila => !vistas.has(fila.copia_100x))]
}

// One call: the rows of the server, 100x's private key and today's day → everything the tab draws.
export const construyeGlobal = (respuesta: RespuestaGlobal, privada: Uint8Array, hoy: string, memo?: Memo): Global => {
  const { copias, omitidas } = abreFilas(privada, Array.isArray(respuesta.filas) ? respuesta.filas : [], memo)

  return calculaGlobal(copias, hoy, omitidas)
}
