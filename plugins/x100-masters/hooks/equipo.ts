// The company's ranking, rebuilt on the computer from sealed rows (0.7.0). The server no longer reads scores, so what
// `x100_masters_equipo` used to compute (people ordered, mean and «master» per metric and per category) is computed here
// the same way: deploy/sql/0008_x100_masters_areas.sql is the reference. Pure: no `$`, no clock.
import type { Category, Consumo, Team, TeamPerson, TeamTalent, AreasPayload } from '../types'
import { normalizaNombre } from './nombre'
import { deDias, parseHistoria, puntoDe } from './historia'
import type { Historia, Medido, Punto } from './historia'
import { abre } from './cripto'
import type { Llave } from './cripto'
import { AREAS_RUBRIC_VERSION } from './areas-rubric'
import { CATEGORIES, levelName } from './rubric'
import { HERRAMIENTA, aadDe } from './sobres'
import type { CifradoAdmin, Combinado } from './sobres'

// A row of `x100_masters_equipo2`.
export type FilaEquipo = { persona: string; yo?: boolean; herramienta?: string; dia: string; enviado?: string; cifrado: string; cifrado_admin?: string | null }
export type RespuestaEquipo = { empresa?: string | null; empresa_id?: string | null; admin?: boolean; corte?: string; filas?: FilaEquipo[]; combinado?: string | null; ve_100x?: string; combina?: boolean }

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const num = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null)

const categoriesOf = (value: unknown): Record<Category, number | null> =>
  Object.fromEntries(CATEGORIES.map(category => [category, num(isObject(value) ? value[category] : null)])) as Record<Category, number | null>

const parse = (text: string | null): Record<string, unknown> | null => {
  if (text === null) return null
  try {
    const found: unknown = JSON.parse(text)
    return isObject(found) ? found : null
  } catch {
    return null
  }
}

// 0.8 (M1): everything opened is checked field by field before the portal draws it. A colleague with the company key could seal
// a row with HTML where a number goes; only numbers, booleans and plain strings of the expected shape survive.
const str = (value: unknown, max = 200): string | null => (typeof value === 'string' ? value.slice(0, max) : null)
const strings = (value: unknown, max = 16): string[] => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').slice(0, max).map(item => item.slice(0, 80)) : [])
const numbers = (value: unknown): Record<string, number> => {
  const out: Record<string, number> = {}
  if (isObject(value)) for (const [id, n] of Object.entries(value)) if (num(n) !== null) out[id.slice(0, 80)] = n as number
  return out
}
const pairs = (value: unknown): Record<string, [number, number]> => {
  const out: Record<string, [number, number]> = {}
  if (isObject(value)) for (const [id, pair] of Object.entries(value)) if (Array.isArray(pair) && num(pair[0]) !== null && num(pair[1]) !== null) out[id.slice(0, 80)] = [pair[0] as number, pair[1] as number]
  return out
}
const potencialOf = (value: unknown): TeamPerson['potencial'] => {
  if (!isObject(value)) return null
  const out: NonNullable<TeamPerson['potencial']> = { categorias: categoriesOf(value.categorias) }
  if (num(value.puntaje) !== null) out.puntaje = value.puntaje as number
  if (str(value.nivel) !== null) out.nivel = str(value.nivel) as string
  if (num(value.confianza) !== null) out.confianza = value.confianza as number
  if (typeof value.crack === 'boolean') out.crack = value.crack
  return out
}
const talentoOf = (value: unknown): TeamTalent | null => (isObject(value) ? { listo: value.listo === true, par: str(value.par, 120), top: strings(value.top, 11), puntajes: numbers(value.puntajes) } : null)
const consumoOf = (value: unknown): Consumo | null =>
  isObject(value) ? { entrada: num(value.entrada) ?? 0, salida: num(value.salida) ?? 0, cache_leida: num(value.cache_leida) ?? 0, cache_escrita: num(value.cache_escrita) ?? 0, llamadas: num(value.llamadas) ?? 0, dias: num(value.dias) ?? 0 } : null
const PERFILES = ['especialista', 'generalista', 'en formación'] as const
const areasOf = (value: unknown): AreasPayload | null => {
  if (!isObject(value)) return null
  const perfil = PERFILES.find(item => item === value.perfil) ?? 'en formación'
  return { v: str(value.v, 32) ?? '', listo: value.listo === true, perfil, fuertes: strings(value.fuertes, 64), a: pairs(value.a), s: pairs(value.s), frases: num(value.frases) ?? 0 }
}

// One opened row → the person the portal draws. Null when the content is not a ranking row.
const personOf = (fila: FilaEquipo, cifrado: Record<string, unknown>, admin: Record<string, unknown> | null): TeamPerson | null => {
  const puntaje = num(cifrado.puntaje)
  if (typeof cifrado.nombre !== 'string' || puntaje === null) return null
  const metricas: Record<string, [number | null, number | null]> = {}
  for (const metric of Array.isArray(cifrado.metricas) ? cifrado.metricas : []) {
    if (!isObject(metric) || typeof metric.id !== 'string') continue
    const nivel = num(metric.nivel)
    // As in the SQL: a metric with no level is left out, and its real level falls back to the current one.
    if (nivel !== null) metricas[metric.id.slice(0, 80)] = [nivel, num(metric.potencial) ?? nivel]
  }
  const potencial = potencialOf(cifrado.potencial)
  const merged = isObject(cifrado.combinado) && num(cifrado.combinado.puntaje) !== null
  const person: TeamPerson = {
    nombre: normalizaNombre(cifrado.nombre).slice(0, 60),
    puntaje,
    nivel: str(cifrado.nivel, 80) ?? levelName(puntaje),
    categorias: categoriesOf(cifrado.categorias),
    potencial,
    dias: num(cifrado.dias) ?? 0,
    ...(/^\d{4}-\d{2}-\d{2}/.test(String(fila.dia ?? '')) ? { dia: String(fila.dia).slice(0, 10) } : {}),
    yo: fila.yo === true,
    metricas,
    licencia: str(cifrado.licencia, 40),
    talento: talentoOf(cifrado.talento),
    areas: areasOf(cifrado.areas),
  }
  const historia = parseHistoria(cifrado.historia)
  if (historia !== null) person.historia = historia
  if (merged) {
    const found = cifrado.combinado as Record<string, unknown>
    person.combinado = { puntaje: found.puntaje as number, nivel: str(found.nivel, 80) ?? undefined, categorias: categoriesOf(found.categorias), cuentas: num(found.cuentas) ?? 2, ...(num(found.real) === null ? {} : { real: num(found.real) as number }) }
  }
  if (admin !== null) {
    const given = admin as Partial<CifradoAdmin>
    person.resumen = typeof given.resumen === 'string' ? given.resumen : null
    person.consumo = consumoOf(given.consumo)
    person.recomendaciones = (Array.isArray(given.recomendaciones) ? given.recomendaciones : []).flatMap(rec => (isObject(rec) && typeof rec.texto === 'string' ? [{ categoria: String(rec.categoria) as Category, texto: rec.texto }] : []))
  }

  return person
}

// The score a person is ordered by: the combined profile when there is one, else the real level, else today's.
const orderKey = (person: TeamPerson) => person.combinado?.real ?? person.combinado?.puntaje ?? person.potencial?.puntaje ?? person.puntaje
const realCategory = (person: TeamPerson, category: Category) => person.potencial?.categorias?.[category] ?? person.categorias[category] ?? null

// mean per metric (one decimal) and per category (integer), «master» = the person with the highest real level.
export const calculaMedias = (personas: readonly TeamPerson[]): Pick<Team, 'metricas' | 'categorias'> => {
  const metricas: Team['metricas'] = {}
  const ids = new Set(personas.flatMap(person => Object.keys(person.metricas ?? {})))
  for (const id of ids) {
    const rows = personas.flatMap(person => {
      const pair = person.metricas?.[id]
      return pair === undefined || pair[0] === null ? [] : [{ nombre: person.nombre, nivel: pair[0], potencial: pair[1] ?? pair[0] }]
    })
    if (rows.length === 0) continue
    const sum = rows.reduce((total, row) => total + row.nivel, 0)
    const top = [...rows].sort((a, b) => b.potencial - a.potencial || b.nivel - a.nivel)[0]
    metricas[id] = { media: Math.round((sum * 10) / rows.length) / 10, master: top?.nombre ?? null, master_nivel: top?.potencial ?? null }
  }
  const categorias = {} as Team['categorias']
  for (const category of CATEGORIES) {
    // The same population as the SQL: whoever has a current score in the category.
    const rows = personas.filter(person => person.categorias[category] !== null && person.categorias[category] !== undefined)
    if (rows.length === 0) continue
    const sum = rows.reduce((total, person) => total + (person.categorias[category] as number), 0)
    const ranked = [...rows].sort((a, b) => (realCategory(b, category) ?? -Infinity) - (realCategory(a, category) ?? -Infinity))
    categorias[category] = { media: Math.round(sum / rows.length), master: ranked[0]?.nombre ?? null, master_nivel: realCategory(ranked[0] as TeamPerson, category) }
  }

  return { metricas, categorias }
}

// 0.11: a row of an install with no history (a cloud container of Claude Code: empty store, sent 0 points over 0 days until 0.10.3). It says
// nothing about the person: it is not drawn and weighs nothing. A past day resent (`armaSobrePasado`) has no days but it has a score.
const sinHistoria = (person: TeamPerson) => person.puntaje === 0 && person.dias === 0

// 0.11: the caller's own row, as this computer has it now: the server's one is as old as the last send, or came from another install with
// less history. Only when this computer knows at least as many days of use. The order and the means follow.
export const conLocal = (team: Team, local: Pick<TeamPerson, 'nombre' | 'puntaje' | 'nivel' | 'categorias' | 'potencial' | 'dias' | 'dia' | 'metricas' | 'historia'> & { combinado?: TeamPerson['combinado'] }): Team => {
  const own = team.personas.find(person => person.yo)
  if (local.dias === 0 || (own !== undefined && own.dias > local.dias)) return team
  const { combinado: _viejo, ...base } = own ?? { yo: true }
  const mine: TeamPerson = { ...base, ...local, nombre: own?.nombre ?? normalizaNombre(local.nombre), yo: true }
  if (mine.combinado === undefined || mine.combinado === null) delete mine.combinado
  const personas = [...team.personas.filter(person => !person.yo), mine].sort((a, b) => orderKey(b) - orderKey(a) || b.puntaje - a.puntaje)
  const { estado: _estado, ...rest } = team

  return { ...rest, personas, ...calculaMedias(personas) }
}

// 0.12: the answer of `x100_masters_pasado` (0017) → what each person's envelopes said, week by week. Areas read with another rubric are left out.
export const pasadoDe = (respuesta: Pick<RespuestaEquipo, 'empresa_id' | 'filas'>, llaves: readonly Llave[]): Record<string, Historia> => {
  const dias: Record<string, Record<string, Punto>> = {}
  for (const fila of Array.isArray(respuesta.filas) ? respuesta.filas : []) {
    const dia = String(fila.dia ?? '').slice(0, 10)
    const cifrado = typeof fila.cifrado === 'string' ? parse(abre(llaves, aadDe(respuesta.empresa_id ?? '', fila.persona, fila.herramienta ?? HERRAMIENTA, dia, 'cifrado'), fila.cifrado)) : null
    const p = cifrado === null ? null : personOf(fila, cifrado, null)
    if (p === null || (p.puntaje === 0 && p.potencial === null)) continue
    const talento = p.talento?.listo === true && Object.keys(p.talento.puntajes).length > 0 ? { ready: true, scores: p.talento.puntajes, top: p.talento.top.map(id => ({ id })) } : null
    const areas = p.areas?.v.startsWith(`${AREAS_RUBRIC_VERSION}.`) === true ? p.areas : null
    const punto = puntoDe({ score: p.puntaje, categories: p.categorias, metrics: Object.entries(p.metricas ?? {}).map(([id, [level, potential]]) => ({ id, level, potential })), potential: typeof p.potencial?.puntaje === 'number' ? { score: p.potencial.puntaje, categories: p.potencial.categorias } : null } as unknown as Medido, talento as unknown as Parameters<typeof puntoDe>[1], areas)
    const suyos = (dias[fila.persona] ??= {})
    suyos[dia] = { ...(suyos[dia] ?? {}), ...punto }
  }

  return Object.fromEntries(Object.entries(dias).map(([persona, suyos]) => [persona, deDias(suyos)]))
}

// `propia`: the day and the days of use of the caller's own row on the server, whatever is drawn.
export type Equipo = { team: Team; abiertas: number; omitidas: number; propia: { dia: string; dias: number; areas?: true } | null }

// Opens every row with the company key (the current one, then the previous one during a rotation) and builds the Team.
// `propio`: the combined profile of the caller, already opened (design section 6).
// A row that does not open — another key, another row's envelope, a corrupt one — is ignored and counted.
export const construyeEquipo = (respuesta: RespuestaEquipo, llaves: readonly Llave[], propio: Combinado | null = null): Equipo => {
  const empresaId = respuesta.empresa_id ?? ''
  const admin = respuesta.admin === true
  const latest = new Map<string, { fila: FilaEquipo; persona: TeamPerson }>()
  let omitidas = 0
  const filas = Array.isArray(respuesta.filas) ? respuesta.filas : []
  for (const fila of filas) {
    const herramienta = fila.herramienta ?? HERRAMIENTA
    const dia = String(fila.dia ?? '').slice(0, 10)
    const aad = (campo: string) => aadDe(empresaId, fila.persona, herramienta, dia, campo)
    const text = typeof fila.cifrado === 'string' ? abre(llaves, aad('cifrado'), fila.cifrado) : null
    const cifrado = parse(text)
    const extra = admin && typeof fila.cifrado_admin === 'string' ? parse(abre(llaves, aad('admin'), fila.cifrado_admin)) : null
    const person = cifrado === null ? null : personOf(fila, cifrado, extra)
    if (person !== null) person.id = fila.persona
    if (person === null) {
      omitidas += 1
      continue
    }
    // The caller's own row carries the combined profile the server just handed over, fresher than the one sealed in it.
    if (propio !== null && person.yo) person.combinado = { puntaje: propio.puntaje, nivel: propio.nivel, categorias: propio.categorias, cuentas: propio.cuentas }
    // One row per person: the most recent day, then the most recent send (a person with two tools keeps the newer).
    // 0.8: the server keeps only the day of the send; the real instant comes sealed inside the row when the sender is 0.8+.
    const enviado = typeof cifrado?.enviado === 'string' ? cifrado.enviado : (fila.enviado ?? '')
    const known = latest.get(fila.persona)
    if (known === undefined || `${dia}|${enviado}` > `${known.fila.dia.slice(0, 10)}|${known.fila.enviado ?? ''}`) latest.set(fila.persona, { fila: { ...fila, dia, enviado }, persona: person })
  }
  const personas = [...latest.values()].map(item => item.persona).filter(person => !sinHistoria(person)).sort((a, b) => orderKey(b) - orderKey(a) || b.puntaje - a.puntaje)
  const empresa = respuesta.empresa ?? undefined
  const team: Team = {
    ...(empresa === undefined ? {} : { empresa, ranking: `Ranking ${empresa}` }),
    admin,
    corte: respuesta.corte ?? '',
    personas,
    ...calculaMedias(personas),
    ...(omitidas > 0 ? { omitidas } : {}),
    ...(filas.length > 0 && latest.size === 0 ? { estado: 'no-coincide' as const } : {}),
  }

  const mia = [...latest.values()].find(item => item.persona.yo)

  return { team, abiertas: personas.length, omitidas, propia: mia === undefined ? null : { dia: mia.fila.dia, dias: mia.persona.dias, ...(mia.persona.areas?.listo === true ? { areas: true as const } : {}) } }
}
