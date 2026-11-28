// Hilo E cuts for the business areas, in the shape hilo D's applyAreaBaseline takes (hooks/areas.ts).
// Pure data: the cuts live in baseline-table.ts (SUB_CUTS, AREA_CUTS) and the strong-area threshold in
// baseline-areas-fixtures.ts (AREA_PROFILE). register.tsx applies it once at module level (block `// areas:`).
// Each subarea gets its own 0-100 bands: Junior starts at its first cut, Semi-senior at the second, and so on.
import type { AreaBaseline, AreaCuts } from './areas'
import type { Cuts } from './baseline-table'
import { AREA_CUTS, SUB_CUTS } from './baseline-table'
import { AREA_PROFILE } from './baseline-areas-fixtures'

export const AREA_BASELINE_ID = 'b2'

export const bandsOf = ([a, b, c, d]: Cuts): AreaCuts['bands'] => [[0, a], [a, b], [b, c], [c, d], [d, 100]]

// The area default (8 areas, most share 15 · 45 · 80 · 95): used where a score has no subarea of its own.
const AREA_DEFAULT: Cuts = AREA_CUTS.growth ?? [15, 45, 80, 95]

export const AREA_BASELINE_E: Partial<AreaBaseline> = {
  id: AREA_BASELINE_ID,
  strong: AREA_PROFILE.strong,
  bands: bandsOf(AREA_DEFAULT),
  subareas: Object.fromEntries(Object.entries(SUB_CUTS).map(([id, cuts]) => [id, { bands: bandsOf(cuts) }])),
}
