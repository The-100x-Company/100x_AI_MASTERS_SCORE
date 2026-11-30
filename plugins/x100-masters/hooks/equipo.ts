// The company's ranking, rebuilt on the computer from sealed rows (0.7.0). The server no longer reads scores, so what
// `x100_masters_equipo` used to compute (people ordered, mean and «master» per metric and per category) is computed here
// the same way: deploy/sql/0008_x100_masters_areas.sql is the reference. Pure: no `$`, no clock.
import type { Category, Consumo, Team, TeamPerson, TeamTalent, AreasPayload } from '../types'
import { abre } from './cripto'
import type { Llave } from './cripto'
import { CATEGORIES, levelName } from './rubric'
import { HERRAMIENTA, aadDe } from './sobres'
import type { CifradoAdmin, Combinado } from './sobres'

// A row of `x100_masters_equipo2`.
export type FilaEquipo = { persona: string; yo?: boolean; herramienta?: string; dia: string; enviado?: string; cifrado: string; cifrado_admin?: string | null }
export type RespuestaEquipo = { empresa?: string | null; empresa_id?: string | null; admin?: boolean; corte?: string; filas?: FilaEquipo[]; combinado?: string | null }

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

// One opened row → the person the portal draws. Null when the content is not a ranking row.
const personOf = (fila: FilaEquipo, cifrado: Record<string, unknown>, admin: Record<string, unknown> | null): TeamPerson | null => {
  const puntaje = num(cifrado.puntaje)
  if (typeof cifrado.nombre !== 'string' || puntaje === null) return null
  const metricas: Record<string, [number | null, number | null]> = {}
  for (const metric of Array.isArray(cifrado.metricas) ? cifrado.metricas : []) {
    if (!isObject(metric) || typeof metric.id !== 'string') continue
    const nivel = num(metric.nivel)
    // As in the SQL: a metric with no level is left out, and its real level falls back to the current one.
    if (nivel !== null) metricas[metric.id] = [nivel, num(metric.potencial) ?? nivel]
  }
  const potencial = isObject(cifrado.potencial) ? (cifrado.potencial as NonNullable<TeamPerson['potencial']>) : null
  const merged = isObject(cifrado.combinado) && num(cifrado.combinado.puntaje) !== null
  const person: TeamPerson = {
    nombre: cifrado.nombre.slice(0, 60),
    puntaje,
    nivel: typeof cifrado.nivel === 'string' ? cifrado.nivel : levelName(puntaje),
    categorias: categoriesOf(cifrado.categorias),
    potencial,
    dias: num(cifrado.dias) ?? 0,
    yo: fila.yo === true,
    metricas,
    licencia: typeof cifrado.licencia === 'string' ? cifrado.licencia : null,
    talento: isObject(cifrado.talento) ? (cifrado.talento as unknown as TeamTalent) : null,
    areas: isObject(cifrado.areas) ? (cifrado.areas as unknown as AreasPayload) : null,
  }
  if (merged) {
    const found = cifrado.combinado as Record<string, unknown>
    person.combinado = { puntaje: found.puntaje as number, nivel: typeof found.nivel === 'string' ? found.nivel : undefined, categorias: categoriesOf(found.categorias), cuentas: num(found.cuentas) ?? 2 }
  }
  if (admin !== null) {
    const given = admin as Partial<CifradoAdmin>
    person.resumen = typeof given.resumen === 'string' ? given.resumen : null
    person.consumo = isObject(given.consumo) ? (given.consumo as unknown as Consumo) : null
    person.recomendaciones = (Array.isArray(given.recomendaciones) ? given.recomendaciones : []).flatMap(rec => (isObject(rec) && typeof rec.texto === 'string' ? [{ categoria: String(rec.categoria) as Category, texto: rec.texto }] : []))
  }

  return person
}

// The score a person is ordered by: the combined profile when there is one, else the real level, else today's.
const orderKey = (person: TeamPerson) => person.combinado?.puntaje ?? person.potencial?.puntaje ?? person.puntaje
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

export type Equipo = { team: Team; abiertas: number; omitidas: number }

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
    if (person === null) {
      omitidas += 1
      continue
    }
    // The caller's own row carries the combined profile the server just handed over, fresher than the one sealed in it.
    if (propio !== null && person.yo) person.combinado = { puntaje: propio.puntaje, nivel: propio.nivel, categorias: propio.categorias, cuentas: propio.cuentas }
    // One row per person: the most recent day, then the most recent send (a person with two tools keeps the newer).
    const known = latest.get(fila.persona)
    if (known === undefined || `${dia}|${fila.enviado ?? ''}` > `${known.fila.dia.slice(0, 10)}|${known.fila.enviado ?? ''}`) latest.set(fila.persona, { fila: { ...fila, dia }, persona: person })
  }
  const personas = [...latest.values()].map(item => item.persona).sort((a, b) => orderKey(b) - orderKey(a) || b.puntaje - a.puntaje)
  const empresa = respuesta.empresa ?? undefined
  const team: Team = {
    ...(empresa === undefined ? {} : { empresa, ranking: `Ranking ${empresa}` }),
    admin,
    corte: respuesta.corte ?? '',
    personas,
    ...calculaMedias(personas),
    ...(omitidas > 0 ? { omitidas } : {}),
    ...(filas.length > 0 && personas.length === 0 ? { estado: 'no-coincide' as const } : {}),
  }

  return { team, abiertas: personas.length, omitidas }
}
