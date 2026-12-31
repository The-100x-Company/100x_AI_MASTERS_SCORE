// 0.12 (Tomás, 2026-12-30): every figure of the score over time, from the first day on record. The computer keeps its own history (a point per
// day for 60 days, one per week before that, never deleted) and sends a short one sealed inside the daily envelope: the server learns nothing
// new and needs no change. Pure: no `$`, no clock.
//
// A history is written by columns: `d` = the days; `s` = one string per figure with two base-36 characters per day («--» = no figure).
// Keys: n = today's score, r = real level; c:/C: = a category (today / real, 0-100); m:/M: = a dimension (level × 10); t: = an archetype; o:/e: = an area's
// Ocupación / Expertise; O:/E: = a subarea's; a = the DNA (its two archetypes); i = Impacto. `x` = days on which the scoring scale changed.
import type { AreasPayload, MastersProfile } from '../types'
import { AREAS, SUBAREAS, areasPayload } from './areas'
import type { AreasStore } from './areas'
import { ALL_METRICS, CATEGORIES } from './rubric'
import { KEEP_DAYS, SCALE_VERSION, buildProfile, dayKey, remember } from './score'
import type { DayText, RealMemory, Todo, Usage } from './score'
import { ARCHETYPES } from './talent'
import { talentProfile } from './talent-score'
import type { TalentProfile, TalentStore } from './talent-score'

export type Historia = { v: string; d: string[]; s: Record<string, string>; x?: string[] }
export type Punto = Record<string, number>
const DAY = 86_400_000
// Points of the history that travels: enough to draw a line, small enough for every envelope.
export const PUNTOS_SOBRE = 24
const TOPE = 700
const CLAVE = /^(?:[nrai]|[cCmMtoeOE]:[a-z0-9_]{1,32})$/
const DIA = /^\d{4}-\d{2}-\d{2}$/

export const historiaVacia = (): Historia => ({ v: SCALE_VERSION, d: [], s: {} })
const cifra = (n: number | undefined): string => (n === undefined || !Number.isFinite(n) ? '--' : Math.max(0, Math.min(1295, Math.round(n))).toString(36).padStart(2, '0'))

// The page gets these two functions' own text (HISTORIA_JS): no outer name, no helper.
export function serieDe(h: { d: string[]; s: Record<string, string> } | null | undefined, clave: string): (number | null)[] {
  const raw = h && Object.prototype.hasOwnProperty.call(h.s, clave) ? h.s[clave] : ''
  const div = clave.charAt(1) === ':' && clave.charAt(0).toLowerCase() === 'm' ? 10 : 1
  return ((h && h.d) || []).map((_, i) => {
    const par = (raw || '').slice(i * 2, i * 2 + 2)
    return par.length < 2 || par === '--' ? null : parseInt(par, 36) / div
  })
}
// The last figure known on a day; null before the first one.
export function enDia(dias: string[], serie: (number | null)[], dia: string): number | null {
  let out: number | null = null
  for (let i = 0; i < dias.length && (dias[i] as string) <= dia; i++) if (serie[i] !== null && serie[i] !== undefined) out = serie[i] as number
  return out
}
export const HISTORIA_JS = `const serieDe = ${serieDe.toString()}
const enDia = ${enDia.toString()}`

const elige = (h: Historia, indices: readonly number[]): Historia => {
  const s: Record<string, string> = {}
  for (const [clave, raw] of Object.entries(h.s)) {
    const corta = indices.map(i => raw.slice(i * 2, i * 2 + 2) || '--').join('')
    if (/[^-]/.test(corta)) s[clave] = corta
  }

  return { v: h.v, d: indices.map(i => h.d[i] as string), s, ...(h.x === undefined || h.x.length === 0 ? {} : { x: h.x }) }
}

// The week of a day (its Monday's number since 1970-01-05).
const semana = (dia: string) => Math.floor((Date.parse(`${dia}T12:00:00Z`) / DAY - 4) / 7)

// Writes the point of a day (again, if it was there), then leaves one point per week before the last 60 days.
export const agrega = (h: Historia, dia: string, punto: Punto): Historia => {
  const cambia = h.v !== SCALE_VERSION && h.d.length > 0
  const at = h.d.indexOf(dia)
  const d = at >= 0 ? h.d : [...h.d, dia]
  const pos = at >= 0 ? at : d.length - 1
  const s: Record<string, string> = {}
  for (const clave of new Set([...Object.keys(h.s), ...Object.keys(punto)])) {
    const raw = (h.s[clave] ?? '').padEnd(d.length * 2, '-')
    s[clave] = raw.slice(0, pos * 2) + cifra(punto[clave]) + raw.slice(pos * 2 + 2)
  }
  const next: Historia = { v: SCALE_VERSION, d, s, ...(cambia ? { x: [...(h.x ?? []), dia].slice(-10) } : h.x === undefined ? {} : { x: h.x }) }
  const orden = d.map((_, i) => i).sort((a, b) => ((d[a] as string) < (d[b] as string) ? -1 : 1))
  const corte = dayKey(Date.parse(`${d[orden[orden.length - 1] as number]}T12:00:00Z`) - KEEP_DAYS * DAY)
  // The first day on record always stays: it is where the evolution starts.
  const deja = orden.filter((i, k) => {
    const este = d[i] as string
    const sigue = d[orden[k + 1] as number]

    return k === 0 || este >= corte || sigue === undefined || semana(sigue) !== semana(este)
  })

  return elige(next, deja.slice(-TOPE))
}

// At most `max` points, spread over the time covered; the first and the last always stay.
export const aclara = (h: Historia, max = PUNTOS_SOBRE): Historia => {
  if (h.d.length <= max) return h
  const ms = h.d.map(dia => Date.parse(`${dia}T12:00:00Z`))
  const desde = ms[0] as number
  const largo = (ms[ms.length - 1] as number) - desde
  const usados = new Set<number>()
  for (let k = 0; k < max; k++) {
    const meta = desde + (largo * k) / (max - 1)
    let mejor = 0
    ms.forEach((m, i) => { if (Math.abs(m - meta) < Math.abs((ms[mejor] as number) - meta)) mejor = i })
    usados.add(mejor)
  }

  return elige(h, [...usados].sort((a, b) => a - b))
}

// Only the scores 100x's copy already carries every day: never dimensions, areas nor DNA.
export const soloPuntajes = (h: Historia): Historia => ({ ...h, s: Object.fromEntries(Object.entries(h.s).filter(([clave]) => /^(?:[nr]|c:)/.test(clave))) })

// Opened from another person's envelope: data from outside, checked before anything draws it.
export const parseHistoria = (raw: unknown): Historia | null => {
  if (typeof raw !== 'object' || raw === null) return null
  const { v, d, s, x } = raw as Record<string, unknown>
  if (!Array.isArray(d) || d.length === 0 || d.length > 120 || typeof s !== 'object' || s === null || Array.isArray(s)) return null
  const dias = d as unknown[]
  if (!dias.every((dia, i): dia is string => typeof dia === 'string' && DIA.test(dia) && (i === 0 || dia > (dias[i - 1] as string)))) return null
  const series: Record<string, string> = {}
  for (const [clave, serie] of Object.entries(s as Record<string, unknown>).slice(0, 400)) if (CLAVE.test(clave) && typeof serie === 'string' && serie.length === dias.length * 2 && /^(?:[0-9a-z]{2}|--)+$/.test(serie)) series[clave] = serie

  return { v: typeof v === 'string' ? v.slice(0, 8) : '', d: dias as string[], s: series, ...(Array.isArray(x) ? { x: (x as unknown[]).filter((dia): dia is string => typeof dia === 'string' && DIA.test(dia)).slice(0, 10) } : {}) }
}

const ORDEN: string[] = ARCHETYPES.map(item => item.id)
// The DNA as one number: its two archetypes, in catalog order, one each time it is the same pair. `adnDe` undoes it.
export const claveAdn = (top: readonly string[]): number | undefined => {
  const [a, b] = top.slice(0, 2).map(id => ORDEN.indexOf(id)).sort((x, y) => x - y)
  if (a === undefined || a < 0) return undefined

  return a * ORDEN.length + (b ?? a)
}

export type Medido = Pick<MastersProfile, 'score' | 'categories' | 'metrics' | 'potential'>
export const puntoDe = (built: Medido, talento: Pick<TalentProfile, 'ready' | 'scores' | 'top'> | null, areas: AreasPayload | null, impacto: number | null = null): Punto => {
  const p: Punto = { n: built.score }
  if (built.potential !== null) p.r = built.potential.score
  for (const category of CATEGORIES) {
    const hoy = built.categories[category]
    const real = built.potential?.categories[category] ?? null
    if (hoy !== null) p[`c:${category}`] = hoy
    if (real !== null) p[`C:${category}`] = real
  }
  for (const metric of ALL_METRICS) {
    const found = built.metrics.find(item => item.id === metric.id)
    if (typeof found?.level === 'number') p[`m:${metric.id}`] = found.level * 10
    if (typeof found?.potential === 'number') p[`M:${metric.id}`] = found.potential * 10
  }
  if (talento !== null && talento.ready) {
    for (const item of ARCHETYPES) p[`t:${item.id}`] = talento.scores[item.id]
    const adn = claveAdn(talento.top.map(item => item.id))
    if (adn !== undefined) p.a = adn
  }
  if (areas !== null && areas.listo) {
    // All zeros is an install that has read nothing yet (or lost what it had), not work or knowledge that went away: no point, and the line keeps its last figure.
    const hay = (k: 0 | 1) => AREAS.some(area => (areas.a[area.id]?.[k] ?? 0) > 0)
    const conO = hay(0)
    const conE = hay(1)
    for (const area of AREAS) {
      const par = areas.a[area.id]
      if (par === undefined) continue
      if (conO) p[`o:${area.id}`] = par[0]
      if (conE) p[`e:${area.id}`] = par[1]
    }
    for (const sub of SUBAREAS) {
      const par = areas.s[sub.id]
      if (par === undefined) continue
      if (conO) p[`O:${sub.id}`] = par[0]
      if (conE) p[`E:${sub.id}`] = par[1]
    }
  }
  if (impacto !== null) p.i = impacto

  return p
}

// The days before this version, read again from what the computer still has: 60 days of use and readings, 90 of DNA and Ocupación. Expertise adds
// up with no dates, so its line starts with this version. Each day is closed as it was: nothing later weighs in it.
export const reconstruye = (usage: Usage, dayText: DayText, talento: TalentStore, areas: AreasStore, now: number, todo: Todo | null = null, recuerdo: RealMemory = {}): Historia => {
  const hasta = <T,>(r: Record<string, T>, dia: string) => Object.fromEntries(Object.entries(r).filter(([k]) => k <= dia))
  const hoy = dayKey(now)
  const visto = todo?.uso ?? usage
  // A day is read over the 30 days before it. If the use kept here begins at the 60-day limit, what came before it is gone and the first
  // days would look low: the line starts on the first day with its 30 days whole. Who began later has everything, from their first day.
  const limite = now - KEEP_DAYS * DAY
  const primero = Object.keys(visto).filter(dia => (visto[dia]?.prompts ?? 0) > 0).sort()[0]
  const desde = primero !== undefined && primero <= dayKey(limite + 3 * DAY) ? dayKey(limite + 30 * DAY) : dayKey(limite)
  // What the computer remembered as reached before each day (180 days): the real level of a day never counts something reached later.
  let memoria: RealMemory = {}
  let h = historiaVacia()
  for (const dia of Object.keys(visto).sort()) {
    if (dia < desde || dia >= hoy || (visto[dia]?.prompts ?? 0) <= 0) continue
    // 23:59:59 of that day in Mexico City (UTC-6).
    const cierre = Date.parse(`${dia}T00:00:00Z`) + 6 * 3_600_000 + DAY - 1
    const built = buildProfile('', hasta(usage, dia), hasta(dayText, dia), {}, [], '', cierre, { ...hasta(recuerdo, dia), ...memoria }, todo === null ? null : { uso: hasta(todo.uso, dia), texto: hasta(todo.texto, dia) })
    memoria = remember(memoria, cierre, built.realToday)
    const punto = puntoDe(built, talentProfile({ days: hasta(talento.days, dia), evidence: {} }), areasPayload({ ...areas, occ: hasta(areas.occ ?? {}, dia) }, cierre))
    for (const clave of Object.keys(punto)) if (/^[eE]:/.test(clave)) delete punto[clave]
    h = agrega(h, dia, punto)
  }

  return h
}

// Many days at once, oldest first (one per day): what `agrega` does day by day.
export const deDias = (puntos: Record<string, Punto>): Historia => {
  const d = Object.keys(puntos).sort().slice(-TOPE)
  const claves = new Set(d.flatMap(dia => Object.keys(puntos[dia] as Punto)))

  return { v: SCALE_VERSION, d, s: Object.fromEntries([...claves].map(clave => [clave, d.map(dia => cifra((puntos[dia] as Punto)[clave])).join('')])) }
}

// Several people as one line: the mean, on each day, of the last figure known of everyone who already had one, from the day half of them had it.
export const mediaDe = (historias: readonly Historia[], max = PUNTOS_SOBRE): Historia | null => {
  const dias = [...new Set(historias.flatMap(h => h.d))].sort()
  if (dias.length === 0) return null
  const eje = aclara({ v: SCALE_VERSION, d: dias, s: { n: '00'.repeat(dias.length) } }, max).d
  const claves = [...new Set(historias.flatMap(h => Object.keys(h.s)))].filter(clave => clave !== 'a')
  const s: Record<string, string> = {}
  // On each day of the axis, how many of a person's days had already come.
  const pasos = historias.map(h => { let k = 0; return eje.map(dia => { while (k < h.d.length && (h.d[k] as string) <= dia) k++; return k }) })
  for (const clave of claves) {
    const series = historias.map((h, i) => {
      const v = serieDe(h, clave)
      let ultimo: number | null = null
      let k = 0
      return (pasos[i] as number[]).map(n => { for (; k < n; k++) ultimo = v[k] ?? ultimo; return ultimo })
    })
    const por = clave.charAt(1) === ':' && /^m/i.test(clave) ? 10 : 1
    const pleno = series.filter(item => item[item.length - 1] !== null).length / 2
    s[clave] = eje
      .map((_, at) => {
        const vals = series.map(item => item[at] ?? null).filter((v): v is number => v !== null)

        return vals.length === 0 || vals.length < pleno ? '--' : cifra((vals.reduce((a, b) => a + b, 0) / vals.length) * por)
      })
      .join('')
  }

  return { v: SCALE_VERSION, d: eje, s }
}

// The points of a history, day by day, as they are kept (dimensions × 10).
export const puntosDe = (h: Historia): Record<string, Punto> => {
  const out: Record<string, Punto> = Object.fromEntries(h.d.map(dia => [dia, {}]))
  for (const [clave, raw] of Object.entries(h.s)) h.d.forEach((dia, i) => { const par = raw.slice(i * 2, i * 2 + 2); if (par !== '--' && par.length === 2) (out[dia] as Punto)[clave] = Number.parseInt(par, 36) })

  return out
}
// Puts read-again days into a history. `pisa`: they replace what was there (the person just added Cowork or chat), except the figures that cannot
// be read again (Expertise, Impacto), which stay.
export const junta = (vieja: Historia, nueva: Historia, pisa: boolean): Historia => {
  const antes = puntosDe(vieja)
  let h = vieja
  for (const [dia, punto] of Object.entries(puntosDe(nueva))) {
    const previo = antes[dia]
    if (previo !== undefined && !pisa) continue
    h = agrega(h, dia, { ...Object.fromEntries(Object.entries(previo ?? {}).filter(([clave]) => /^(?:[eE]:|i$)/.test(clave))), ...punto })
  }

  return h
}
// What the server already keeps of a person (0017: one envelope a week), under the history at hand. Before its first day, the whole day; from then
// on only the Expertise, the one figure this computer cannot read again. Nothing already there is ever replaced.
export const completa = (h: Historia | null | undefined, pasado: Historia | null | undefined): Historia | null => {
  if (pasado === null || pasado === undefined || pasado.d.length === 0) return h ?? null
  if (h === null || h === undefined || h.d.length === 0) return pasado
  const dias = puntosDe(h)
  const primero = h.d[0] as string
  const ultimo = h.d[h.d.length - 1] as string
  for (const [dia, punto] of Object.entries(puntosDe(pasado))) {
    if (dia > ultimo) continue
    const suma = dia < primero ? punto : Object.fromEntries(Object.entries(punto).filter(([clave]) => /^[eE]:/.test(clave)))
    if (Object.keys(suma).length > 0) dias[dia] = { ...suma, ...(dias[dia] ?? {}) }
  }

  return { ...deDias(dias), v: h.v, ...(h.x === undefined ? {} : { x: h.x }) }
}
export const mismo = (h: Historia, dia: string, punto: Punto): boolean => {
  const previo = puntosDe({ ...h, d: h.d.slice(-1), s: Object.fromEntries(Object.entries(h.s).map(([k, raw]) => [k, raw.slice(-2)])) })[dia]
  const a = Object.entries(punto).filter(([, v]) => Number.isFinite(v))

  return previo !== undefined && h.v === SCALE_VERSION && Object.keys(previo).length === a.length && a.every(([k, v]) => previo[k] === Math.max(0, Math.min(1295, Math.round(v))))
}
