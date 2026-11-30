// The long content in English: a full, natural translation (product English, not literal) of the Spanish sources.
import { areasEn } from './contenido/areas.en'
import { guiaEn } from './contenido/guia.en'
import { metricasEn } from './contenido/metricas.en'
import { talentoEn } from './contenido/talento.en'
import type { Contenido } from './tipos'

export const contenidoEn = (): Contenido => ({ ...metricasEn, guia: guiaEn, ...areasEn, ...talentoEn })
