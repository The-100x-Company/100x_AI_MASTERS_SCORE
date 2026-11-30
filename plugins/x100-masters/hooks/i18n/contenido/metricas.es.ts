// Contenido en español de las métricas: derivado por código de las fuentes (rubric.ts, guide.ts, baseline.ts), que
// siguen siendo la fuente del español. No se duplica ningún texto.
import { ALL_METRICS, CATEGORIES, CATEGORY_ABOUT, CATEGORY_NAMES, CODE_METRICS, LEVELS, TIERS } from '../../rubric'
import { GUIDE, MEASURE_THEM } from '../../guide'
import { SENIORITY } from '../../baseline'
import { EXPERTISE_NAMES } from '../../areas-rubric'
import type { Contenido } from '../tipos'

export const metricasEs = (): Pick<Contenido, 'categorias' | 'niveles' | 'tiers' | 'expertise' | 'metricas' | 'guia' | 'guiaAjena' | 'senioridad'> => ({
  categorias: Object.fromEntries(CATEGORIES.map(id => [id, { nombre: CATEGORY_NAMES[id], about: CATEGORY_ABOUT[id] }])) as Contenido['categorias'],
  niveles: [...LEVELS],
  tiers: [...TIERS],
  expertise: [...EXPERTISE_NAMES],
  metricas: Object.fromEntries(ALL_METRICS.map(metric => [metric.id, { nombre: metric.name, about: metric.about, unidad: CODE_METRICS.find(item => item.id === metric.id)?.unit ?? '' }])),
  guia: Object.fromEntries(Object.entries(GUIDE).map(([id, g]) => [id, { measure: g.measure, how: [...g.how], examples: [...g.examples] }])),
  guiaAjena: { ...MEASURE_THEM },
  senioridad: Object.fromEntries(SENIORITY.map(item => [item.id, { name: item.name, definition: item.definition, examples: [item.examples[0], item.examples[1]] }])) as Contenido['senioridad'],
})
