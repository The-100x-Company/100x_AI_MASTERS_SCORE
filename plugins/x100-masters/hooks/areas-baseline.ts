// Hilo E cuts for the business areas, in the shape hilo D's applyAreaBaseline takes (hooks/areas.ts).
// Pure data: the Expertise cuts live in baseline-table.ts (SUB_CUTS, AREA_CUTS, DOCTORAL_CUT) and the strong-area rule
// in baseline-areas-fixtures.ts (AREA_PROFILE, % of Ocupación). register.tsx applies it once at module level (block
// `// areas:`). b3 (docs/0B_REVISION_CRITERIOS_X100_MASTERS.md §2.4): every subarea has the same bands 5 · 35 · 57,5 · 80.
import type { AreaBaseline, AreaCuts } from './areas'
import type { Cuts } from './baseline-table'
import { AREA_CUTS, DOCTORAL_CUT, SUB_CUTS } from './baseline-table'
import { AREA_PROFILE } from './baseline-areas-fixtures'

export const AREA_BASELINE_ID = 'b3'

export const bandsOf = ([a, b, c, d]: Cuts): AreaCuts['bands'] => [[0, a], [a, b], [b, c], [c, d], [d, 100]]

// The area default: used where a score has no subarea of its own.
const AREA_DEFAULT: Cuts = AREA_CUTS.growth ?? [5, 35, 57.5, 80]

export const AREA_BASELINE_E: Partial<AreaBaseline> = {
  id: AREA_BASELINE_ID,
  strong: AREA_PROFILE.strong,
  relative: AREA_PROFILE.relative,
  generalistFrom: AREA_PROFILE.generalistFrom,
  doctoral: DOCTORAL_CUT,
  bands: bandsOf(AREA_DEFAULT),
  subareas: Object.fromEntries(Object.entries(SUB_CUTS).map(([id, cuts]) => [id, { bands: bandsOf(cuts) }])),
}
