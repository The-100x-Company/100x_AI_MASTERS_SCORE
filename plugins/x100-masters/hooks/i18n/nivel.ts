// El nombre de nivel de un puntaje en el idioma vigente («Nivel 7 · AI Master nivel 1»). `levelLabel` de rubric.ts queda
// en español para lo que se guarda o se envía; lo que la persona lee pasa por aquí.
import { levelNumber } from '../rubric'
import { c, fmt, t } from './index'

// Solo el nombre («AI Master nivel 1»); '' sin número.
export const nivelNombre = (score: number | null | undefined): string => (typeof score !== 'number' || !Number.isFinite(score) ? '' : (c().niveles[levelNumber(score) - 1] ?? ''))

// «Nivel 7 · nombre»; «–» sin número.
export const nivelEtiqueta = (score: number | null | undefined): string => (typeof score !== 'number' || !Number.isFinite(score) ? t().comun.sinDato : fmt(t().comun.nivel, { n: levelNumber(score), nombre: nivelNombre(score) }))
