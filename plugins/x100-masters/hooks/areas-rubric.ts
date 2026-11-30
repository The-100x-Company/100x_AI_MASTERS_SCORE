// The anchored rubric of «Áreas de negocio» (docs/0A_CHECKLIST_X100_MASTERS.md, D4; r3: docs/0B_REVISION_CRITERIOS_X100_MASTERS.md
// §2.1; r4 = r3 one level harder, docs/0B_LINEA_BASE_X100_MASTERS.md §6). Per subarea: what the work looks like, how the area reasons, and anonymized examples. The model gives two
// independent readings per phrase and subarea: o (Ocupación: the phrase IS work of that subarea, 0 or 1) and e
// (Expertise, 0 to 6: what the person shows they know). areas.ts computes the scores. Changing anything that the
// model reads here means a new AREAS_RUBRIC_VERSION: every install then redoes its deep calculation.
import type { ModelTextBlock } from 'claude-code'

// r4 (0.8.0, one level harder): a mentioned topic no longer scores, and e = 1 needs concrete work with the person's own context.
export const AREAS_RUBRIC_VERSION = 'r4'

// The 0-100 value of each Expertise reading e = 0..6 (§2.1).
export const EXPERTISE_VALUES = [0, 10, 25, 45, 70, 90, 100] as const
export const EXPERTISE_NAMES = ['Sin evidencia', 'Recién egresado', 'Junior', 'Semi-senior', 'Senior', 'Referente', 'Doctoral'] as const

// The seniority names of the five 0-100 Expertise bands (areas.ts levelOf). Doctoral is a mark at 95+, not a band.
export const ANCHOR_NAMES = ['Sin evidencia', 'Junior', 'Semi-senior', 'Senior', 'Referente'] as const

export type SubRubric = {
  id: string
  // What doing the work looks like, and what thinking like the area looks like.
  hace: string
  piensa: string
  // r2 anchors of «hace», Junior to Referente. Kept as data; since r3 the model does not read them (they rewarded the verb).
  anclas: readonly [string, string, string, string]
  // Two anonymized prompts per r2 anchor, 0 to 4. The first pair holds near misses from a neighbor area: r3 shows it as
  // «no es de esta subárea» and the rest without an anchor number.
  ejemplos: readonly [readonly [string, string], readonly [string, string], readonly [string, string], readonly [string, string], readonly [string, string]]
}

export const AREAS_RUBRIC: readonly SubRubric[] = [
  // ── Growth & Marketing ──
  {
    id: 'growth_exp',
    hace: 'Diseña, corre o analiza experimentos de crecimiento: pruebas A/B, embudos, activación, retención, referidos.',
    piensa: 'Habla en hipótesis, métricas norte, tamaño de muestra, cohortes y velocidad de iteración.',
    anclas: ['Pregunta qué es un A/B o qué métrica mirar', 'Arma o analiza una prueba o un embudo concreto', 'Define el sistema de experimentación, la métrica norte o la cartera de pruebas', 'Enseña a otros a experimentar o cambia cómo decide la empresa con datos'],
    ejemplos: [
      ['Revisa la ortografía del correo de bienvenida', 'Traduce esta landing al inglés'],
      ['¿Qué es una prueba A/B?', 'Explícame qué significa tasa de activación'],
      ['Compara la conversión de las dos versiones del registro y dime si la diferencia es significativa', 'Arma el embudo de registro a primera compra con las caídas por paso'],
      ['Diseña la cartera de experimentos del trimestre priorizada por impacto, confianza y esfuerzo', 'Define nuestra métrica norte y los tres indicadores que la mueven'],
      ['Arma el taller para que cada área proponga y lea sus propias pruebas A/B', 'Escribe el manual de experimentación que usará toda la empresa, con plantillas y reglas de decisión'],
    ],
  },
  {
    id: 'demanda',
    hace: 'Genera prospectos para ventas: campañas de captación, formularios, nutrición, calificación de leads, eventos.',
    piensa: 'Piensa en MQL, costo por lead, etapas del embudo comercial y traspaso a ventas.',
    anclas: ['Menciona leads o campañas de pasada', 'Arma una campaña, un flujo de nutrición o una calificación de leads', 'Define la estrategia de demanda, el modelo de calificación o las metas de pipeline', 'Forma al equipo en generación de demanda o rediseña el modelo de embudo de la empresa'],
    ejemplos: [
      ['Escribe el guion para la llamada de cierre', 'Corrige el formato de esta tabla de precios'],
      ['¿Qué diferencia hay entre un MQL y un SQL?', 'Dame ideas generales para conseguir más clientes'],
      ['Escribe la secuencia de cinco correos de nutrición para quienes bajaron la guía', 'Arma el formulario de captura con los campos para calificar al lead'],
      ['Diseña el modelo de puntuación de leads y el acuerdo de traspaso con ventas', 'Define cuántos leads por canal necesitamos al mes para llegar a la meta de ventas'],
      ['Prepara la capacitación para que ventas y marketing califiquen leads con el mismo criterio', 'Rediseña el embudo de la empresa pasando de campañas sueltas a un sistema de demanda siempre encendido'],
    ],
  },
  {
    id: 'brand',
    hace: 'Cuida la marca y la comunicación: posicionamiento, mensajes clave, tono, prensa, comunicados, crisis.',
    piensa: 'Piensa en percepción, consistencia de marca, públicos y narrativa.',
    anclas: ['Pregunta por el tono o la marca de forma general', 'Redacta un comunicado, un mensaje clave o una guía de tono', 'Define el posicionamiento, la arquitectura de marca o el plan de comunicación', 'Enseña la marca a otros o transforma el posicionamiento de la empresa'],
    ejemplos: [
      ['Programa la publicación de mañana en redes', 'Calcula el costo por clic de la campaña'],
      ['¿Qué es el posicionamiento de marca?', '¿Este logo se ve bien?'],
      ['Redacta el comunicado de prensa del lanzamiento con citas del director', 'Escribe la guía de tono de voz con ejemplos de qué sí y qué no'],
      ['Define el posicionamiento frente a los tres competidores y los mensajes por público', 'Diseña el plan de comunicación de crisis con voceros y escenarios'],
      ['Arma el curso de marca para que cualquier persona escriba con nuestro tono', 'Plantea el reposicionamiento de la marca para entrar a un segmento nuevo y cómo lo vivirán todas las áreas'],
    ],
  },
  {
    id: 'contenido',
    hace: 'Crea contenido y comunidad: blog, redes, boletines, video, guiones, moderación y conversación con la comunidad.',
    piensa: 'Piensa en calendario editorial, formatos, engagement y temas que le importan a la audiencia.',
    anclas: ['Pide una idea suelta de publicación', 'Escribe piezas, guiones o el calendario de publicaciones', 'Define la estrategia editorial, los pilares de contenido o el modelo de comunidad', 'Forma creadores o transforma el modelo editorial de la empresa'],
    ejemplos: [
      ['Arma el comunicado oficial para la prensa', 'Ajusta la puja de los anuncios'],
      ['Dame una idea para un post', '¿Qué es un pilar de contenido?'],
      ['Escribe tres publicaciones para redes sobre el nuevo servicio con su texto alterno', 'Haz el guion de un video corto de sesenta segundos explicando el proceso'],
      ['Define los pilares de contenido y el calendario editorial del trimestre por canal', 'Diseña el programa de embajadores de la comunidad con niveles y recompensas'],
      ['Escribe la guía para que cada área publique contenido sin pasar por marketing', 'Rediseña el modelo editorial para que la comunidad cree la mitad del contenido'],
    ],
  },
  {
    id: 'performance',
    hace: 'Opera medios pagados: campañas en buscadores y redes, pujas, audiencias, creativos, atribución, presupuesto.',
    piensa: 'Piensa en CPA, ROAS, CAC, atribución y asignación de presupuesto por canal.',
    anclas: ['Pregunta qué es el ROAS o cómo funciona un anuncio', 'Arma, ajusta o analiza campañas pagadas', 'Define la mezcla de medios, el modelo de atribución o el presupuesto por canal', 'Enseña medios pagados o transforma cómo se asigna la inversión en la empresa'],
    ejemplos: [
      ['Escribe el artículo del blog de esta semana', 'Arma el embudo de registro del producto'],
      ['¿Qué significa ROAS?', '¿Conviene anunciarse en redes?'],
      ['Analiza el reporte de campañas y dime qué anuncios pausar por costo por adquisición', 'Crea tres variantes de anuncio para la audiencia de remarketing'],
      ['Reparte el presupuesto del mes entre buscadores y redes según el costo por cliente de cada canal', 'Define el modelo de atribución que usaremos y cómo leerlo'],
      ['Prepara la clase para que el equipo lea el reporte de campañas y decida solo qué pausar', 'Diseña el cambio de presupuesto fijo por canal a un modelo de inversión por retorno para toda la empresa'],
    ],
  },
  // ── Ventas y Revenue ──
  {
    id: 'revops',
    hace: 'Opera la máquina de ingresos: CRM, etapas del pipeline, pronóstico, reglas de asignación, tableros comerciales.',
    piensa: 'Piensa en datos limpios del CRM, conversión por etapa, velocidad del pipeline y procesos repetibles.',
    anclas: ['Menciona el CRM o el pipeline de pasada', 'Configura el CRM, limpia datos o arma un tablero comercial', 'Diseña el proceso comercial de punta a punta, el pronóstico o las reglas de asignación', 'Enseña la operación comercial o transforma el modelo de ingresos de punta a punta'],
    ejemplos: [
      ['Escribe el correo de seguimiento a este cliente', 'Prepárame para la reunión de negociación'],
      ['¿Qué es un pipeline de ventas?', '¿Qué CRM me recomiendas?'],
      ['Crea los campos y etapas del embudo en el CRM para la nueva línea de negocio', 'Arma el tablero de conversión por etapa y por vendedor'],
      ['Diseña el proceso comercial completo con etapas, criterios de salida y responsables', 'Define el modelo de pronóstico de ventas por probabilidad de etapa'],
      ['Escribe el manual del CRM para que cada gerente configure y lea su propio embudo', 'Rediseña la operación de ingresos uniendo marketing, ventas y postventa en un solo proceso y una sola fuente de datos'],
    ],
  },
  {
    id: 'prospeccion',
    hace: 'Busca clientes nuevos: listas de prospectos, contacto en frío, secuencias, calificación inicial, agendar citas.',
    piensa: 'Piensa en perfil de cliente ideal, cadencias, tasa de respuesta y citas agendadas.',
    anclas: ['Pregunta cómo prospectar en general', 'Escribe mensajes en frío, arma listas o secuencias de contacto', 'Define el perfil de cliente ideal, las cadencias y las metas de citas del equipo', 'Forma prospectadores o transforma el método de prospección del equipo'],
    ejemplos: [
      ['Arma la presentación para el cierre con el cliente', 'Calcula la comisión del vendedor'],
      ['¿Qué es la prospección en frío?', '¿Cuántos mensajes debo mandar al día?'],
      ['Escribe un mensaje en frío para gerentes de flotillas que ofrezca una demostración', 'Arma la lista de empresas del sector logístico de la ciudad con su tamaño'],
      ['Define el perfil de cliente ideal y la cadencia de ocho toques para el equipo', 'Diseña las metas semanales de citas por vendedor y cómo medirlas'],
      ['Arma el entrenamiento de prospección para asesores nuevos con ejercicios y evaluación', 'Cambia el método del equipo de llamadas en frío a prospección por señales de compra y explica cómo migrar'],
    ],
  },
  {
    id: 'cierre',
    hace: 'Cierra ventas: propuestas, cotizaciones, manejo de objeciones, negociación, contratos comerciales.',
    piensa: 'Piensa en el proceso de decisión del cliente, valor percibido, objeciones y próximos pasos.',
    anclas: ['Menciona una venta o cotización de pasada', 'Arma una propuesta, maneja objeciones o negocia un trato', 'Define la metodología de cierre, la política de descuentos o el guion del equipo', 'Enseña a cerrar o transforma la metodología comercial de la empresa'],
    ejemplos: [
      ['Arma la lista de prospectos para la semana', 'Configura las etapas del CRM'],
      ['¿Qué es una objeción de precio?', 'Explícame qué es una cotización'],
      ['El cliente dice que está caro; ayúdame a responderle mostrando el ahorro del primer año', 'Arma la propuesta comercial con tres opciones de paquete'],
      ['Define la política de descuentos por volumen y quién los autoriza', 'Diseña la metodología de cierre del equipo con preguntas por etapa'],
      ['Prepara el taller de manejo de objeciones con casos reales anonimizados para todo el equipo', 'Diseña la nueva metodología de venta consultiva y cómo certificar a cada vendedor'],
    ],
  },
  {
    id: 'alianzas',
    hace: 'Desarrolla negocios y alianzas: socios, distribuidores, convenios, canales indirectos, co-ventas.',
    piensa: 'Piensa en beneficio mutuo, acuerdos de reparto, ecosistema y apalancamiento de terceros.',
    anclas: ['Pregunta qué es una alianza', 'Prepara una propuesta a un socio o un convenio', 'Define la estrategia de canales y alianzas, los términos y el modelo de reparto', 'Forma al equipo en alianzas o transforma el modelo de canales de la empresa'],
    ejemplos: [
      ['Escribe el mensaje en frío para un prospecto', 'Revisa la factura del proveedor'],
      ['¿Qué es un programa de socios?', '¿Qué significa canal indirecto?'],
      ['Prepara la propuesta de convenio con una aseguradora para ofrecer pólizas a nuestros clientes', 'Arma la presentación para un distribuidor regional'],
      ['Diseña el programa de socios con niveles, comisiones y metas', 'Define con qué tipo de aliados conviene crecer y qué términos ofrecer'],
      ['Escribe la guía para que cualquier gerente negocie un convenio con los mismos términos base', 'Plantea pasar de venta directa a un ecosistema de socios y qué cambia en cada área'],
    ],
  },
  {
    id: 'cs',
    hace: 'Hace éxito del cliente: arranque, adopción, renovaciones, salud de cuentas, expansión, prevención de bajas.',
    piensa: 'Piensa en retención, valor logrado por el cliente, señales de riesgo y expansión.',
    anclas: ['Menciona la retención de pasada', 'Atiende cuentas: arranques, revisiones, renovaciones o riesgos', 'Define el modelo de éxito del cliente, la salud de cuentas y las metas de retención', 'Enseña éxito del cliente o transforma el modelo de servicio a cuentas'],
    ejemplos: [
      ['Responde esta queja en redes', 'Escribe el mensaje en frío'],
      ['¿Qué es el churn?', '¿Qué hace un customer success?'],
      ['Prepara la revisión trimestral con este cliente mostrando el uso y los logros', 'Escribe el plan de arranque de los primeros treinta días para la cuenta nueva'],
      ['Define el índice de salud de cuentas y las acciones por nivel de riesgo', 'Diseña el proceso de renovación y expansión con responsables y tiempos'],
      ['Arma la capacitación para que cada asesor lleve su cartera con el índice de salud', 'Rediseña el modelo de atención a cuentas pasando de reactivo a proactivo en toda la empresa'],
    ],
  },
  {
    id: 'cx',
    hace: 'Cuida la experiencia del cliente: atención, quejas, encuestas de satisfacción, viaje del cliente, puntos de contacto.',
    piensa: 'Piensa en el viaje del cliente, NPS, tiempos de respuesta y fricciones en cada punto de contacto.',
    anclas: ['Pregunta qué es el NPS', 'Responde quejas, analiza encuestas o mejora un punto de contacto', 'Diseña el viaje del cliente, el modelo de servicio o los estándares de atención', 'Forma en experiencia del cliente o transforma la cultura de servicio'],
    ejemplos: [
      ['Prepara la renovación del contrato anual', 'Escribe el anuncio de la nueva sucursal'],
      ['¿Qué es el NPS?', '¿Cómo se mide la satisfacción?'],
      ['Clasifica estos comentarios de la encuesta por tema y dime los tres dolores principales', 'Responde a este cliente molesto por la demora en la entrega'],
      ['Mapea el viaje del cliente desde la cotización hasta la postventa con fricciones y dueños', 'Define los estándares de atención y tiempos de respuesta por canal'],
      ['Prepara el curso de experiencia del cliente para todo el personal de mostrador', 'Diseña el programa para que toda la empresa se mida por la experiencia del cliente y no solo por ventas'],
    ],
  },
  // ── Producto y Diseño ──
  {
    id: 'gestion_producto',
    hace: 'Gestiona producto: problemas del usuario, requisitos, historias, priorización, hoja de ruta, lanzamientos.',
    piensa: 'Piensa en el problema antes que la solución, criterios de aceptación, impacto y priorización.',
    anclas: ['Menciona una función o la hoja de ruta de pasada', 'Escribe requisitos, historias o prioriza una lista', 'Define la visión, la estrategia o la hoja de ruta del producto', 'Enseña gestión de producto o transforma cómo la empresa decide qué construir'],
    ejemplos: [
      ['Arregla este error de compilación', 'Diseña el botón de pago'],
      ['¿Qué es un product manager?', '¿Qué es una historia de usuario?'],
      ['Escribe las historias de usuario con criterios de aceptación para el módulo de citas', 'Prioriza estas diez solicitudes por impacto y esfuerzo'],
      ['Define la hoja de ruta del semestre a partir de los tres problemas principales de los usuarios', 'Escribe la visión del producto y qué no vamos a construir'],
      ['Escribe la guía para que cada área presente sus problemas como oportunidades de producto', 'Cambia la forma en que la empresa decide qué construir, de pedidos de directores a evidencia de usuarios'],
    ],
  },
  {
    id: 'product_ops',
    hace: 'Opera el proceso de producto: ceremonias, herramientas, retroalimentación de usuarios, métricas de uso, lanzamientos.',
    piensa: 'Piensa en procesos repetibles para el equipo de producto y en datos de uso confiables.',
    anclas: ['Menciona el proceso de producto de pasada', 'Organiza retroalimentación, notas de versión o métricas de uso', 'Diseña el sistema operativo de producto: rituales, herramientas y flujos', 'Forma en operación de producto o transforma el sistema de trabajo del equipo de producto'],
    ejemplos: [
      ['Escribe el código del formulario', 'Haz el diseño de la pantalla de inicio'],
      ['¿Qué hace product ops?', '¿Qué son las notas de versión?'],
      ['Agrupa estas solicitudes de usuarios por tema y por número de menciones', 'Escribe las notas de la versión de esta semana para clientes'],
      ['Diseña el flujo de retroalimentación desde soporte hasta la hoja de ruta con responsables', 'Define los rituales y tableros del equipo de producto'],
      ['Arma el manual de rituales y herramientas para equipos de producto nuevos', 'Rediseña el sistema operativo de producto para que cuatro equipos trabajen con el mismo ritmo'],
    ],
  },
  {
    id: 'ux_ui',
    hace: 'Diseña interfaces y experiencias: flujos, pantallas, componentes, accesibilidad, sistema de diseño.',
    piensa: 'Piensa en el usuario, jerarquía visual, usabilidad, consistencia y accesibilidad.',
    anclas: ['Opina sobre cómo se ve algo', 'Diseña o corrige pantallas, flujos o componentes', 'Define el sistema de diseño, los principios o la arquitectura de información', 'Enseña diseño o transforma el sistema de diseño de la empresa'],
    ejemplos: [
      ['Optimiza la consulta a la base de datos', 'Escribe el texto del anuncio'],
      ['¿Se ve bien este color?', '¿Qué es UX?'],
      ['Rediseña la pantalla de registro para que quepa en un teléfono y sea accesible', 'Haz que la tabla tenga filtros y que no salte al expandir una fila'],
      ['Define los tokens y componentes del sistema de diseño con sus reglas de uso', 'Reorganiza la navegación de la app según las tareas principales del usuario'],
      ['Prepara la guía para que cualquier persona arme pantallas con el sistema de diseño', 'Plantea migrar todas las apps a un solo sistema de diseño y cómo hacerlo sin frenar entregas'],
    ],
  },
  {
    id: 'creativo',
    hace: 'Produce piezas visuales y audiovisuales: gráficos, presentaciones, fotos, video, edición, guiones y guías visuales de marca.',
    piensa: 'Piensa en jerarquía visual, composición, color, tipografía, formatos por canal, ritmo del video y consistencia con la identidad.',
    anclas: ['Pregunta qué hace bueno a un diseño', 'Arma una pieza, una presentación o un guion de video concreto', 'Define el sistema visual, la guía de formatos o la dirección creativa de una campaña', 'Enseña dirección visual a otros o transforma cómo la empresa produce contenido visual'],
    ejemplos: [
      ['Programa la publicación de mañana en redes', 'Redacta el comunicado de prensa del lanzamiento'],
      ['¿Qué es un moodboard?', '¿Este color se ve bien?'],
      ['Arma la presentación de resultados del trimestre con una idea por lámina y gráficos legibles', 'Escribe el guion de un video corto para mostrar el taller, con tomas y texto en pantalla'],
      ['Define la guía de formatos por canal con tamaños, márgenes seguros, tipografías y reglas de color para cada pieza', 'Diseña el sistema de plantillas de publicaciones para que cada campaña conserve la misma jerarquía visual'],
      ['Arma el taller para que cualquier área produzca sus piezas con las plantillas y las revise contra la guía visual', 'Plantea pasar la producción visual de encargos sueltos a un banco de piezas reutilizables con responsables y tiempos para toda la empresa'],
    ],
  },
  // ── Ingeniería, Tecnología y Data ──
  {
    id: 'software',
    hace: 'Desarrolla software: código, pruebas, depuración, integraciones, automatizaciones con código, revisiones.',
    piensa: 'Piensa en arquitectura, casos borde, pruebas, deuda técnica y mantenibilidad.',
    anclas: ['Pregunta qué hace un fragmento de código o un concepto', 'Escribe, corrige o prueba código e integraciones', 'Define la arquitectura, los estándares o la estrategia técnica', 'Enseña ingeniería o transforma cómo construye software la empresa'],
    ejemplos: [
      ['Haz una tabla con las ventas del mes', 'Escribe un correo para el equipo'],
      ['¿Qué es una API?', 'Explícame qué hace esta función'],
      ['Corrige el error que sale al guardar el formulario y agrega una prueba', 'Conecta el webhook del CRM con la base de datos y maneja los reintentos'],
      ['Define la arquitectura del sistema separando la ingesta, el cálculo y la vista', 'Escribe los estándares de código y revisión que seguirá el equipo'],
      ['Escribe la guía de revisión de código y el taller para que el equipo la aplique', 'Diseña la migración de la empresa a desarrollo con agentes, con estándares, pruebas y roles nuevos'],
    ],
  },
  {
    id: 'cloud_devops',
    hace: 'Opera infraestructura en la nube y DevOps: despliegues, contenedores, CI/CD, servidores, monitoreo, costos de nube.',
    piensa: 'Piensa en disponibilidad, automatización de despliegues, observabilidad y costo de infraestructura.',
    anclas: ['Pregunta qué es la nube o un contenedor', 'Despliega, configura servidores, pipelines o monitoreo', 'Diseña la plataforma, la estrategia de despliegue o la arquitectura de nube', 'Forma en DevOps o transforma la plataforma de la empresa'],
    ejemplos: [
      ['Arregla el estilo del botón', 'Haz el análisis de ventas'],
      ['¿Qué es Docker?', '¿Qué significa CI/CD?'],
      ['Despliega el servicio en el servidor con su contenedor y certificado', 'Arma el pipeline que corra las pruebas antes de publicar'],
      ['Diseña la arquitectura de nube con entornos de pruebas y producción separados', 'Define la estrategia de respaldos, monitoreo y alertas de la plataforma'],
      ['Arma el taller para que cada equipo despliegue solo con el pipeline compartido', 'Plantea migrar todos los servicios a una plataforma interna común y el plan por etapas'],
    ],
  },
  {
    id: 'infra_fisica',
    hace: 'Opera infraestructura física y redes: equipos, cableado, Wi-Fi, servidores locales, telefonía, inventario de hardware.',
    piensa: 'Piensa en conectividad, continuidad, inventario de equipos y soporte en sitio.',
    anclas: ['Pregunta por un equipo o la red de pasada', 'Configura equipos, redes o resuelve fallas de conectividad', 'Diseña la red, el estándar de equipos o el plan de continuidad física', 'Enseña soporte de redes o transforma la infraestructura física de la empresa'],
    ejemplos: [
      ['Despliega la app en la nube', 'Escribe la política de contraseñas'],
      ['¿Qué es un router?', '¿Qué computadora me compro?'],
      ['La impresora de la sucursal no se conecta a la red; guíame paso a paso', 'Arma el inventario de computadoras con su estado y responsable'],
      ['Diseña la red de las sucursales con enlaces de respaldo', 'Define el estándar de equipos por puesto y su ciclo de reemplazo'],
      ['Escribe la guía para que el encargado de cada sucursal resuelva fallas comunes de red', 'Diseña el cambio de toda la red de sucursales a un modelo administrado centralmente'],
    ],
  },
  {
    id: 'ciber',
    hace: 'Cuida la ciberseguridad: accesos, secretos, vulnerabilidades, políticas, incidentes, cumplimiento de seguridad.',
    piensa: 'Piensa en mínimo privilegio, superficie de ataque, amenazas y trazabilidad.',
    anclas: ['Pregunta si algo es seguro', 'Revisa vulnerabilidades, accesos o secretos, o atiende un incidente', 'Define la política de seguridad, el modelo de amenazas o el programa de cumplimiento', 'Forma en seguridad o transforma la cultura de seguridad de la empresa'],
    ejemplos: [
      ['Configura el Wi-Fi de la oficina', 'Revisa el contrato del proveedor'],
      ['¿Es seguro usar esta app?', '¿Qué es el phishing?'],
      ['Revisa este código en busca de inyecciones y secretos expuestos', 'Quita los accesos de quien salió de la empresa en todos los sistemas'],
      ['Define la política de accesos por grupos y la rotación de secretos', 'Haz el modelo de amenazas de la plataforma y prioriza los riesgos'],
      ['Prepara la capacitación anual de seguridad para todo el personal con simulacros', 'Diseña el programa para pasar de seguridad reactiva a confianza cero en toda la empresa'],
    ],
  },
  {
    id: 'datos_ia',
    hace: 'Hace ciencia de datos e IA: modelos, predicciones, clasificaciones, prompts de sistemas, evaluación de modelos.',
    piensa: 'Piensa en datos de entrenamiento, sesgo, métricas de evaluación y error del modelo.',
    anclas: ['Pregunta qué es un modelo o la IA', 'Entrena, evalúa o integra un modelo o un clasificador', 'Diseña el sistema de IA, la estrategia de datos o el marco de evaluación', 'Enseña ciencia de datos o transforma cómo la empresa usa la IA'],
    ejemplos: [
      ['Haz el tablero de ventas por sucursal', 'Corrige la fórmula de la hoja'],
      ['¿Qué es el aprendizaje automático?', '¿Qué modelo de IA es mejor?'],
      ['Arma un clasificador de correos por intención y mide su precisión con un set de prueba', 'Escribe el prompt del extractor de facturas con su salida en JSON y confianza por campo'],
      ['Diseña el marco de evaluación con set de referencia y umbral de desviación para el modelo', 'Define la estrategia de datos para entrenar el pronóstico de demanda'],
      ['Arma el curso para que cada área construya y evalúe sus propios clasificadores', 'Plantea el modelo de gobierno de IA de la empresa con roles, evaluación y reglas de uso'],
    ],
  },
  {
    id: 'bi',
    hace: 'Hace inteligencia de negocio: consultas, tableros, reportes, KPIs, modelos de datos para decidir.',
    piensa: 'Piensa en definiciones únicas de métricas, cortes, tendencias y lectura para el negocio.',
    anclas: ['Pide un dato suelto', 'Escribe consultas, arma tablas, tableros o reportes', 'Define el modelo de métricas, la capa semántica o el sistema de reportes', 'Forma en análisis de datos o transforma la cultura de métricas de la empresa'],
    ejemplos: [
      ['Entrena un modelo de predicción', 'Escribe el correo del reporte'],
      ['¿Cuánto vendimos ayer?', '¿Qué es un KPI?'],
      ['Haz la consulta de ventas por sucursal y mes con la variación contra el año anterior', 'Arma el tablero de cobranza con antigüedad de saldos'],
      ['Define el diccionario de KPIs con una sola fórmula por métrica y su dueño', 'Diseña el modelo de datos para que todos los reportes salgan de la misma fuente'],
      ['Escribe la guía para que cada gerente arme y lea sus propios tableros', 'Diseña el cambio de reportes en hojas sueltas a una sola fuente de verdad para toda la empresa'],
    ],
  },
  // ── Operaciones y Logística ──
  {
    id: 'bizops',
    hace: 'Hace operaciones de negocio: procesos internos, SOPs, eficiencia, indicadores operativos, proyectos transversales.',
    piensa: 'Piensa en procesos, cuellos de botella, dueños, tiempos de ciclo y estandarización.',
    anclas: ['Menciona un proceso de pasada', 'Documenta procesos, SOPs o mide indicadores operativos', 'Rediseña la operación, define el modelo operativo o los indicadores del negocio', 'Enseña mejora de procesos o transforma el modelo operativo de la empresa'],
    ejemplos: [
      ['Escribe el código del reporte', 'Redacta la publicación de la semana'],
      ['¿Qué es un SOP?', '¿Qué es un proceso?'],
      ['Documenta el proceso de alta de un cliente en un SOP con pasos y responsables', 'Mide el tiempo de ciclo de cada etapa de aprobación y dime dónde se atora'],
      ['Rediseña el proceso de aprobaciones para quitar pasos y definir dueños únicos', 'Define el modelo operativo y los indicadores semanales de cada área'],
      ['Arma el taller para que cada área documente y mejore sus procesos sola', 'Plantea el nuevo modelo operativo de la empresa con dueños, rituales e indicadores comunes'],
    ],
  },
  {
    id: 'logistica',
    hace: 'Gestiona suministro y logística: inventarios, traslados, rutas, transportistas, almacenes, tiempos de entrega.',
    piensa: 'Piensa en nivel de servicio, inventario de seguridad, costo logístico y tiempos de tránsito.',
    anclas: ['Pregunta por un envío de pasada', 'Planea traslados, rutas, inventarios o transportistas', 'Diseña la red logística, la política de inventarios o el modelo de abastecimiento', 'Forma en logística o transforma la cadena de suministro'],
    ejemplos: [
      ['Negocia con el proveedor el precio', 'Arma el paquete del pedido del cliente'],
      ['¿Qué es la cadena de suministro?', '¿Cuánto tarda un envío?'],
      ['Arma el plan de traslados de unidades entre sucursales de esta semana con su transportista', 'Calcula el inventario de seguridad de las refacciones de mayor rotación'],
      ['Diseña la red de almacenes y rutas para reducir el costo por entrega', 'Define la política de inventarios por tipo de producto'],
      ['Prepara el entrenamiento para que cada sucursal planee sus traslados con el mismo método', 'Diseña la transformación de la cadena de suministro hacia inventario compartido entre sucursales'],
    ],
  },
  {
    id: 'fulfillment',
    hace: 'Entrega pedidos: surtido, empaque, envío al cliente final, devoluciones, entregas y su seguimiento.',
    piensa: 'Piensa en pedido perfecto, tiempos de entrega, devoluciones y experiencia de entrega.',
    anclas: ['Pregunta por un pedido de pasada', 'Coordina surtido, entregas, devoluciones o su seguimiento', 'Diseña el proceso de cumplimiento de pedidos y sus estándares', 'Enseña cumplimiento de pedidos o transforma el modelo de entrega'],
    ejemplos: [
      ['Planea la compra de inventario del trimestre', 'Escribe la campaña de lanzamiento'],
      ['¿Qué es fulfillment?', '¿Dónde está mi pedido?'],
      ['Arma la lista de entregas de mañana con horario y checklist de cada unidad', 'Escribe el proceso de devolución con los pasos para el cliente'],
      ['Diseña el proceso de entrega al cliente final con estándares de tiempo y calidad', 'Define los indicadores de pedido perfecto y cómo medirlos'],
      ['Escribe el manual de entrega para personal nuevo con estándares y casos difíciles', 'Plantea pasar de entregas en sucursal a entregas a domicilio y qué cambia en la operación'],
    ],
  },
  {
    id: 'compras',
    hace: 'Compra y abastece: proveedores, cotizaciones, órdenes de compra, negociación con proveedores, contratos de suministro.',
    piensa: 'Piensa en costo total, comparación de proveedores, términos y riesgo de abasto.',
    anclas: ['Pregunta por un proveedor de pasada', 'Compara cotizaciones, emite órdenes o negocia con proveedores', 'Define la estrategia de compras, la política de proveedores o los contratos marco', 'Forma en compras o transforma el modelo de abastecimiento'],
    ejemplos: [
      ['Arma la ruta de reparto', 'Escribe la propuesta para el cliente'],
      ['¿Qué es una orden de compra?', '¿Dónde compro esto?'],
      ['Compara estas tres cotizaciones de llantas por costo total y tiempo de entrega', 'Escribe la solicitud de cotización para el servicio de limpieza'],
      ['Define la política de compras con montos de autorización y número mínimo de cotizaciones', 'Diseña la evaluación anual de proveedores con criterios y pesos'],
      ['Arma la capacitación para que cada área compre con la política y las plantillas comunes', 'Diseña la centralización de compras de todas las sucursales y el plan de transición'],
    ],
  },
  {
    id: 'pmo',
    hace: 'Gestiona proyectos: alcance, cronograma, hitos, dependencias, riesgos, responsables, seguimiento de avance y cierre.',
    piensa: 'Piensa en ruta crítica, dependencias, capacidad del equipo, riesgos con dueño y avance medido, no declarado.',
    anclas: ['Pregunta qué es un cronograma o un hito', 'Arma el plan, el seguimiento o el reporte de avance de un proyecto concreto', 'Define la metodología, el tablero de portafolio o los criterios para priorizar proyectos', 'Enseña gestión de proyectos o transforma cómo la empresa planea y entrega'],
    ejemplos: [
      ['Documenta el proceso de alta de un cliente en un procedimiento con pasos', 'Prioriza el backlog del producto por impacto'],
      ['¿Qué es la ruta crítica?', '¿Cómo se lleva un proyecto?'],
      ['Arma el cronograma de la apertura de la sucursal con hitos, responsables y dependencias entre compras y obra', 'Escribe el reporte semanal del proyecto con avance real contra plan, riesgos abiertos y decisiones pendientes'],
      ['Define la metodología de proyectos de la empresa con etapas, puntos de control y criterios para frenar o seguir', 'Diseña el tablero de portafolio con capacidad por equipo y la regla para priorizar cuando chocan dos proyectos'],
      ['Arma el curso para que cada líder planee su proyecto con la misma plantilla y revise los riesgos con dueño', 'Plantea pasar de proyectos sueltos con fechas prometidas a un portafolio con capacidad medida y cierre con lecciones para toda la empresa'],
    ],
  },
  {
    id: 'calidad',
    hace: 'Cuida la calidad y mejora procesos: estándares, inspecciones, auditorías, no conformidades, causa raíz e indicadores de calidad.',
    piensa: 'Piensa en variación, defecto contra estándar, causa raíz, costo de la mala calidad y mejoras que se sostienen.',
    anclas: ['Pregunta qué es calidad total o Lean', 'Arma un formato de inspección, clasifica defectos o investiga una queja concreta', 'Define el estándar de calidad, el indicador y el proceso de auditoría', 'Enseña calidad o transforma cómo la empresa previene defectos'],
    ejemplos: [
      ['Arma el flujo de caja de las próximas semanas', 'Escribe el procedimiento de alta de proveedores'],
      ['¿Qué es Lean?', '¿Qué significa mejora continua?'],
      ['Arma el formato de inspección de entrega de unidades con los puntos a revisar y el criterio de aceptación', 'Clasifica estas quejas del mes por tipo de defecto y dime los tres que más se repiten'],
      ['Define el estándar de calidad por etapa del taller y el indicador de retrabajo con su meta', 'Diseña el proceso de auditoría interna mensual con muestra, criterio y acción correctiva con responsable'],
      ['Arma el taller para que cada equipo encuentre la causa raíz de sus defectos con el mismo método y registre la acción', 'Plantea pasar de corregir defectos a prevenirlos en toda la empresa, con indicadores por proceso y revisión trimestral'],
    ],
  },
  // ── Talento y Cultura ──
  {
    id: 'people_ops',
    hace: 'Opera recursos humanos: altas, bajas, nómina, políticas, expedientes, prestaciones, relaciones laborales.',
    piensa: 'Piensa en procesos de personal, cumplimiento laboral y equidad en políticas.',
    anclas: ['Pregunta por una política de personal de pasada', 'Gestiona altas, bajas, políticas o expedientes', 'Diseña el modelo de gestión de personas, estructura o políticas', 'Enseña gestión de personas o transforma el modelo de recursos humanos'],
    ejemplos: [
      ['Escribe la vacante para el puesto', 'Arma el curso de inducción'],
      ['¿Cuántos días de vacaciones tengo?', '¿Qué es people ops?'],
      ['Arma el checklist de alta de un empleado con documentos y accesos', 'Redacta la política de trabajo remoto'],
      ['Diseña la estructura de puestos y bandas salariales', 'Define el proceso de evaluación de desempeño de toda la empresa'],
      ['Prepara la guía para que cada gerente maneje altas, bajas y evaluaciones de su equipo', 'Rediseña el modelo de recursos humanos para que los gerentes sean dueños de la gestión de su gente'],
    ],
  },
  {
    id: 'reclutamiento',
    hace: 'Atrae y selecciona talento: vacantes, búsqueda de candidatos, entrevistas, evaluación, ofertas.',
    piensa: 'Piensa en perfil del puesto, competencias, embudo de candidatos y calidad de contratación.',
    anclas: ['Pregunta cómo contratar en general', 'Escribe vacantes, filtra candidatos o prepara entrevistas', 'Define el proceso de selección, los perfiles y las métricas de contratación', 'Forma entrevistadores o transforma el modelo de atracción de talento'],
    ejemplos: [
      ['Calcula la nómina de la quincena', 'Arma el plan de capacitación'],
      ['¿Qué es un reclutador?', '¿Dónde publico una vacante?'],
      ['Escribe la vacante de asesor de ventas con requisitos y prestaciones', 'Prepara la guía de entrevista por competencias para el puesto'],
      ['Diseña el proceso de selección con etapas, evaluadores y tiempos objetivo', 'Define el perfil del puesto y la tarjeta de evaluación de candidatos'],
      ['Arma el taller para que los gerentes entrevisten por competencias con la misma tarjeta', 'Plantea cambiar de reclutamiento por vacante a una bolsa de talento permanente para toda la empresa'],
    ],
  },
  {
    id: 'endomarketing',
    hace: 'Hace marca empleadora y comunicación interna: campañas internas, cultura, reconocimiento, marca para candidatos.',
    piensa: 'Piensa en orgullo de pertenencia, mensajes internos y cómo se ve la empresa para trabajar.',
    anclas: ['Menciona la cultura de pasada', 'Escribe comunicados internos o campañas de marca empleadora', 'Define la propuesta de valor al empleado y el plan de comunicación interna', 'Enseña comunicación interna o transforma la cultura de la empresa'],
    ejemplos: [
      ['Escribe el anuncio para clientes', 'Arma la vacante del puesto'],
      ['¿Qué es la marca empleadora?', '¿Qué es el endomarketing?'],
      ['Escribe el comunicado interno que celebra el aniversario de la empresa', 'Arma la campaña de reconocimiento al empleado del mes'],
      ['Define la propuesta de valor al empleado y sus mensajes por canal', 'Diseña el plan anual de comunicación interna'],
      ['Escribe la guía para que cada líder comunique cambios a su equipo con el mismo formato', 'Diseña el programa de transformación cultural de la empresa y cómo medir su avance'],
    ],
  },
  {
    id: 'aprendizaje',
    hace: 'Hace aprendizaje y desarrollo: capacitaciones, cursos, inducción, planes de carrera, evaluación de habilidades.',
    piensa: 'Piensa en brechas de habilidades, objetivos de aprendizaje y transferencia al trabajo.',
    anclas: ['Pide aprender algo para sí mismo', 'Diseña cursos, materiales o evaluaciones para otros', 'Define el plan de formación, los planes de carrera o la academia interna', 'Forma formadores o transforma el modelo de aprendizaje de la empresa'],
    ejemplos: [
      ['Escribe la vacante', 'Calcula las prestaciones'],
      ['Explícame qué es un KPI para entenderlo', '¿Qué curso de Excel tomo?'],
      ['Arma el curso de inducción de dos horas con ejercicios y examen final', 'Escribe la guía para enseñar al equipo a usar el nuevo sistema'],
      ['Define el plan anual de formación según las brechas de cada puesto', 'Diseña la ruta de carrera de asesor a gerente con habilidades por nivel'],
      ['Arma el programa para que los expertos internos den sus propios cursos', 'Plantea convertir la capacitación en una academia interna con rutas por puesto y certificación'],
    ],
  },
  {
    id: 'exp_empleado',
    hace: 'Cuida la experiencia del empleado: encuestas de clima, bienestar, rotación, entrevistas de salida, ambiente laboral.',
    piensa: 'Piensa en compromiso, rotación, clima laboral y momentos clave del empleado.',
    anclas: ['Menciona el ambiente laboral de pasada', 'Analiza encuestas de clima, rotación o salidas', 'Diseña el viaje del empleado y el programa de bienestar y retención', 'Enseña experiencia del empleado o transforma cómo la empresa retiene talento'],
    ejemplos: [
      ['Escribe la campaña para clientes', 'Arma el examen del curso'],
      ['¿Qué es el clima laboral?', '¿Cómo motivo a alguien?'],
      ['Analiza los resultados de la encuesta de clima por área y dime dónde actuar', 'Resume las causas de las entrevistas de salida del semestre'],
      ['Diseña el viaje del empleado desde la oferta hasta la salida con sus momentos clave', 'Define el programa de retención para los puestos con más rotación'],
      ['Prepara la guía para que cada gerente haga entrevistas de permanencia con su equipo', 'Diseña el cambio de toda la empresa hacia un modelo de experiencia del empleado medido cada trimestre'],
    ],
  },
  // ── Finanzas, Legal y Estrategia ──
  {
    id: 'fpa',
    hace: 'Planea y analiza finanzas: presupuesto, pronóstico, flujo de caja, rentabilidad, escenarios, modelos financieros.',
    piensa: 'Piensa en márgenes, flujo de caja, supuestos, sensibilidad y retorno.',
    anclas: ['Pregunta por un concepto financiero', 'Arma presupuestos, pronósticos, flujos o análisis de rentabilidad', 'Define el modelo financiero, el plan anual o los escenarios para decidir', 'Enseña finanzas o transforma el modelo de planeación de la empresa'],
    ejemplos: [
      ['Registra esta factura en contabilidad', 'Calcula el IVA de la venta'],
      ['¿Qué es el EBITDA?', '¿Qué es el flujo de caja?'],
      ['Arma el flujo de caja de las próximas trece semanas con cobranza y pagos', 'Calcula la rentabilidad por línea de negocio con sus márgenes'],
      ['Diseña el modelo financiero con tres escenarios y sus supuestos para decidir la expansión', 'Define el presupuesto anual por área con metas de margen'],
      ['Arma el curso para que cada gerente lea su estado de resultados y arme su presupuesto', 'Plantea pasar del presupuesto anual fijo a un pronóstico continuo para toda la empresa'],
    ],
  },
  {
    id: 'contabilidad',
    hace: 'Lleva contabilidad e impuestos: registros, conciliaciones, cierres, facturación, declaraciones, auditoría.',
    piensa: 'Piensa en exactitud, conciliación, normas contables y obligaciones fiscales.',
    anclas: ['Pregunta por un impuesto o un registro de pasada', 'Concilia, registra, cierra o calcula impuestos', 'Define el proceso de cierre, el catálogo de cuentas o la estrategia fiscal', 'Forma en contabilidad o transforma el proceso contable de la empresa'],
    ejemplos: [
      ['Arma el pronóstico de ventas', 'Escribe la propuesta al inversionista'],
      ['¿Qué es una conciliación bancaria?', '¿Cuándo se paga el IVA?'],
      ['Concilia el estado de cuenta contra los depósitos registrados y marca las diferencias', 'Arma la póliza de cierre del mes con las provisiones'],
      ['Diseña el proceso de cierre mensual en cinco días con responsables', 'Define el catálogo de cuentas por unidad de negocio'],
      ['Escribe la guía de cierre para que el equipo nuevo cierre el mes sin errores', 'Diseña la automatización del cierre contable de todas las unidades y el cambio de roles'],
    ],
  },
  {
    id: 'estrategia',
    hace: 'Hace estrategia corporativa: dirección de la empresa, prioridades, OKRs, fusiones y adquisiciones, planes de largo plazo.',
    piensa: 'Piensa en ventaja competitiva, apuestas, prioridades y renuncias.',
    anclas: ['Menciona la estrategia de pasada', 'Analiza opciones estratégicas, OKRs o un plan de negocio', 'Define la estrategia de la empresa, sus apuestas y prioridades', 'Enseña estrategia o transforma la dirección de la empresa'],
    ejemplos: [
      ['Concilia las cuentas', 'Revisa el contrato de arrendamiento'],
      ['¿Qué es un OKR?', '¿Qué es una estrategia?'],
      ['Compara abrir una sucursal nueva contra crecer en línea con ventajas, riesgos y costo', 'Escribe los OKRs del trimestre para el área comercial'],
      ['Define las tres apuestas de la empresa para el año y lo que dejamos de hacer', 'Diseña el plan estratégico a tres años con hitos y responsables'],
      ['Prepara el taller para que cada director escriba la estrategia de su área con el mismo marco', 'Plantea la transformación de la empresa de distribuidor a plataforma de servicios y su hoja de ruta'],
    ],
  },
  {
    id: 'legal',
    hace: 'Cuida lo legal, el riesgo y el cumplimiento: contratos, avisos de privacidad, normas, riesgos, litigios.',
    piensa: 'Piensa en obligaciones, cláusulas, riesgo, evidencia y cumplimiento normativo.',
    anclas: ['Pregunta si algo es legal', 'Revisa o redacta contratos, avisos o analiza un riesgo', 'Define la política de cumplimiento, la matriz de riesgos o la estrategia legal', 'Forma en cumplimiento o transforma el modelo legal y de riesgo'],
    ejemplos: [
      ['Calcula el flujo de caja', 'Escribe la vacante del abogado'],
      ['¿Es legal grabar una llamada?', '¿Qué es un aviso de privacidad?'],
      ['Revisa este contrato de prestación de servicios y marca las cláusulas de riesgo', 'Redacta el aviso de privacidad para el formulario del sitio'],
      ['Define la matriz de riesgos legales de la empresa con controles y dueños', 'Diseña el programa de cumplimiento de protección de datos'],
      ['Arma la capacitación de cumplimiento para que cada área detecte riesgos en sus contratos', 'Diseña el cambio a un modelo de cumplimiento automatizado para toda la empresa'],
    ],
  },
  {
    id: 'inversionistas',
    hace: 'Atiende la relación con inversionistas: reportes a socios, levantamiento de capital, presentaciones, consejo.',
    piensa: 'Piensa en tesis de inversión, métricas para el consejo, valuación y narrativa de crecimiento.',
    anclas: ['Pregunta qué es una ronda de inversión', 'Prepara reportes a socios, presentaciones o materiales para inversionistas', 'Define la estrategia de capital, la tesis y la relación con el consejo', 'Enseña la relación con inversionistas o transforma la estructura de capital'],
    ejemplos: [
      ['Arma el presupuesto del área', 'Escribe el comunicado de prensa'],
      ['¿Qué es una ronda semilla?', '¿Qué es la valuación?'],
      ['Prepara el reporte trimestral para los socios con métricas clave y riesgos', 'Arma la presentación para inversionistas con problema, solución y tracción'],
      ['Define la estrategia de levantamiento de capital con montos, uso de fondos y tiempos', 'Diseña el paquete de información que verá el consejo cada mes'],
      ['Escribe la guía para que los directores preparen su parte del reporte al consejo', 'Plantea la reestructura de capital de la empresa para entrar a una nueva etapa de crecimiento'],
    ],
  },
  // ── R&D ──
  {
    id: 'uxr',
    hace: 'Investiga al consumidor y usuario: entrevistas, pruebas de usabilidad, encuestas, hallazgos y personas.',
    piensa: 'Piensa en evidencia del usuario, sesgo del entrevistador, muestras y hallazgos accionables.',
    anclas: ['Pregunta qué opinan los usuarios en general', 'Diseña guías, corre o sintetiza entrevistas y pruebas', 'Define el programa de investigación y las preguntas que guían al producto', 'Forma investigadores o transforma la cultura de evidencia del usuario'],
    ejemplos: [
      ['Diseña la pantalla de inicio', 'Responde la queja del cliente'],
      ['¿Qué es una entrevista de usuario?', '¿A los clientes les gustará?'],
      ['Escribe la guía de entrevista para entender cómo eligen un auto los compradores primerizos', 'Sintetiza estas doce entrevistas en hallazgos con citas de respaldo'],
      ['Define el plan de investigación del semestre con las preguntas clave del producto', 'Diseña el panel permanente de usuarios para pruebas mensuales'],
      ['Arma el taller para que cualquier equipo haga y sintetice entrevistas de usuario', 'Plantea que toda decisión de producto de la empresa pase por evidencia de usuarios y cómo lograrlo'],
    ],
  },
  {
    id: 'mercado',
    hace: 'Investiga mercado y competencia: tamaño de mercado, competidores, precios, tendencias, benchmarks.',
    piensa: 'Piensa en tamaño de mercado, posición competitiva, segmentos y tendencias.',
    anclas: ['Pregunta por un competidor de pasada', 'Analiza competidores, precios o tamaño de mercado', 'Define la tesis de mercado o el sistema de inteligencia competitiva', 'Enseña inteligencia de mercado o transforma cómo la empresa lee su mercado'],
    ejemplos: [
      ['Escribe el anuncio para redes', 'Entrevista a cinco usuarios'],
      ['¿Quién es la competencia?', '¿Qué es el TAM?'],
      ['Compara precios y servicios de los cinco competidores principales en una tabla', 'Estima el tamaño del mercado de seminuevos en la región con fuentes'],
      ['Define la tesis de en qué segmentos entrar y por qué', 'Diseña el monitoreo mensual de competidores con indicadores'],
      ['Escribe la guía para que cada gerente siga a sus competidores con los mismos indicadores', 'Diseña el sistema de inteligencia de mercado de la empresa con fuentes, ritmos y responsables'],
    ],
  },
  {
    id: 'prototipado',
    hace: 'Investiga tecnología y prototipa: pruebas de concepto, evaluación de herramientas nuevas, demos, MVPs técnicos.',
    piensa: 'Piensa en factibilidad, aprendizaje rápido, riesgos técnicos y descarte temprano.',
    anclas: ['Pregunta si una tecnología existe o sirve', 'Construye una prueba de concepto o evalúa una herramienta', 'Define la agenda de exploración tecnológica y los criterios para escalar o descartar', 'Forma en prototipado o transforma cómo la empresa adopta tecnología'],
    ejemplos: [
      ['Corrige el error en producción', 'Arma el reporte de ventas'],
      ['¿Existe una herramienta que haga esto?', '¿Qué es un MVP?'],
      ['Haz un prototipo rápido que lea una factura con OCR y muestre los campos', 'Compara tres herramientas para firmar documentos y prueba la mejor'],
      ['Define qué tecnologías exploramos este trimestre y el criterio para pasarlas a producción', 'Diseña el proceso de pruebas de concepto con tiempo máximo y métricas de éxito'],
      ['Arma el taller para que cada área haga su propia prueba de concepto en una semana', 'Plantea el modelo de adopción tecnológica de la empresa, de la exploración a la producción'],
    ],
  },
  {
    id: 'ia_aplicada',
    hace: 'Investiga IA y ciencia aplicada: nuevos usos de IA, agentes, experimentos con modelos, publicaciones técnicas.',
    piensa: 'Piensa en el estado del arte, límites reales de los modelos y método experimental.',
    anclas: ['Pregunta qué puede hacer la IA', 'Experimenta con modelos, agentes o técnicas nuevas', 'Define la agenda de IA aplicada de la empresa y cómo medir su valor', 'Enseña IA aplicada o transforma cómo trabaja la empresa con IA'],
    ejemplos: [
      ['Haz el tablero del mes', 'Escribe la política de vacaciones'],
      ['¿La IA puede hacer esto?', '¿Qué es un agente?'],
      ['Prueba si un agente con herramientas resuelve mejor las cotizaciones que un solo prompt', 'Compara dos técnicas de recuperación de documentos con el mismo set de preguntas'],
      ['Define la agenda de IA aplicada con los cinco casos de mayor valor y su métrica', 'Diseña el laboratorio interno para probar modelos nuevos cada mes'],
      ['Prepara el programa para que cada área identifique y pruebe sus casos de IA', 'Diseña la transformación de la empresa para trabajar con agentes en cada proceso clave'],
    ],
  },
  {
    id: 'innovacion',
    hace: 'Innova en producto: nuevas propuestas de valor, conceptos, validación de ideas, portafolio de innovación.',
    piensa: 'Piensa en problemas no resueltos, propuestas de valor y validación barata de ideas.',
    anclas: ['Pide una idea suelta', 'Genera y valida conceptos o propuestas nuevas', 'Define el portafolio de innovación y su proceso de validación', 'Forma en innovación o transforma el sistema de innovación de la empresa'],
    ejemplos: [
      ['Prioriza el backlog actual', 'Corrige el diseño del botón'],
      ['Dame una idea nueva', '¿Qué es innovar?'],
      ['Propón tres conceptos de servicio nuevo para clientes con auto usado y cómo validarlos en una semana', 'Escribe el experimento para validar si pagarían por mantenimiento por suscripción'],
      ['Define el portafolio de innovación con horizontes y presupuesto por apuesta', 'Diseña el proceso de validación de ideas de la idea al piloto'],
      ['Escribe la guía para que cualquier persona proponga y valide una idea nueva', 'Plantea el sistema de innovación de la empresa con fondos, comités y métricas por horizonte'],
    ],
  },
  {
    id: 'modelos_negocio',
    hace: 'Explora nuevos modelos de negocio: suscripción, plataforma, marketplace, cambios en cómo se cobra y entrega valor.',
    piensa: 'Piensa en lienzo de modelo de negocio, economía unitaria y escalabilidad.',
    anclas: ['Pregunta qué es un modelo de negocio', 'Analiza o modela un modelo de negocio alternativo', 'Define el modelo de negocio nuevo y su plan de transición', 'Enseña modelos de negocio o transforma el modelo de la empresa'],
    ejemplos: [
      ['Arma el presupuesto anual', 'Analiza la competencia de precios'],
      ['¿Qué es un marketplace?', '¿Qué es el lienzo de modelo de negocio?'],
      ['Modela la economía unitaria de vender el servicio por suscripción en vez de por evento', 'Llena el lienzo de modelo de negocio para la plataforma de traslados'],
      ['Define el modelo de negocio de plataforma y cómo migramos sin perder a los clientes actuales', 'Diseña el modelo de ingresos recurrentes y su punto de equilibrio'],
      ['Arma el taller para que los directores modelen negocios nuevos con la economía unitaria', 'Plantea la transformación del modelo de negocio de venta única a ingresos recurrentes para toda la empresa'],
    ],
  },
  {
    id: 'nuevos_ingresos',
    hace: 'Busca nuevas fuentes de ingresos: productos adyacentes, monetización de activos, ventas cruzadas, nuevos mercados.',
    piensa: 'Piensa en ingresos incrementales, canibalización, activos subutilizados y tamaño de la oportunidad.',
    anclas: ['Pregunta cómo ganar más de forma general', 'Analiza o arma una línea de ingreso nueva', 'Define la cartera de nuevas fuentes de ingreso y su meta', 'Forma en nuevas fuentes de ingreso o transforma la cartera de ingresos'],
    ejemplos: [
      ['Cierra la venta con este cliente', 'Calcula los impuestos del mes'],
      ['¿Cómo gano más dinero?', '¿Qué es la venta cruzada?'],
      ['Analiza si vender garantías extendidas a los clientes actuales es rentable y cuánto dejaría', 'Arma la oferta para rentar el espacio libre del taller a terceros'],
      ['Define las tres nuevas fuentes de ingreso del año con meta y responsable', 'Diseña la estrategia para monetizar los datos de servicio sin afectar la privacidad'],
      ['Prepara la guía para que cada área proponga una fuente de ingreso nueva con su caso de negocio', 'Diseña la transformación de la cartera de ingresos para que la mitad venga de líneas nuevas en tres años'],
    ],
  },
]

// ── The prompt: a stable prefix (cached) and the phrases at the end ──────────────────────────────────────
// No dates, ids or times in the prefix: the cache only helps while it opens with the same text.
const rubricLines = () => {
  const names: Record<string, [string, string]> = Object.fromEntries(SUB_INDEX.map(([id, area, name]) => [id, [area, name]]))
  return AREAS_RUBRIC.map(sub => {
    const [area, name] = names[sub.id] ?? ['', sub.id]
    // ejemplos[0]: near misses of a neighbor area; [1]: only mentions the topic (0.8.0: it scores nothing); the rest is work.
    const [near, mention, ...work] = sub.ejemplos
    return [
      `### ${sub.id} · ${name} (${area})`,
      `Trabajo: ${sub.hace}`,
      `Criterio del área: ${sub.piensa}`,
      `Ejemplos de trabajo: ${work.flat().map(text => `«${text}»`).join(' · ')}`,
      `Solo menciona o pregunta, no puntúa (o = 0, e = 0): «${mention[0]}» · «${mention[1]}»`,
      `No es de esta subárea: «${near[0]}» · «${near[1]}»`,
    ].join('\n')
  }).join('\n\n')
}

// [id, área, nombre] in the order of areas.ts; duplicated here as plain data so this file has no runtime import.
export const SUB_INDEX: readonly (readonly [string, string, string])[] = [
  ['growth_exp', 'Growth & Marketing', 'Growth Hacking & Experimentación'], ['demanda', 'Growth & Marketing', 'Generación de Demanda'], ['brand', 'Growth & Marketing', 'Brand & Comms'], ['contenido', 'Growth & Marketing', 'Content & Community'], ['performance', 'Growth & Marketing', 'Performance Marketing'],
  ['revops', 'Ventas y Revenue', 'RevOps'], ['prospeccion', 'Ventas y Revenue', 'Prospección'], ['cierre', 'Ventas y Revenue', 'Closing / Cierre de Ventas'], ['alianzas', 'Ventas y Revenue', 'Desarrollo de Negocios y Alianzas'], ['cs', 'Ventas y Revenue', 'Customer Success'], ['cx', 'Ventas y Revenue', 'CX Experiencia del Cliente'],
  ['gestion_producto', 'Producto y Diseño', 'Gestión de Producto'], ['product_ops', 'Producto y Diseño', 'Product Ops'], ['ux_ui', 'Producto y Diseño', 'UX/UI Design'], ['creativo', 'Producto y Diseño', 'Diseño Gráfico y Audiovisual'],
  ['software', 'Ingeniería, Tecnología y Data', 'Desarrollo de Software'], ['cloud_devops', 'Ingeniería, Tecnología y Data', 'Infra Cloud & DevOps'], ['infra_fisica', 'Ingeniería, Tecnología y Data', 'Infra Física y Redes'], ['ciber', 'Ingeniería, Tecnología y Data', 'Cyber & InfoSec'], ['datos_ia', 'Ingeniería, Tecnología y Data', 'Ciencia de Datos e IA'], ['bi', 'Ingeniería, Tecnología y Data', 'Business Intelligence & Analytics'],
  ['bizops', 'Operaciones y Logística', 'BizOps'], ['logistica', 'Operaciones y Logística', 'Suministro y Logística'], ['fulfillment', 'Operaciones y Logística', 'Fulfillment'], ['compras', 'Operaciones y Logística', 'Compras y Abastecimiento'], ['pmo', 'Operaciones y Logística', 'Gestión de Proyectos y PMO'], ['calidad', 'Operaciones y Logística', 'Calidad y Mejora Continua'],
  ['people_ops', 'Talento y Cultura', 'People Ops'], ['reclutamiento', 'Talento y Cultura', 'Adquisición de Talento'], ['endomarketing', 'Talento y Cultura', 'Branding y Endomarketing'], ['aprendizaje', 'Talento y Cultura', 'Aprendizaje y Desarrollo'], ['exp_empleado', 'Talento y Cultura', 'Experiencia del Empleado'],
  ['fpa', 'Finanzas, Legal y Estrategia', 'FP&A'], ['contabilidad', 'Finanzas, Legal y Estrategia', 'Contabilidad e Impuestos'], ['estrategia', 'Finanzas, Legal y Estrategia', 'Estrategia Corporativa'], ['legal', 'Finanzas, Legal y Estrategia', 'Legal, Riesgo y Cumplimiento'], ['inversionistas', 'Finanzas, Legal y Estrategia', 'Relación con Inversionistas'],
  ['uxr', 'R&D', 'UXR Consumidor y Usuario'], ['mercado', 'R&D', 'Mercado y Competencia'], ['prototipado', 'R&D', 'Tecnológica y Prototipado'], ['ia_aplicada', 'R&D', 'IA y Ciencia Aplicada'], ['innovacion', 'R&D', 'Producto e Innovación'], ['modelos_negocio', 'R&D', 'Nuevos Modelos de Negocio'], ['nuevos_ingresos', 'R&D', 'Nuevas Fuentes de Ingresos'],
]

const INSTRUCTIONS = `Eres un clasificador. Recibes frases cortas y anonimizadas, cada una resume un prompt que una persona escribió a un asistente de IA en su trabajo. Para cada frase decides en qué subáreas de negocio cae, con dos lecturas independientes por subárea:
- o (Ocupación): 1 si la frase ES trabajo concreto de esa subárea (un entregable, un dato, una decisión o un cambio de ese oficio), a cualquier nivel; 0 si solo la menciona, pregunta qué es o la toca de pasada. o y e son independientes: e puede ser > 0 con o = 0.
- e (Expertise), de 0 a 6: lo que la frase demuestra que la persona sabe de esa subárea. La escala es dura: ante la duda, el nivel menor.
  0 Sin evidencia: solo menciona el tema, pregunta qué es, nombra una herramienta o pide algo sin dato, contexto ni criterio propio. Mencionar un tema no puntúa.
  1 Recién egresado: pide trabajo concreto del área con datos o contexto propio, pero el criterio lo pone Claude.
  2 Junior: usa un término del área con precisión en un caso concreto y fija un criterio básico: qué comparar o contra qué medir.
  3 Semi-senior: pone varios criterios del área: qué comparar, contra qué medir, qué excluir y por qué. O corrige un error de fondo con razón propia.
  4 Senior: aporta sin preguntar un marco, regla o dato verificable del área. Anticipa riesgo, excepción o efecto de segundo orden. Nombra la renuncia y la liga a un indicador de negocio.
  5 Referente: cuestiona el supuesto o el marco estándar y dice cuándo no aplica. Cuantifica el impacto con supuestos explícitos. Une dos disciplinas o diagnostica la causa raíz desde la experiencia.
  6 Doctoral: lo de 5, más un método o modelo propio contrastado con el estado del arte, y cómo se probaría que está mal.

Reglas:
- e mide lo que la persona demuestra saber, no lo que pide. Pedir una estrategia, un taller o un manual sin aportar criterio es 0 o 1.
- Una pregunta puede ser 4 o 5 si revela conocimiento: "¿el lift se sostiene si controlo estacionalidad y efecto novedad?".
- Vocabulario sin uso correcto es 0. Una frase larga no sube. El tipo de entregable no sube.
- Mencionar un tema, un cargo o una herramienta («tengo que ver lo de impuestos», «necesito una campaña») no puntúa, aunque la frase sea larga: e = 0 y o = 0. Hace falta trabajo concreto o conocimiento que se note.
- Una frase muestra un nivel, no un hábito: califica solo lo que ella demuestra, sin suponer más. La constancia la mide el código con muchas frases.
- El 6 es excepcional: menos de 1 frase entre 1 000.
- Clasifica solo lo que la frase muestra; no adivines el puesto de la persona.
- Higiene (ortografía, formato, traducir, resumir un texto sin juicio propio) no cuenta: deja la frase vacía salvo que el contenido sea claramente de un área.
- Una frase cae en 0 a 4 subáreas. Lo normal es 1 o 2.
- Construir software es "software" solo si la frase trata del código mismo. Si el qué es de otra área, o = 1 va en esa área.
- La evidencia son 3 a 8 palabras tomadas de la frase o que la describen; sin nombres.

Salida: SOLO JSON, sin texto antes ni después, con esta forma exacta:
{"r":[{"i":1,"x":[["software",1,2,"corrige error y agrega prueba"],["growth_exp",0,3,"mide abandono por paso"]]},{"i":2,"x":[]}]}
Cada elemento de x es [id de subárea, o, e, evidencia]. Usa solo los ids de la lista. Incluye cada frase por su número i, aunque x quede vacía.

## Subáreas y ejemplos`

// The cached prefix: identical for every call and every person.
export const AREAS_PREFIX = `${INSTRUCTIONS}\n\n${rubricLines()}\n\n## Frases a clasificar`

export const areasPrompt = (phrases: readonly string[]): ModelTextBlock[] => [
  { text: AREAS_PREFIX, cache: true },
  { text: `\n${phrases.map((phrase, i) => `${i + 1}. ${phrase.replace(/\s+/g, ' ')}`).join('\n')}\n\nResponde con el JSON.` },
]
