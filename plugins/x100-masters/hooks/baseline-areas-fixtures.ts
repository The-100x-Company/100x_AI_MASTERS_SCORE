// E3 for business areas: reference cases for hilo D (areas.ts, areas-rubric.ts, areas-golden.ts). Since 0.6.2 the
// cases run the real formula of areas.ts (expertiseOf, occupationOf, perfilOf), not a mirror. Anonymized: no names,
// clients or figures. Cuts: baseline-table.ts SUB_CUTS / AREA_CUTS (b4, 0.8.0; b3 in docs/0B_REVISION_CRITERIOS_X100_MASTERS.md §2.4).
import type { AreaPerfil } from '../types'
import type { AreaScores, Hist } from './areas'
import { expertiseOf, perfilOf } from './areas'
import type { SeniorityId } from './baseline'
import { AREA_CUTS, SUB_CUTS } from './baseline-table'

export type AreaAnchor = 0 | 1 | 2 | 3 | 4

// The 8 areas and 44 subareas (the 41 of the checklist D3 plus the three of 0.8.0), in its order.
export const AREAS: Record<string, readonly string[]> = {
  'Growth & Marketing': ['Growth Hacking & Experimentación', 'Generación de Demanda', 'Brand & Comms', 'Content & Community', 'Performance Marketing'],
  'Ventas y Revenue': ['RevOps', 'Prospección', 'Closing / Cierre de Ventas', 'Desarrollo de Negocios y Alianzas', 'Customer Success', 'CX Experiencia del Cliente'],
  'Producto y Diseño': ['Gestión de Producto', 'Product Ops', 'UX/UI Design', 'Diseño Gráfico y Audiovisual'],
  'Ingeniería, Tecnología y Data': ['Desarrollo de Software', 'Infra Cloud & DevOps', 'Infra Física y Redes', 'Cyber & InfoSec', 'Ciencia de Datos e IA', 'Business Intelligence & Analytics'],
  'Operaciones y Logística': ['BizOps', 'Suministro y Logística', 'Fulfillment', 'Compras y Abastecimiento', 'Gestión de Proyectos y PMO', 'Calidad y Mejora Continua'],
  'Talento y Cultura': ['People Ops', 'Adquisición de Talento', 'Branding y Endomarketing', 'Aprendizaje y Desarrollo', 'Experiencia del Empleado'],
  'Finanzas, Legal y Estrategia': ['FP&A', 'Contabilidad e Impuestos', 'Estrategia Corporativa', 'Legal Riesgo y Cumplimiento', 'Relación con Inversionistas'],
  'R&D': ['UXR Consumidor y Usuario', 'Mercado y Competencia', 'Tecnológica y Prototipado', 'IA y Ciencia Aplicada', 'Producto e Innovación', 'Nuevos Modelos de Negocio', 'Nuevas Fuentes de Ingresos'],
}

// One prompt and what it should show: whether the person does this work, whether they think like the area,
// and the anchor (0 Sin evidencia · 1 Junior: toca el tema · 2 Semi-senior: lo ejecuta · 3 Senior: lo dirige o lo
// diseña · 4 Referente: lo enseña o lo transforma).
export type AreaCase = { area: string; subarea: string; prompt: string; does: boolean; thinks: boolean; anchor: AreaAnchor }

export type AreaPersona = {
  id: SeniorityId
  // The expected anchor per subarea after reading all its prompts ("Área › Subárea"); any subarea missing is 0.
  expected: Record<string, AreaAnchor>
  // Specialist (strong in few) or generalist (strong in many): D1.
  shape: 'especialista' | 'generalista'
  cases: readonly AreaCase[]
}

const at = (area: string, subarea: string) => `${area} › ${subarea}`
const V = 'Ventas y Revenue'
const F = 'Finanzas, Legal y Estrategia'
const O = 'Operaciones y Logística'
const G = 'Growth & Marketing'
const I = 'Ingeniería, Tecnología y Data'
const P = 'Producto y Diseño'
const T = 'Talento y Cultura'

export const AREA_PERSONAS: readonly AreaPersona[] = [
  {
    id: 'junior',
    shape: 'especialista',
    expected: { [at(V, 'Prospección')]: 1 },
    cases: [
      { area: V, subarea: 'Prospección', prompt: 'Escríbeme un mensaje de WhatsApp para un cliente que preguntó por una camioneta', does: true, thinks: false, anchor: 1 },
      { area: V, subarea: 'Prospección', prompt: 'Hazme una lista de frases para saludar a los leads', does: true, thinks: false, anchor: 1 },
      { area: V, subarea: 'Prospección', prompt: 'Corrige este correo de seguimiento', does: true, thinks: false, anchor: 1 },
      // Hygiene with no area: it must not count.
      { area: V, subarea: 'Prospección', prompt: 'Sí, continúa', does: false, thinks: false, anchor: 0 },
    ],
  },
  {
    id: 'semi_senior',
    shape: 'especialista',
    expected: { [at(F, 'FP&A')]: 2, [at(O, 'Compras y Abastecimiento')]: 1 },
    cases: [
      { area: F, subarea: 'FP&A', prompt: 'Arma el flujo de caja de las próximas 8 semanas con @cobranza.xlsx y @pagos.xlsx, separado por sucursal', does: true, thinks: true, anchor: 2 },
      { area: F, subarea: 'FP&A', prompt: 'Compara el gasto real contra el presupuesto del trimestre y marca las partidas que se pasan más de 10 %', does: true, thinks: true, anchor: 2 },
      { area: F, subarea: 'FP&A', prompt: 'Ese total incluye IVA; quítalo y vuelve a calcular el margen', does: true, thinks: true, anchor: 2 },
      { area: O, subarea: 'Compras y Abastecimiento', prompt: 'Hazme una tabla con las cotizaciones de llantas que me mandaron', does: true, thinks: false, anchor: 1 },
    ],
  },
  {
    id: 'senior',
    shape: 'generalista',
    expected: { [at(G, 'Performance Marketing')]: 3, [at(V, 'RevOps')]: 3, [at(G, 'Growth Hacking & Experimentación')]: 2, [at(I, 'Business Intelligence & Analytics')]: 2 },
    cases: [
      { area: G, subarea: 'Performance Marketing', prompt: 'Diseña la estructura de campañas por modelo y sucursal; la meta es bajar el costo por lead calificado de 450 a 300 MXN en 60 días', does: true, thinks: true, anchor: 3 },
      { area: G, subarea: 'Performance Marketing', prompt: 'Antes de mover presupuesto, define qué cuenta como lead calificado y cómo lo vamos a medir en el CRM', does: true, thinks: true, anchor: 3 },
      { area: V, subarea: 'RevOps', prompt: 'Diseña las etapas del embudo y las reglas de paso entre ellas; está terminado cuando cada etapa tenga criterio de entrada y responsable', does: true, thinks: true, anchor: 3 },
      { area: V, subarea: 'RevOps', prompt: 'Programa un reporte semanal de conversión por etapa y avísame si alguna cae más de 3 puntos', does: true, thinks: true, anchor: 3 },
      { area: G, subarea: 'Growth Hacking & Experimentación', prompt: 'Prueba dos versiones del anuncio y dime cuál convierte mejor', does: true, thinks: true, anchor: 2 },
      { area: I, subarea: 'Business Intelligence & Analytics', prompt: 'Arma el tablero de ventas por asesor con los datos del CRM', does: true, thinks: false, anchor: 2 },
    ],
  },
  {
    id: 'referente',
    shape: 'generalista',
    expected: { [at(I, 'Ciencia de Datos e IA')]: 4, [at(P, 'Product Ops')]: 3, [at(T, 'Aprendizaje y Desarrollo')]: 4, [at(O, 'BizOps')]: 3 },
    cases: [
      { area: I, subarea: 'Ciencia de Datos e IA', prompt: 'Diseña el modelo de probabilidad de cierre por lead, con validación fuera de muestra, y escribe la guía para que otro equipo lo reentrene', does: true, thinks: true, anchor: 4 },
      { area: I, subarea: 'Ciencia de Datos e IA', prompt: 'Lanza un agente que evalúe las extracciones contra el set de referencia y falle si la precisión baja de 95 %', does: true, thinks: true, anchor: 4 },
      { area: T, subarea: 'Aprendizaje y Desarrollo', prompt: 'Convierte lo que aprendimos en un curso de 4 sesiones para los gerentes, con un ejercicio y una rúbrica por sesión', does: true, thinks: true, anchor: 4 },
      { area: T, subarea: 'Aprendizaje y Desarrollo', prompt: 'Mide 30 días después si quienes tomaron el curso subieron su puntaje y compáralo con quienes no', does: true, thinks: true, anchor: 4 },
      { area: P, subarea: 'Product Ops', prompt: 'Define el proceso de feedback de las apps: quién lo aprueba, cómo se prueba y cuándo se marca aplicado', does: true, thinks: true, anchor: 3 },
      { area: O, subarea: 'BizOps', prompt: 'Diseña el tablero operativo semanal: 5 indicadores, su dueño, su meta y la acción si se sale de rango', does: true, thinks: true, anchor: 3 },
    ],
  },
]

// The band each persona's strongest subarea should land in, on the same 0-100 scale (baseline.ts SENIORITY).
export const AREA_TOP_ANCHOR: Record<SeniorityId, AreaAnchor> = { sin_evidencia: 0, junior: 1, semi_senior: 2, senior: 3, referente: 4 }

// ── The real formula (areas.ts r3) ─────────────────────────────────────────────────────────────────────
// Since 0.6.2 these cases run the real expertiseOf and occupationOf (docs/0B_REVISION_CRITERIOS_X100_MASTERS.md §2-§4):
// if hilo D changes its formula, these tests fail and the cases must be revised, never a mirror of it.
export type { Hist }

// E1 level (0-4) of a subarea or an area Expertise: how many of its four cuts it reaches.
export const subSeniority = (sub: string, score: number) => (SUB_CUTS[sub] ?? [101, 101, 101, 101]).filter(cut => score >= cut).length
export const areaSeniority = (area: string, score: number) => (AREA_CUTS[area] ?? [101, 101, 101, 101]).filter(cut => score >= cut).length

// One typical history per E1 level [Expertise hist e = 1..6, its Expertise]: Junior, Semi-senior, Senior, Referente.
export const LEVEL_HISTS: readonly (readonly [1 | 2 | 3 | 4, Hist, number])[] = [
  [1, [57, 3, 0, 0, 0, 0], 18],
  [2, [10, 25, 14, 1, 0, 0], 50],
  [3, [0, 10, 20, 10, 0, 0], 70],
  [4, [0, 0, 2, 3, 4, 0], 90],
]

// [subarea, E1 level, hist, expected Expertise]: the four levels in each of the 41 subareas (b4 cuts are uniform).
export const SUB_CASES: readonly (readonly [string, 1 | 2 | 3 | 4, Hist, number])[] = Object.keys(SUB_CUTS).flatMap(sub => LEVEL_HISTS.map(([level, hist, score]) => [sub, level, hist, score] as const))

// [area, E1 level, best subarea hist, second subarea hist, expected area Expertise]. The area is its best subarea:
// two Senior subareas stay Senior (r2 blended them into a Referente without new evidence, D8).
export const AREA_CASES: readonly (readonly [string, 1 | 2 | 3 | 4, Hist, Hist, number])[] = Object.keys(AREA_CUTS).flatMap(area => [
  [area, 1, [57, 3, 0, 0, 0, 0], [5, 0, 0, 0, 0, 0], 18] as const,
  [area, 2, [10, 25, 14, 1, 0, 0], [57, 3, 0, 0, 0, 0], 50] as const,
  [area, 3, [0, 10, 20, 10, 0, 0], [0, 10, 20, 10, 0, 0], 70] as const,
  [area, 4, [0, 0, 2, 3, 4, 0], [0, 10, 20, 10, 0, 0], 90] as const,
])
export const areaExpertise = (best: Hist, second: Hist) => Math.max(expertiseOf(best), expertiseOf(second))

// ── The six people of §4 and the three edge cases ──────────────────────────────────────────────────────
// Per person: per subarea, the Expertise hist over the whole history and the phrases with o = 1 in the last 90 days
// (k = 1 each). `want`: per subarea [Ocupación (null = «–»), Expertise], and the profile.
export type PersonCase = {
  id: string
  label: string
  x: Record<string, Hist>
  occ: Record<string, number>
  want: { subs: Record<string, readonly [number | null, number]>; perfil: AreaPerfil; doctoral?: string }
}

export const PERSON_CASES: readonly PersonCase[] = [
  {
    id: 'analista',
    label: 'Analista básico de tiempo completo · 400/500 frases en competencia',
    x: { mercado: [300, 95, 5, 0, 0, 0], bi: [40, 10, 0, 0, 0, 0] },
    occ: { mercado: 400, bi: 50, cx: 50 },
    want: { subs: { mercado: [80, 28], bi: [10, 25] }, perfil: 'especialista' },
  },
  {
    id: 'director',
    label: 'Director experto · 40 frases, 9 de estrategia profundas',
    x: { estrategia: [0, 0, 2, 3, 4, 0], fpa: [0, 1, 2, 3, 0, 0] },
    occ: { estrategia: 9, fpa: 6, contenido: 5, cierre: 5, gestion_producto: 5, bizops: 5, people_ops: 5 },
    want: { subs: { estrategia: [23, 90], fpa: [15, 70] }, perfil: 'especialista' },
  },
  {
    id: 'generalista',
    label: 'Generalista · 200 frases en 4 áreas',
    x: { software: [10, 25, 14, 1, 0, 0], fpa: [10, 25, 14, 1, 0, 0], cierre: [10, 25, 14, 1, 0, 0], bizops: [10, 25, 14, 1, 0, 0] },
    occ: { software: 50, fpa: 50, cierre: 50, bizops: 50 },
    want: { subs: { software: [25, 50], fpa: [25, 50], cierre: [25, 50], bizops: [25, 50] }, perfil: 'generalista' },
  },
  {
    id: 'junior',
    label: 'Junior recién egresado · 60/70 en prospección',
    x: { prospeccion: [57, 3, 0, 0, 0, 0] },
    occ: { prospeccion: 60, contenido: 10 },
    want: { subs: { prospeccion: [86, 18] }, perfil: 'especialista' },
  },
  {
    id: 'doctoral',
    label: 'Doctoral · 120/200 en datos',
    x: { datos_ia: [0, 0, 54, 40, 20, 6] },
    occ: { datos_ia: 120, software: 40, ia_aplicada: 40 },
    want: { subs: { datos_ia: [60, 95] }, perfil: 'especialista', doctoral: 'datos_ia' },
  },
  {
    id: 'sin_evidencia',
    label: 'Sin evidencia · 12 frases de higiene',
    x: {},
    occ: {},
    want: { subs: { mercado: [null, 0], software: [null, 0] }, perfil: 'en formación' },
  },
]

// [label, hist, the highest Expertise allowed, and the exact one when it is fixed].
export const EDGE_CASES: readonly (readonly [string, Hist, number, number])[] = [
  ['1 frase doctoral sola', [0, 0, 0, 0, 0, 1], 25, 25],
  ['3 frases «arma el taller de…» sin criterio propio', [3, 0, 0, 0, 0, 0], 10, 10],
  ['500 frases básicas con 2 % de falsas lecturas en 70', [490, 0, 0, 10, 0, 0], 22, 22],
]
// The third edge case of §4 (6 000 phrases with 1 deep one sampled → 25 or less) runs the real deep sampling and
// addReadings in areas.test.ts.

// ── Especialista / generalista ─────────────────────────────────────────────────────────────────────────
// By Ocupación (§2.2): an area is strong at 20 % or more of the work and at least half of the top area; 3 or more
// strong areas = generalista, 1-2 = especialista, none (or under 30 phrases) = en formación.
export const AREA_PROFILE = { strong: 20, relative: 0.5, generalistFrom: 3 } as const
export type Shape = 'especialista' | 'generalista' | 'en formación'
// The real perfilOf over a map of area → % of Ocupación.
export const shapeOf = (areas: Record<string, number>): Shape => {
  const pairs = Object.fromEntries(Object.keys(AREA_CUTS).map(id => [id, [areas[id] ?? 0, 0]])) as AreaScores['areas']
  return perfilOf({ subs: {}, areas: pairs, ready: true }).perfil
}
export const SHAPE_CASES: readonly (readonly [Record<string, number>, Shape])[] = [
  [{ ventas: 15, growth: 10 }, 'en formación'],
  [{ finanzas: 62, operaciones: 30 }, 'especialista'],
  [{ growth: 45, ventas: 35, producto: 20 }, 'especialista'],
  [{ ingenieria: 30, producto: 25, talento: 25, operaciones: 20 }, 'generalista'],
  [{ ventas: 60, growth: 25, finanzas: 15 }, 'especialista'],
]
