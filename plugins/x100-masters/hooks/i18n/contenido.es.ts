// El contenido largo en español, armado desde las fuentes (rubric.ts, guide.ts, areas*.ts, talent.ts, baseline.ts).
import { areasEs } from './contenido/areas.es'
import { metricasEs } from './contenido/metricas.es'
import { talentoEs } from './contenido/talento.es'
import type { Contenido } from './tipos'

export const contenidoEs = (): Contenido => ({ ...metricasEs(), ...areasEs(), ...talentoEs() })
