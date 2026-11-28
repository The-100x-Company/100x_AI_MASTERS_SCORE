// E3 for business areas: the same four reference people, now with prompts about areas of work, and the anchor
// (E1, 0-4) each subarea should get. Hilo D (or the integration) connects them to areas-rubric.ts and
// areas-golden.ts; this file only holds data. Names follow the checklist D3; slugs are left to hilo D.
// Anonymized: no real names, companies, clients or figures.
import type { SeniorityId } from './baseline'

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
