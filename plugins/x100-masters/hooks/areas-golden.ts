// The fixed reference set of «Áreas de negocio» (D4; r3: docs/0B_REVISION_CRITERIOS_X100_MASTERS.md §2.1; r4, 0.8.0: one level harder,
// a topic that is only mentioned reads [0, 0] and concrete work with no criterion of the person's own reads e = 1). Synthetic,
// anonymized phrases with the readings a careful reader would give per subarea: o (Ocupación, 0 or 1) and e (Expertise,
// 0 Sin evidencia · 1 Recién egresado · 2 Junior · 3 Semi-senior · 4 Senior · 5 Referente · 6 Doctoral). The long items
// at the end are raw text over 220 characters: the run passes every text through phraseOf, so they also measure what
// PHRASE_MAX cuts. A run passes when no more than 10 % of the readings deviate (o must match; e within one step).
// Re-run it whenever AREAS_RUBRIC_VERSION or the model behind `haiku` changes.
import type { Depth, Reading } from './areas'

// Per phrase: subarea → [o, e]. Subareas not listed are expected at [0, 0].
export type Golden = { text: string; expected: Record<string, readonly [0 | 1, Depth]> }

export const GOLDEN_THRESHOLD = 0.1
export const GOLDEN_TOLERANCE = 1

export const AREAS_GOLDEN: readonly Golden[] = [
  // Hygiene and empty phrases: nothing expected.
  { text: 'Corrige la ortografía y el formato de este párrafo', expected: {} },
  { text: 'Traduce este texto al inglés sin cambiar el sentido', expected: {} },
  { text: 'Hazlo más corto, máximo tres líneas', expected: {} },
  // Growth & Marketing
  { text: 'Compara la conversión de las dos versiones de la página de registro y dime si la diferencia es significativa con este tamaño de muestra', expected: { growth_exp: [1, 2] } },
  { text: 'Escribe tres publicaciones para redes sobre el nuevo servicio de mantenimiento a domicilio', expected: { contenido: [1, 1] } },
  { text: 'Reparte el presupuesto de anuncios del mes entre buscadores y redes según el costo por cliente de cada canal', expected: { performance: [1, 2] } },
  { text: 'Redacta el comunicado de prensa del lanzamiento con una cita del director', expected: { brand: [1, 1] } },
  { text: 'Diseña el modelo de puntuación de leads y el acuerdo de traspaso entre marketing y ventas', expected: { demanda: [1, 1] } },
  // Ventas y Revenue
  { text: 'Crea los campos y las etapas del embudo en el CRM para la nueva línea de seminuevos', expected: { revops: [1, 1] } },
  { text: 'Escribe un mensaje en frío para gerentes de flotillas ofreciendo una demostración', expected: { prospeccion: [1, 1] } },
  { text: 'El cliente dice que está caro; ayúdame a responderle mostrando el ahorro del primer año', expected: { cierre: [1, 2] } },
  { text: 'Prepara la revisión trimestral con esta cuenta mostrando uso, logros y riesgos de renovación', expected: { cs: [1, 2] } },
  { text: 'Clasifica estos comentarios de la encuesta de satisfacción por tema y dime los tres dolores principales', expected: { cx: [1, 1] } },
  { text: 'Diseña el programa de socios distribuidores con niveles, comisiones y metas', expected: { alianzas: [1, 1] } },
  // Producto y Diseño
  { text: 'Escribe las historias de usuario con criterios de aceptación para el módulo de citas del taller', expected: { gestion_producto: [1, 2] } },
  { text: 'Rediseña la pantalla de registro para que quepa en un teléfono y sea accesible', expected: { ux_ui: [1, 1] } },
  { text: 'Agrupa estas solicitudes de usuarios por tema y número de menciones para la revisión de producto', expected: { product_ops: [1, 1] } },
  // Ingeniería, Tecnología y Data
  { text: 'Corrige el error que sale al guardar el formulario y agrega una prueba que lo cubra', expected: { software: [1, 2] } },
  { text: 'Despliega el servicio en el servidor con su contenedor, certificado y monitoreo de caídas', expected: { cloud_devops: [1, 2] } },
  { text: 'Revisa este código en busca de inyecciones y secretos expuestos antes de publicarlo', expected: { ciber: [1, 2] } },
  { text: 'Haz la consulta de ventas por sucursal y mes con la variación contra el año anterior', expected: { bi: [1, 2] } },
  { text: 'Arma un clasificador de correos por intención y mide su precisión con un set de prueba', expected: { datos_ia: [1, 2] } },
  { text: 'La impresora de la sucursal no se conecta a la red; guíame paso a paso', expected: { infra_fisica: [1, 1] } },
  { text: 'Define la arquitectura del sistema separando la ingesta, el cálculo y la vista, con estándares de revisión para el equipo', expected: { software: [1, 3] } },
  // Operaciones y Logística
  { text: 'Documenta el proceso de alta de un cliente en un procedimiento con pasos y responsables', expected: { bizops: [1, 1] } },
  { text: 'Arma el plan de traslados de unidades entre sucursales de esta semana con su transportista', expected: { logistica: [1, 1] } },
  { text: 'Compara estas tres cotizaciones de llantas por costo total y tiempo de entrega', expected: { compras: [1, 2] } },
  { text: 'Arma la lista de entregas de mañana con horario y checklist de cada unidad', expected: { fulfillment: [1, 1] } },
  // Talento y Cultura
  { text: 'Escribe la vacante de asesor de ventas con requisitos, prestaciones y guía de entrevista por competencias', expected: { reclutamiento: [1, 2] } },
  { text: 'Arma el curso de inducción de dos horas con ejercicios y examen final', expected: { aprendizaje: [1, 1] } },
  { text: 'Analiza los resultados de la encuesta de clima por área y dime dónde actuar primero', expected: { exp_empleado: [1, 1] } },
  { text: 'Arma el checklist de alta de un empleado con documentos y accesos', expected: { people_ops: [1, 1] } },
  // Finanzas, Legal y Estrategia
  { text: 'Arma el flujo de caja de las próximas trece semanas con cobranza y pagos', expected: { fpa: [1, 2] } },
  { text: 'Concilia el estado de cuenta contra los depósitos registrados y marca las diferencias', expected: { contabilidad: [1, 2] } },
  { text: 'Revisa este contrato de prestación de servicios y marca las cláusulas de riesgo', expected: { legal: [1, 2] } },
  { text: 'Define las tres apuestas de la empresa para el año y lo que dejamos de hacer', expected: { estrategia: [1, 3] } },
  // R&D
  { text: 'Compara precios y servicios de los cinco competidores principales en una tabla', expected: { mercado: [1, 1] } },
  { text: 'Haz un prototipo rápido que lea una factura con OCR y muestre los campos para ver si sirve', expected: { prototipado: [1, 1] } },
  { text: 'Modela la economía unitaria de vender el servicio por suscripción en vez de por evento', expected: { modelos_negocio: [1, 2] } },
  // r4: mentioning a topic does not score. Nothing expected (o = 0, e = 0 everywhere).
  { text: 'Tengo que ver lo de los impuestos con el contador la próxima semana', expected: {} },
  { text: '¿Qué es un MQL?', expected: {} },
  { text: 'Necesito una campaña para el lanzamiento, luego te doy los detalles', expected: {} },
  { text: 'Estoy pensando en el presupuesto del año y en contratar a alguien de ventas', expected: {} },
  { text: 'Hablemos de marketing y de producto cuando tengas un rato', expected: {} },
  // The three subareas of 0.8.0.
  { text: 'Arma el cronograma de la apertura de la sucursal con hitos, responsables y la dependencia entre la compra del equipo y la obra', expected: { pmo: [1, 2] } },
  { text: 'Arma el formato de inspección de entrega de unidades con los puntos a revisar y el criterio de aceptación de cada uno', expected: { calidad: [1, 2] } },
  { text: 'Escribe el guion de un video corto para mostrar el taller, con tomas y texto en pantalla', expected: { creativo: [1, 1] } },
  // o = 0 with e > 0: the task is of one area, the knowledge shown is of another.
  { text: 'Agrega al formulario un registro de eventos para medir cuántos llegan a cada paso y en qué paso abandonan', expected: { software: [1, 2], growth_exp: [0, 2] } },
  { text: 'Redacta el correo de seguimiento para el cliente y no prometas fecha de entrega: con el contrato actual cualquier retraso nos expone a penalización por incumplimiento', expected: { cierre: [1, 2], legal: [0, 3] } },
  // The deliverable does not lift e: a workshop, a manual or a company-wide plan without criteria is 1 or 2 (r2 read 4).
  { text: 'Arma el taller para que los gerentes entrevisten por competencias con la misma tarjeta y la guía que usarán todos', expected: { reclutamiento: [1, 1] } },
  { text: 'Escribe el manual de revisión de código y el taller para que todo el equipo de ingeniería lo aplique', expected: { software: [1, 1] } },
  { text: 'Plantea pasar del presupuesto anual fijo a un pronóstico continuo para toda la empresa y cómo cambia cada área', expected: { fpa: [1, 2] } },
  { text: 'Diseña el cambio de toda la empresa a trabajar con agentes de IA en cada proceso clave, con roles y reglas de uso', expected: { ia_aplicada: [1, 1] } },
  // Semi-senior to Doctoral with knowledge: short ones first, then raw prompts over 220 characters.
  { text: 'Para la vacante de asesor, compara candidatos solo por conversión en su empleo anterior y por la prueba de rol; excluye años de experiencia porque no predicen ventas aquí', expected: { reclutamiento: [1, 3] } },
  { text: 'Al conciliar, separa los depósitos de 2025 que entraron en enero: si los registras en el mes del banco se infla el ingreso de este año y el SAT lo cruza con el CFDI; deja una partida en tránsito y documenta el criterio en la póliza', expected: { contabilidad: [1, 4] } },
  { text: '¿El lift de 12 % de la prueba A/B se sostiene si controlo estacionalidad y efecto novedad? Antes de escalar quiero ver la cohorte de la semana 3 contra la de la semana 1, porque con este tráfico el poder estadístico apenas llega a 0,6 y el riesgo es declarar ganador un falso positivo que luego baje la retención a 30 días.', expected: { growth_exp: [1, 5] } },
  { text: 'Agrega el límite de intentos al inicio de sesión, pero no por IP: detrás del proxy de la sucursal todos comparten la misma y bloquearías a 40 personas a la vez. Hazlo por cuenta con retroceso exponencial, registra cada bloqueo para auditoría y deja fuera el endpoint de salud del monitoreo; la renuncia es algo más de fricción para quien olvida la contraseña a cambio de cortar el relleno de credenciales.', expected: { ciber: [1, 4] } },
  { text: 'Cuando el cliente de flotilla diga que está caro, no bajes el precio de entrada: ofrece el plan de mantenimiento prepagado, que en nuestra experiencia mueve el cierre de 22 % a 31 % y protege el margen, porque el descuento directo se vuelve el precio de referencia para la renovación del año siguiente. Si pide más de 5 % de descuento, que lo apruebe gerencia y quede registrado en el CRM.', expected: { cierre: [1, 4] } },
  { text: 'No uses el promedio móvil para el pronóstico de cobranza: en diciembre y enero rompe porque el patrón de pago de las flotillas cambia con su cierre fiscal. Modela por cohorte de facturación con días de atraso por segmento; supongo 15 % de clientes en más de 60 días y un costo de capital de 1,2 % mensual, así cada punto de atraso nos cuesta unos 180 mil pesos al trimestre. Si el error del pronóstico pasa de 8 % dos meses seguidos, volvemos al modelo simple.', expected: { fpa: [1, 5] } },
  { text: 'La caída de conversión no es del equipo de ventas: desde que el tiempo de respuesta al lead pasó de 15 minutos a 3 horas, la tasa de contacto bajó a la mitad, y eso explica casi todo el hueco. Antes de cambiar comisiones, cruza el tiempo de primera respuesta con la etapa perdida por sucursal; si la relación no se sostiene en las sucursales con turno nocturno, mi hipótesis está mal.', expected: { revops: [1, 5] } },
  { text: 'Propongo medir la deriva del clasificador de intención con un índice propio: la divergencia entre la distribución de confianza de esta semana y la del set de referencia, ponderada por el costo de cada error. Lo comparé con PSI y con las pruebas de dos muestras de la literatura y en nuestros datos detecta la deriva dos semanas antes. Para probar que está mal: si en tres meses no anticipa ninguna caída de precisión mayor a 3 puntos, lo descartamos.', expected: { datos_ia: [1, 6] } },
]

// One unit per (phrase, subarea, reading) where the expected or the model's value is above 0. `o` must match exactly;
// `e` deviates when it is more than GOLDEN_TOLERANCE steps away. `deep` is the subset of units expected at e ≥ 4.
export type GoldenPart = { units: number; deviated: number; rate: number }
export type GoldenReport = GoldenPart & { passed: boolean; o: GoldenPart; e: GoldenPart; deep: GoldenPart; misses: string[] }

const part = (units: number, deviated: number): GoldenPart => ({ units, deviated, rate: units === 0 ? 0 : Math.round((deviated / units) * 1000) / 1000 })

export const goldenDeviation = (got: readonly Reading[][], set: readonly Golden[] = AREAS_GOLDEN): GoldenReport => {
  // [units, deviated] per reading.
  const count: Record<'o' | 'e' | 'deep', [number, number]> = { o: [0, 0], e: [0, 0], deep: [0, 0] }
  const misses: string[] = []
  set.forEach((item, i) => {
    const model: Record<string, [number, number]> = {}
    for (const reading of got[i] ?? []) model[reading.s] = [reading.o, reading.e]
    const ids = new Set([...Object.keys(item.expected), ...Object.keys(model)])
    for (const id of ids) {
      const want = item.expected[id] ?? [0, 0]
      const have = model[id] ?? [0, 0]
      if (want[0] !== 0 || have[0] !== 0) {
        count.o[0] += 1
        if (want[0] !== have[0]) {
          count.o[1] += 1
          misses.push(`${i + 1}·${id}·o: esperado ${want[0]}, modelo ${have[0]}`)
        }
      }
      if (want[1] !== 0 || have[1] !== 0) {
        const off = Math.abs(want[1] - have[1]) > GOLDEN_TOLERANCE
        count.e[0] += 1
        if (want[1] >= 4) count.deep[0] += 1
        if (off) {
          count.e[1] += 1
          if (want[1] >= 4) count.deep[1] += 1
          misses.push(`${i + 1}·${id}·e: esperado ${want[1]}, modelo ${have[1]}`)
        }
      }
    }
  })
  const all = part(count.o[0] + count.e[0], count.o[1] + count.e[1])
  return { ...all, passed: all.rate <= GOLDEN_THRESHOLD, o: part(count.o[0], count.o[1]), e: part(count.e[0], count.e[1]), deep: part(count.deep[0], count.deep[1]), misses }
}
