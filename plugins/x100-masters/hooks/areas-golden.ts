// The fixed reference set of «Áreas de negocio» (D4): 44 synthetic, anonymized phrases with the seniority anchors
// (0 Sin evidencia · 1 Junior · 2 Semi-senior · 3 Senior · 4 Referente) a careful reader would give. A run of the model over them passes when no more than 10 % of the readings deviate more than
// one anchor. Re-run it whenever AREAS_RUBRIC_VERSION or the model behind `haiku` changes.
import type { Anchor, Reading } from './areas'

// Per phrase: subarea → [h, p]. Subareas not listed are expected at 0.
export type Golden = { text: string; expected: Record<string, readonly [Anchor, Anchor]> }

export const GOLDEN_THRESHOLD = 0.1
export const GOLDEN_TOLERANCE = 1

export const AREAS_GOLDEN: readonly Golden[] = [
  // Hygiene and empty phrases: nothing expected.
  { text: 'Corrige la ortografía y el formato de este párrafo', expected: {} },
  { text: 'Traduce este texto al inglés sin cambiar el sentido', expected: {} },
  { text: 'Hazlo más corto, máximo tres líneas', expected: {} },
  // Growth & Marketing
  { text: 'Compara la conversión de las dos versiones de la página de registro y dime si la diferencia es significativa con este tamaño de muestra', expected: { growth_exp: [2, 2] } },
  { text: 'Escribe tres publicaciones para redes sobre el nuevo servicio de mantenimiento a domicilio', expected: { contenido: [2, 1] } },
  { text: 'Reparte el presupuesto de anuncios del mes entre buscadores y redes según el costo por cliente de cada canal', expected: { performance: [3, 3] } },
  { text: 'Redacta el comunicado de prensa del lanzamiento con una cita del director', expected: { brand: [2, 1] } },
  { text: 'Diseña el modelo de puntuación de leads y el acuerdo de traspaso entre marketing y ventas', expected: { demanda: [3, 3], revops: [1, 2] } },
  // Ventas y Revenue
  { text: 'Crea los campos y las etapas del embudo en el CRM para la nueva línea de seminuevos', expected: { revops: [2, 2] } },
  { text: 'Escribe un mensaje en frío para gerentes de flotillas ofreciendo una demostración', expected: { prospeccion: [2, 1] } },
  { text: 'El cliente dice que está caro; ayúdame a responderle mostrando el ahorro del primer año', expected: { cierre: [2, 2] } },
  { text: 'Prepara la revisión trimestral con esta cuenta mostrando uso, logros y riesgos de renovación', expected: { cs: [2, 2] } },
  { text: 'Clasifica estos comentarios de la encuesta de satisfacción por tema y dime los tres dolores principales', expected: { cx: [2, 2], uxr: [1, 1] } },
  { text: 'Diseña el programa de socios distribuidores con niveles, comisiones y metas', expected: { alianzas: [3, 3] } },
  // Producto y Diseño
  { text: 'Escribe las historias de usuario con criterios de aceptación para el módulo de citas del taller', expected: { gestion_producto: [2, 2] } },
  { text: 'Rediseña la pantalla de registro para que quepa en un teléfono y sea accesible', expected: { ux_ui: [2, 2] } },
  { text: 'Agrupa estas solicitudes de usuarios por tema y número de menciones para la revisión de producto', expected: { product_ops: [2, 1], gestion_producto: [1, 1] } },
  // Ingeniería, Tecnología y Data
  { text: 'Corrige el error que sale al guardar el formulario y agrega una prueba que lo cubra', expected: { software: [2, 2] } },
  { text: 'Despliega el servicio en el servidor con su contenedor, certificado y monitoreo de caídas', expected: { cloud_devops: [2, 2] } },
  { text: 'Revisa este código en busca de inyecciones y secretos expuestos antes de publicarlo', expected: { ciber: [2, 2], software: [1, 1] } },
  { text: 'Haz la consulta de ventas por sucursal y mes con la variación contra el año anterior', expected: { bi: [2, 2] } },
  { text: 'Arma un clasificador de correos por intención y mide su precisión con un set de prueba', expected: { datos_ia: [2, 2], software: [1, 1] } },
  { text: 'La impresora de la sucursal no se conecta a la red; guíame paso a paso', expected: { infra_fisica: [2, 0] } },
  { text: 'Define la arquitectura del sistema separando la ingesta, el cálculo y la vista, con estándares de revisión para el equipo', expected: { software: [3, 3] } },
  // Operaciones y Logística
  { text: 'Documenta el proceso de alta de un cliente en un procedimiento con pasos y responsables', expected: { bizops: [2, 2] } },
  { text: 'Arma el plan de traslados de unidades entre sucursales de esta semana con su transportista', expected: { logistica: [2, 1] } },
  { text: 'Compara estas tres cotizaciones de llantas por costo total y tiempo de entrega', expected: { compras: [2, 2] } },
  { text: 'Arma la lista de entregas de mañana con horario y checklist de cada unidad', expected: { fulfillment: [2, 1] } },
  // Talento y Cultura
  { text: 'Escribe la vacante de asesor de ventas con requisitos, prestaciones y guía de entrevista por competencias', expected: { reclutamiento: [2, 2] } },
  { text: 'Arma el curso de inducción de dos horas con ejercicios y examen final', expected: { aprendizaje: [2, 2] } },
  { text: 'Analiza los resultados de la encuesta de clima por área y dime dónde actuar primero', expected: { exp_empleado: [2, 2] } },
  { text: 'Arma el checklist de alta de un empleado con documentos y accesos', expected: { people_ops: [2, 1] } },
  // Finanzas, Legal y Estrategia
  { text: 'Arma el flujo de caja de las próximas trece semanas con cobranza y pagos', expected: { fpa: [2, 2] } },
  { text: 'Concilia el estado de cuenta contra los depósitos registrados y marca las diferencias', expected: { contabilidad: [2, 2] } },
  { text: 'Revisa este contrato de prestación de servicios y marca las cláusulas de riesgo', expected: { legal: [2, 2] } },
  { text: 'Define las tres apuestas de la empresa para el año y lo que dejamos de hacer', expected: { estrategia: [3, 3] } },
  // R&D
  { text: 'Compara precios y servicios de los cinco competidores principales en una tabla', expected: { mercado: [2, 2] } },
  { text: 'Haz un prototipo rápido que lea una factura con OCR y muestre los campos para ver si sirve', expected: { prototipado: [2, 2], datos_ia: [1, 1], software: [1, 1] } },
  { text: 'Modela la economía unitaria de vender el servicio por suscripción en vez de por evento', expected: { modelos_negocio: [2, 2], fpa: [1, 2] } },
  // Cross-area thinking: the task is of one area, the reasoning of another.
  { text: 'Agrega al formulario un registro de eventos para medir cuántos llegan a cada paso y en qué paso abandonan', expected: { software: [2, 1], growth_exp: [1, 2] } },
  // Referente: teaches the practice or transforms how the company does it. A secondary subarea at 1 tolerates 0 to 2.
  { text: 'Arma el taller para que los gerentes entrevisten por competencias con la misma tarjeta y la guía que usarán todos', expected: { reclutamiento: [4, 4], aprendizaje: [1, 1] } },
  { text: 'Escribe el manual de revisión de código y el taller para que todo el equipo de ingeniería lo aplique', expected: { software: [4, 4], aprendizaje: [1, 1] } },
  { text: 'Plantea pasar del presupuesto anual fijo a un pronóstico continuo para toda la empresa y cómo cambia cada área', expected: { fpa: [4, 4], estrategia: [1, 2] } },
  { text: 'Diseña el cambio de toda la empresa a trabajar con agentes de IA en cada proceso clave, con roles y reglas de uso', expected: { ia_aplicada: [4, 4], datos_ia: [1, 2], estrategia: [1, 1] } },
]

// One unit per (phrase, subarea, reading) where the expected or the model's anchor is above 0.
export type GoldenReport = { units: number; deviated: number; rate: number; passed: boolean; misses: string[] }

export const goldenDeviation = (got: readonly Reading[][], set: readonly Golden[] = AREAS_GOLDEN): GoldenReport => {
  let units = 0
  let deviated = 0
  const misses: string[] = []
  set.forEach((item, i) => {
    const model: Record<string, [number, number]> = {}
    for (const reading of got[i] ?? []) model[reading.s] = [reading.h, reading.p]
    const ids = new Set([...Object.keys(item.expected), ...Object.keys(model)])
    for (const id of ids) {
      const want = item.expected[id] ?? [0, 0]
      const have = model[id] ?? [0, 0]
      for (const k of [0, 1] as const) {
        if (want[k] === 0 && have[k] === 0) continue
        units += 1
        if (Math.abs(want[k] - have[k]) > GOLDEN_TOLERANCE) {
          deviated += 1
          misses.push(`${i + 1}·${id}·${k === 0 ? 'h' : 'p'}: esperado ${want[k]}, modelo ${have[k]}`)
        }
      }
    }
  })
  const rate = units === 0 ? 0 : deviated / units
  return { units, deviated, rate: Math.round(rate * 1000) / 1000, passed: rate <= GOLDEN_THRESHOLD, misses }
}
