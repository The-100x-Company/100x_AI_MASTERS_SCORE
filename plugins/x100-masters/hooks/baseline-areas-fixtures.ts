// E3 for business areas: reference cases with the anchor (E1, 0-4) and the level each subarea and area should
// read, for hilo D (or the integration) to connect to areas.ts, areas-rubric.ts and areas-golden.ts. This file holds
// data and a mirror of hilo D's r1 score; it never imports areas*. Anonymized: no names, clients or figures.
// Cuts: baseline-table.ts SUB_CUTS / AREA_CUTS (advisor table, docs/0B_LINEA_BASE_X100_MASTERS.md §4).
import type { SeniorityId } from './baseline'
import { AREA_CUTS, SUB_CUTS } from './baseline-table'

export type AreaAnchor = 0 | 1 | 2 | 3 | 4

// The 8 areas and 41 subareas of the checklist (D3), in its order.
export const AREAS: Record<string, readonly string[]> = {
  'Growth & Marketing': ['Growth Hacking & Experimentación', 'Generación de Demanda', 'Brand & Comms', 'Content & Community', 'Performance Marketing'],
  'Ventas y Revenue': ['RevOps', 'Prospección', 'Closing / Cierre de Ventas', 'Desarrollo de Negocios y Alianzas', 'Customer Success', 'CX Experiencia del Cliente'],
  'Producto y Diseño': ['Gestión de Producto', 'Product Ops', 'UX/UI Design'],
  'Ingeniería, Tecnología y Data': ['Desarrollo de Software', 'Infra Cloud & DevOps', 'Infra Física y Redes', 'Cyber & InfoSec', 'Ciencia de Datos e IA', 'Business Intelligence & Analytics'],
  'Operaciones y Logística': ['BizOps', 'Suministro y Logística', 'Fulfillment', 'Compras y Abastecimiento'],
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

// ── Hilo D r1 score, mirrored ──────────────────────────────────────────────────────────────────────────
// A copy of areas.ts (hilo D, rubric r1) so these cases can be checked here. The integration replaces it with an
// import and keeps this test: if hilo D changes its formula, the cases must be regenerated.
export type Tally = readonly [number, number, number]
export const R1 = { points: [1, 3, 6], ceiling: [0, 40, 75, 100], repeat: 2, saturation: 600 } as const
export const reachedR1 = ([one, two, three]: Tally) => (three >= R1.repeat ? 3 : two + three >= R1.repeat ? 2 : one + two + three >= R1.repeat ? 1 : 0)
export const scoreR1 = (tally: Tally) => {
  const ceiling = R1.ceiling[reachedR1(tally)] ?? 0
  if (ceiling === 0) return 0
  const points = tally[0] * R1.points[0] + tally[1] * R1.points[1] + tally[2] * R1.points[2]
  return Math.round(ceiling * Math.max(0, Math.min(1, Math.log1p(points) / Math.log1p(R1.saturation))))
}
// Area = best subarea + half of the second over the room left (areas.ts r1).
export const blendR1 = (first: number, second: number) => Math.round(first + ((100 - first) * second) / 200)

// E1 level (0-4) of a subarea or an area score: how many of its four cuts it reaches.
export const subSeniority = (sub: string, score: number) => (SUB_CUTS[sub] ?? [101, 101, 101, 101]).filter(cut => score >= cut).length
export const areaSeniority = (area: string, score: number) => (AREA_CUTS[area] ?? [101, 101, 101, 101]).filter(cut => score >= cut).length

// GENERATED (scratchpad areas_casos.py): [subarea, E1 level, tally «hace» [toca, ejecuta, dirige], expected r1 score].
export const SUB_CASES: readonly (readonly [string, 1 | 2 | 3 | 4, Tally, number])[] = [
  ['growth_exp', 1, [53, 0, 1], 26],
  ['growth_exp', 2, [0, 39, 1], 57],
  ['growth_exp', 3, [0, 0, 33], 83],
  ['growth_exp', 4, [0, 30, 60], 96],
  ['demanda', 1, [53, 0, 1], 26],
  ['demanda', 2, [0, 39, 1], 57],
  ['demanda', 3, [0, 0, 33], 83],
  ['demanda', 4, [0, 30, 60], 96],
  ['brand', 1, [53, 0, 1], 26],
  ['brand', 2, [0, 39, 1], 57],
  ['brand', 3, [0, 0, 33], 83],
  ['brand', 4, [0, 30, 60], 96],
  ['contenido', 1, [53, 0, 1], 26],
  ['contenido', 2, [0, 43, 1], 58],
  ['contenido', 3, [0, 0, 33], 83],
  ['contenido', 4, [0, 30, 60], 96],
  ['performance', 1, [53, 0, 1], 26],
  ['performance', 2, [0, 39, 1], 57],
  ['performance', 3, [0, 0, 33], 83],
  ['performance', 4, [0, 30, 60], 96],
  ['revops', 1, [53, 0, 1], 26],
  ['revops', 2, [0, 39, 1], 57],
  ['revops', 3, [0, 0, 33], 83],
  ['revops', 4, [0, 30, 60], 96],
  ['prospeccion', 1, [53, 0, 1], 26],
  ['prospeccion', 2, [0, 39, 1], 57],
  ['prospeccion', 3, [0, 0, 33], 83],
  ['prospeccion', 4, [0, 30, 60], 96],
  ['cierre', 1, [53, 0, 1], 26],
  ['cierre', 2, [0, 39, 1], 57],
  ['cierre', 3, [0, 0, 33], 83],
  ['cierre', 4, [0, 30, 60], 96],
  ['alianzas', 1, [44, 0, 1], 25],
  ['alianzas', 2, [0, 21, 1], 50],
  ['alianzas', 3, [0, 0, 20], 75],
  ['alianzas', 4, [0, 12, 60], 94],
  ['cs', 1, [53, 0, 1], 26],
  ['cs', 2, [0, 39, 1], 57],
  ['cs', 3, [0, 0, 33], 83],
  ['cs', 4, [0, 30, 60], 96],
  ['cx', 1, [53, 0, 1], 26],
  ['cx', 2, [0, 39, 1], 57],
  ['cx', 3, [0, 0, 33], 83],
  ['cx', 4, [0, 30, 60], 96],
  ['gestion_producto', 1, [53, 0, 1], 26],
  ['gestion_producto', 2, [0, 39, 1], 57],
  ['gestion_producto', 3, [0, 0, 33], 83],
  ['gestion_producto', 4, [0, 30, 60], 96],
  ['product_ops', 1, [53, 0, 1], 26],
  ['product_ops', 2, [0, 39, 1], 57],
  ['product_ops', 3, [0, 0, 33], 83],
  ['product_ops', 4, [0, 30, 60], 96],
  ['ux_ui', 1, [53, 0, 1], 26],
  ['ux_ui', 2, [0, 39, 1], 57],
  ['ux_ui', 3, [0, 0, 33], 83],
  ['ux_ui', 4, [0, 30, 60], 96],
  ['software', 1, [53, 0, 1], 26],
  ['software', 2, [0, 52, 1], 60],
  ['software', 3, [0, 0, 33], 83],
  ['software', 4, [0, 30, 60], 96],
  ['cloud_devops', 1, [53, 0, 1], 26],
  ['cloud_devops', 2, [0, 43, 1], 58],
  ['cloud_devops', 3, [0, 0, 33], 83],
  ['cloud_devops', 4, [0, 30, 60], 96],
  ['infra_fisica', 1, [53, 0, 1], 26],
  ['infra_fisica', 2, [0, 36, 1], 56],
  ['infra_fisica', 3, [0, 0, 27], 80],
  ['infra_fisica', 4, [0, 12, 60], 94],
  ['ciber', 1, [53, 0, 1], 26],
  ['ciber', 2, [0, 36, 1], 56],
  ['ciber', 3, [0, 0, 27], 80],
  ['ciber', 4, [0, 12, 60], 94],
  ['datos_ia', 1, [53, 0, 1], 26],
  ['datos_ia', 2, [0, 52, 1], 60],
  ['datos_ia', 3, [0, 0, 33], 83],
  ['datos_ia', 4, [0, 30, 60], 96],
  ['bi', 1, [53, 0, 1], 26],
  ['bi', 2, [0, 52, 1], 60],
  ['bi', 3, [0, 0, 33], 83],
  ['bi', 4, [0, 30, 60], 96],
  ['bizops', 1, [53, 0, 1], 26],
  ['bizops', 2, [0, 39, 1], 57],
  ['bizops', 3, [0, 0, 33], 83],
  ['bizops', 4, [0, 30, 60], 96],
  ['logistica', 1, [53, 0, 1], 26],
  ['logistica', 2, [0, 39, 1], 57],
  ['logistica', 3, [0, 0, 33], 83],
  ['logistica', 4, [0, 30, 60], 96],
  ['fulfillment', 1, [53, 0, 1], 26],
  ['fulfillment', 2, [0, 39, 1], 57],
  ['fulfillment', 3, [0, 0, 33], 83],
  ['fulfillment', 4, [0, 30, 60], 96],
  ['compras', 1, [53, 0, 1], 26],
  ['compras', 2, [0, 39, 1], 57],
  ['compras', 3, [0, 0, 33], 83],
  ['compras', 4, [0, 30, 60], 96],
  ['people_ops', 1, [53, 0, 1], 26],
  ['people_ops', 2, [0, 39, 1], 57],
  ['people_ops', 3, [0, 0, 33], 83],
  ['people_ops', 4, [0, 30, 60], 96],
  ['reclutamiento', 1, [53, 0, 1], 26],
  ['reclutamiento', 2, [0, 39, 1], 57],
  ['reclutamiento', 3, [0, 0, 33], 83],
  ['reclutamiento', 4, [0, 30, 60], 96],
  ['endomarketing', 1, [53, 0, 1], 26],
  ['endomarketing', 2, [0, 39, 1], 57],
  ['endomarketing', 3, [0, 0, 33], 83],
  ['endomarketing', 4, [0, 30, 60], 96],
  ['aprendizaje', 1, [53, 0, 1], 26],
  ['aprendizaje', 2, [0, 39, 1], 57],
  ['aprendizaje', 3, [0, 0, 33], 83],
  ['aprendizaje', 4, [0, 30, 60], 96],
  ['exp_empleado', 1, [53, 0, 1], 26],
  ['exp_empleado', 2, [0, 39, 1], 57],
  ['exp_empleado', 3, [0, 0, 33], 83],
  ['exp_empleado', 4, [0, 30, 60], 96],
  ['fpa', 1, [53, 0, 1], 26],
  ['fpa', 2, [0, 39, 1], 57],
  ['fpa', 3, [0, 0, 33], 83],
  ['fpa', 4, [0, 30, 60], 96],
  ['contabilidad', 1, [53, 0, 1], 26],
  ['contabilidad', 2, [0, 39, 1], 57],
  ['contabilidad', 3, [0, 0, 33], 83],
  ['contabilidad', 4, [0, 30, 60], 96],
  ['estrategia', 1, [53, 0, 1], 26],
  ['estrategia', 2, [0, 39, 1], 57],
  ['estrategia', 3, [0, 0, 33], 83],
  ['estrategia', 4, [0, 30, 60], 96],
  ['legal', 1, [53, 0, 1], 26],
  ['legal', 2, [0, 36, 1], 56],
  ['legal', 3, [0, 0, 27], 80],
  ['legal', 4, [0, 12, 60], 94],
  ['inversionistas', 1, [36, 0, 1], 24],
  ['inversionistas', 2, [0, 21, 1], 50],
  ['inversionistas', 3, [0, 0, 20], 75],
  ['inversionistas', 4, [0, 12, 60], 94],
  ['uxr', 1, [53, 0, 1], 26],
  ['uxr', 2, [0, 36, 1], 56],
  ['uxr', 3, [0, 0, 27], 80],
  ['uxr', 4, [0, 12, 60], 94],
  ['mercado', 1, [53, 0, 1], 26],
  ['mercado', 2, [0, 39, 1], 57],
  ['mercado', 3, [0, 0, 33], 83],
  ['mercado', 4, [0, 30, 60], 96],
  ['prototipado', 1, [53, 0, 1], 26],
  ['prototipado', 2, [0, 43, 1], 58],
  ['prototipado', 3, [0, 0, 33], 83],
  ['prototipado', 4, [0, 30, 60], 96],
  ['ia_aplicada', 1, [53, 0, 1], 26],
  ['ia_aplicada', 2, [0, 52, 1], 60],
  ['ia_aplicada', 3, [0, 0, 33], 83],
  ['ia_aplicada', 4, [0, 30, 60], 96],
  ['innovacion', 1, [53, 0, 1], 26],
  ['innovacion', 2, [0, 39, 1], 57],
  ['innovacion', 3, [0, 0, 33], 83],
  ['innovacion', 4, [0, 30, 60], 96],
  ['modelos_negocio', 1, [36, 0, 1], 24],
  ['modelos_negocio', 2, [0, 21, 1], 50],
  ['modelos_negocio', 3, [0, 0, 20], 75],
  ['modelos_negocio', 4, [0, 12, 60], 94],
  ['nuevos_ingresos', 1, [36, 0, 1], 24],
  ['nuevos_ingresos', 2, [0, 21, 1], 50],
  ['nuevos_ingresos', 3, [0, 0, 20], 75],
  ['nuevos_ingresos', 4, [0, 12, 60], 94],
]

// GENERATED: [area, E1 level, best subarea tally, second subarea tally, expected r1 area score].
export const AREA_CASES: readonly (readonly [string, 1 | 2 | 3 | 4, Tally, Tally, number])[] = [
  ['growth', 1, [0, 2, 1], [0, 0, 0], 30],
  ['growth', 2, [0, 0, 9], [0, 0, 0], 63],
  ['growth', 3, [0, 0, 43], [0, 0, 0], 87],
  ['growth', 4, [0, 40, 60], [0, 0, 0], 97],
  ['ventas', 1, [0, 2, 1], [0, 0, 0], 30],
  ['ventas', 2, [0, 0, 9], [0, 0, 0], 63],
  ['ventas', 3, [0, 0, 43], [0, 0, 0], 87],
  ['ventas', 4, [0, 40, 60], [0, 0, 0], 97],
  ['producto', 1, [0, 2, 1], [0, 0, 0], 30],
  ['producto', 2, [0, 0, 9], [0, 0, 0], 63],
  ['producto', 3, [0, 0, 43], [0, 0, 0], 87],
  ['producto', 4, [0, 40, 60], [0, 0, 0], 97],
  ['ingenieria', 1, [0, 3, 1], [0, 0, 0], 32],
  ['ingenieria', 2, [0, 0, 9], [0, 0, 0], 63],
  ['ingenieria', 3, [0, 0, 43], [0, 0, 0], 87],
  ['ingenieria', 4, [0, 40, 60], [0, 0, 0], 97],
  ['operaciones', 1, [0, 2, 1], [0, 0, 0], 30],
  ['operaciones', 2, [0, 0, 9], [0, 0, 0], 63],
  ['operaciones', 3, [0, 0, 43], [0, 0, 0], 87],
  ['operaciones', 4, [0, 40, 60], [0, 0, 0], 97],
  ['talento', 1, [0, 2, 1], [0, 0, 0], 30],
  ['talento', 2, [0, 0, 9], [0, 0, 0], 63],
  ['talento', 3, [0, 0, 43], [0, 0, 0], 87],
  ['talento', 4, [0, 40, 60], [0, 0, 0], 97],
  ['finanzas', 1, [0, 2, 1], [0, 0, 0], 30],
  ['finanzas', 2, [0, 0, 9], [0, 0, 0], 63],
  ['finanzas', 3, [0, 0, 43], [0, 0, 0], 87],
  ['finanzas', 4, [0, 40, 60], [0, 0, 0], 97],
  ['rd', 1, [0, 2, 1], [0, 0, 0], 30],
  ['rd', 2, [0, 0, 9], [0, 0, 0], 63],
  ['rd', 3, [0, 0, 43], [0, 0, 0], 87],
  ['rd', 4, [0, 40, 60], [0, 0, 0], 97],
]

// ── Especialista / generalista ─────────────────────────────────────────────────────────────────────────
// Advisor table: an area is strong at 41+ (ejecuta reached, not only touched) and at least half of the best area;
// 3 or more strong areas = generalista, 1-2 = especialista, none = en formación. Hilo D uses 25 today.
export const AREA_PROFILE = { strong: 41, relative: 0.5, generalistFrom: 3 } as const
export type Shape = 'especialista' | 'generalista' | 'en formación'
export const shapeOf = (areas: Record<string, number>): Shape => {
  const top = Math.max(0, ...Object.values(areas))
  if (top < AREA_PROFILE.strong) return 'en formación'
  const strong = Object.values(areas).filter(score => score >= AREA_PROFILE.strong && score >= top * AREA_PROFILE.relative).length
  return strong >= AREA_PROFILE.generalistFrom ? 'generalista' : 'especialista'
}
export const SHAPE_CASES: readonly (readonly [Record<string, number>, Shape])[] = [
  [{ ventas: 30, growth: 20 }, 'en formación'],
  [{ finanzas: 62, operaciones: 30 }, 'especialista'],
  [{ growth: 85, ventas: 70, producto: 20 }, 'especialista'],
  [{ ingenieria: 90, producto: 60, talento: 55, operaciones: 48 }, 'generalista'],
  [{ ventas: 90, growth: 44, finanzas: 41 }, 'especialista'],
]
