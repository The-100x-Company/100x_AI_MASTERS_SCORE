// 0.12 (P3): three readings that are never mixed: how the person uses AI (the score, untouched), what they know of their trade («Oficio»,
// the highest Expertise of a subarea) and what they moved in the business («Impacto», impacto.ts). None of the last two enters the score.
import type { AreasPayload } from '../types'
import { SUBAREAS } from './areas'

export type Oficio = { sub: string; puntaje: number }

// The subarea where the person knows most; ties keep the order of the catalog. Null until the deep calculation is ready or with nothing seen.
export const oficioDe = (areas: AreasPayload | null | undefined): Oficio | null => {
  if (areas === null || areas === undefined || !areas.listo) return null
  let best: Oficio | null = null
  for (const sub of SUBAREAS) {
    const puntaje = Math.round(areas.s[sub.id]?.[1] ?? 0)
    if (puntaje > (best?.puntaje ?? 0)) best = { sub: sub.id, puntaje }
  }

  return best
}
