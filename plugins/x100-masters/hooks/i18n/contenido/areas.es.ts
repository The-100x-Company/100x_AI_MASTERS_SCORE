// Contenido en español de las áreas de negocio: derivado por código de areas.ts y areas-rubric.ts.
import { AREAS, SUBAREAS } from '../../areas'
import { AREAS_RUBRIC } from '../../areas-rubric'
import type { Contenido } from '../tipos'

export const areasEs = (): Pick<Contenido, 'areas' | 'subareas'> => ({
  areas: Object.fromEntries(AREAS.map(area => [area.id, { nombre: area.name, corto: area.short }])) as Contenido['areas'],
  subareas: Object.fromEntries(
    SUBAREAS.map(sub => {
      const rubric = AREAS_RUBRIC.find(item => item.id === sub.id)
      return [sub.id, { nombre: sub.name, hace: rubric?.hace ?? '', piensa: rubric?.piensa ?? '', anclas: [...(rubric?.anclas ?? ['', '', '', ''])] as [string, string, string, string] }]
    }),
  ),
})
