// The «Perfil» of a person (0.8.0, work 6): the shape of their expertise across the eight business areas. Pure: no `$`,
// no clock. Input is the level 0-5 of each parent area (NOT the Ocupación: what the person knows, not what they do all
// day); output is a shape and the areas that make it. The words shown are built apart (`etiquetaPerfil`) from a
// dictionary, so each language brings its own; nothing visible lives in the logic below.
//
// Levels 0-5 of an area: the seniority band of its Expertise (areas.ts `levelOf`: 0 Sin evidencia · 1 Junior ·
// 2 Semi-senior · 3 Senior · 4 Referente, with the bands in force, so the 0.8 hard scale moves them for free) plus one
// when the doctoral mark is reached (5).
//
// CUTS (exact, tested in perfil.test.ts):
//   pilar  = area at level >= PILAR_MIN (3, Senior or more). On the 0.8 scale a Senior is already a level harder to earn
//            than before, so 3 here is what 4 was; 4 would leave almost nobody with a pillar.
//   base   = area at level BASE_MIN (2) up to just under a pillar: works it and knows it, not yet deep.
//   base ancha = at least BASE_ANCHA (2) base areas next to the pillar.
//   shape  = by the number of pillars:
//     0 pillars: GENERALISTA_MIN (3) or more base areas -> Generalista; fewer -> no shape (null, shown «—»).
//     1 pillar : with a broad base -> T (pillar + the best base); otherwise I.
//     2 pillars: Pi (both).        3 or more: Peine (all of them).
//   Nobody above level 0 anywhere (or the calculation not ready) -> null.
// Within a shape the areas go from the highest level; ties by the finer 0-100 Expertise when given, then by the order of
// the eight areas.
import type { AreasPayload } from '../types'
import { AREAS, SUBAREAS, isDoctoral, levelOf } from './areas'
import { c, idiomaActual, t } from './i18n'
import type { Idioma } from './i18n'

export const PILAR_MIN = 3
export const BASE_MIN = 2
export const BASE_ANCHA = 2
export const GENERALISTA_MIN = 3

export type Forma = 'I' | 'T' | 'Pi' | 'Peine' | 'Generalista'
export type Perfil = { forma: Forma | null; areas: string[] }
export type NivelesAreas = Record<string, number>

// The level 0-5 of every parent area from a sent payload (Expertise is the second figure of each pair); nothing until
// the deep calculation is ready. `puntajes`: the 0-100 Expertise, for breaking ties.
export const nivelesDe = (areas: AreasPayload | null | undefined): { niveles: NivelesAreas; puntajes: Record<string, number> } => {
  const niveles: NivelesAreas = {}
  const puntajes: Record<string, number> = {}
  if (areas === null || areas === undefined || areas.listo !== true) return { niveles, puntajes }
  for (const area of AREAS) {
    const apto = areas.a?.[area.id]?.[1]
    if (typeof apto !== 'number' || !Number.isFinite(apto)) continue
    niveles[area.id] = levelOf(apto) + (isDoctoral(apto) ? 1 : 0)
    puntajes[area.id] = apto
  }

  return { niveles, puntajes }
}

// What the anonymous copy for 100x carries of the areas (schema /6): only Expertise levels 0-5, per parent area and per
// subarea (zeros left out), the rubric version and nothing else: no Ocupación, no evidence, no phrases. Null until ready.
export type CopiaAreas = { v: string; a: Record<string, number>; s: Record<string, number> }
export const copiaAreas = (areas: AreasPayload | null | undefined): CopiaAreas | null => {
  if (areas === null || areas === undefined || areas.listo !== true) return null
  const a = nivelesDe(areas).niveles
  const s: Record<string, number> = {}
  for (const sub of SUBAREAS) {
    const apto = areas.s?.[sub.id]?.[1]
    if (typeof apto !== 'number' || !Number.isFinite(apto)) continue
    const level = levelOf(apto, sub.id) + (isDoctoral(apto) ? 1 : 0)
    if (level > 0) s[sub.id] = level
  }
  for (const id of Object.keys(a)) if (a[id] === 0) delete a[id]

  return { v: String(areas.v ?? ''), a, s }
}

export const perfilDe = (niveles: NivelesAreas, puntajes: Record<string, number> = {}): Perfil => {
  const order = AREAS.map((area, i) => ({ id: area.id, i, nivel: Math.max(0, Math.min(5, Math.floor(Number(niveles[area.id]) || 0))), fino: Number(puntajes[area.id]) || 0 })).sort((a, b) => b.nivel - a.nivel || b.fino - a.fino || a.i - b.i)
  const pilares = order.filter(item => item.nivel >= PILAR_MIN)
  const bases = order.filter(item => item.nivel >= BASE_MIN && item.nivel < PILAR_MIN)
  const ids = (list: readonly { id: string }[]) => list.map(item => item.id)
  if (pilares.length === 0) return bases.length >= GENERALISTA_MIN ? { forma: 'Generalista', areas: ids(bases) } : { forma: null, areas: [] }
  if (pilares.length === 1) return bases.length >= BASE_ANCHA ? { forma: 'T', areas: ids([pilares[0] as { id: string }, bases[0] as { id: string }]) } : { forma: 'I', areas: ids(pilares) }
  if (pilares.length === 2) return { forma: 'Pi', areas: ids(pilares) }

  return { forma: 'Peine', areas: ids(pilares) }
}

// The words. `formas`: one template per shape, `{areas}` is where the area names go, joined by `union`; `sin` is shown
// when there is no shape. Each language supplies its own dictionary.
export type DiccionarioPerfil = { areas: Record<string, string>; formas: Record<Forma, string>; union: string; sin: string }

// The dictionary of a language (the current one by default), built from the `perfil` texts and the short area names of
// `c().areas`. The portal embeds this object (`perfildic`) and the page script reads it through `etiquetaPerfil`.
export const diccionarioPerfil = (idioma: Idioma = idiomaActual()): DiccionarioPerfil => ({
  areas: Object.fromEntries(AREAS.map(area => [area.id, c(idioma).areas[area.id]?.corto ?? area.short])),
  formas: { ...t(idioma).perfil.formas },
  union: t(idioma).perfil.union,
  sin: t(idioma).perfil.sin,
})

// The Spanish dictionary, read when used (never at import). Kept for callers that still import it; new code calls
// `diccionarioPerfil()`. The getters are enumerable, so `JSON.stringify(PERFIL_ES)` gives the same object as before.
export const PERFIL_ES: DiccionarioPerfil = {
  get areas() {
    return diccionarioPerfil('es').areas
  },
  get formas() {
    return diccionarioPerfil('es').formas
  },
  get union() {
    return diccionarioPerfil('es').union
  },
  get sin() {
    return diccionarioPerfil('es').sin
  },
}

// Self-contained on purpose: the page script receives this function's text (like parseHash), so it uses nothing outside
// its arguments.
export const etiquetaPerfil = (perfil: { forma: string | null; areas: string[] } | null | undefined, dic: DiccionarioPerfil): string => {
  if (!perfil || !perfil.forma) return dic.sin
  const template = (dic.formas as Record<string, string>)[perfil.forma]
  if (template === undefined) return dic.sin
  const names = (perfil.areas || []).map(id => dic.areas[id] || id).join(dic.union)

  return template.split('{areas}').join(names)
}
