// Tipos del sistema de idiomas (0.8.0, trabajo 1). Un diccionario por idioma, sin cadenas visibles fuera de él.
//  - `Textos`: la interfaz (panel, portal, banda, empujones, comandos). Su forma la fija `es`: agregar una clave al
//    español obliga al tipo a pedirla en todos los idiomas. Sin funciones: marcadores `{x}` que llena `fmt`.
//  - `Contenido`: el contenido largo por id (rúbrica, guía, áreas, talento, línea base).
import type { Category } from '../../types'
import type { AreaId } from '../areas'
import type { ArchetypeId } from '../talent'
import type { SeniorityId } from '../baseline'
import type { es } from './es'

export type Idioma = 'es' | 'en' | 'pt' | 'fr'
export const IDIOMAS: readonly Idioma[] = ['es', 'en', 'pt', 'fr']

export type Textos = typeof es

export type SenioridadTexto = { name: string; definition: string; examples: [string, string] }
export type SubareaTexto = { nombre: string; hace: string; piensa: string; anclas: [string, string, string, string] }
export type ArquetipoTexto = {
  nombre: string
  alias: string
  talent: string
  signal: string
  cue: string
  xray: string
  genius: string
  kryptonite: string
  them: { talent: string; genius: string; kryptonite: string; xray: string }
  habit: string
  gives: string
  roles: string[]
}
export type ParTexto = { name: string; line: string; fiction: string; real: string }

export type Contenido = {
  // rubric.ts CATEGORY_NAMES / CATEGORY_ABOUT (about: líneas separadas por \n, cada una una viñeta).
  categorias: Record<Category, { nombre: string; about: string }>
  // rubric.ts LEVELS (los 10 nombres de nivel), TIERS (5) y areas-rubric.ts EXPERTISE_NAMES (7).
  niveles: string[]
  tiers: string[]
  expertise: string[]
  // rubric.ts: nombre y about de cada una de las 41 métricas; `unidad` solo en las de código ('' en las demás).
  metricas: Record<string, { nombre: string; about: string; unidad: string }>
  // guide.ts GUIDE (segunda persona) y MEASURE_THEM (tercera, solo «qué mide»).
  guia: Record<string, { measure: string; how: string[]; examples: string[] }>
  guiaAjena: Record<string, string>
  // baseline.ts SENIORITY: nombre, definición y ejemplos de cada nivel de la escala E1.
  senioridad: Record<SeniorityId, SenioridadTexto>
  // areas.ts AREAS y SUBAREAS + areas-rubric.ts (hace, piensa, anclas).
  areas: Record<AreaId, { nombre: string; corto: string }>
  subareas: Record<string, SubareaTexto>
  // talent.ts ARCHETYPES y PAIRS.
  arquetipos: Record<ArchetypeId, ArquetipoTexto>
  pares: Record<string, ParTexto>
}
