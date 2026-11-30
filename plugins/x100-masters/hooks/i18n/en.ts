// Interface dictionary in English. Same keys as `es` (the type forces it); one module per file in `en/`.
import type { Textos } from './tipos'
import { areas } from './en/areas'
import { comun } from './en/comun'
import { global } from './en/global'
import { nudge } from './en/nudge'
import { panel } from './en/panel'
import { perfil } from './en/perfil'
import { portal } from './en/portal'

export const en: Textos = { panel, nudge, portal, areas, global, perfil, comun }
