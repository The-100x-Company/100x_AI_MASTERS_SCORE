# Checklist «Tu AI Score» (x100-masters) — comentarios de Tomás

Fuente única de lo que Tomás pidió para la pantalla. Cada subagente la lee completa antes de tocar código.
Mod en desarrollo: `plugins/x100-masters/` (espejo del dev-mod local).

## Vigentes desde 0.5.0 (ya construidos, no romper)

- Nivel real = máximo recurrente. Desde 0.8.0: al menos 10 días en los últimos 60, 3 de ellos dentro de 15 días seguidos, memoria 180 días (0.5.0 a 0.7.x: 4 veces en 45 días, 2 en 10 días, 120 días). Momento actual = últimos 10 días.
- Curva ácida: un 80 crudo se ve como ~72.
- Correos nunca salen de la máquina: hash sha256. Empresa por organización + dominios.
- Pestañas grandes. Burbujas de ayuda (ⓘ) en encabezados. Nombre «Spiderweb Charts». Punto del Master del grupo en cada eje.
- Nombre de ranking automático por empresa («Ranking ISMO Motors»).
- La pestaña Ranking es IDÉNTICA para todos. Solo admins (owner, primary_owner, admin; por rol, nunca por nombre) ven, DEBAJO de la tabla, el Spiderweb del equipo y pueden hacer clic en una fila para ver el detalle de esa persona.
- Coronita 👑 a licencia premium.
- Banner arriba del prompt: [telaraña grande] [↗] «Tu AI Score» [ícono con celebración o consejo].
- Consejos (empujones) con Sonnet una vez al día sobre lo de ayer; empuje fuerte a criterios de verificación y definición de terminado, artefactos, tareas programadas y automatizaciones.
- Radiografía de talento: 10 arquetipos + Learner; evita 4 sesgos (delegación, rutina, Learner, fuera de horario); gamificación (superpoder híbrido, referentes, zona de genio vs punto ciego, socio ideal, rutina, roles 2027).

## Ronda 2026-11-27 (publicada en 0.5.0–0.5.4)

1. Los hover siempre muestran «Cómo hacerlo» y ejemplos, aunque el puntaje sea 0 o 1. Nunca se truncan ni quedan tapados por el borde.
2. Nueva dimensión `memoria` en Sistematización: eventos que la persona guarda en memoria. Cada recomendación pertenece a su categoría (en Herramienta: skills, conectores, artefactos, tareas programadas y funciones del producto).
3. Nombres de dimensión de una palabra: Herramienta: Adopción, Frecuencia, Jornada, Profundidad, Consumo, Variedad, Skills, Conectores, Escritorio, Móvil, Artefactos, Nube. Estructura: Referencias, Especificación, Conducción, Objetivo, Contexto, Criterios, Excepciones, Exploración, Descubrimiento, Verificación, Iteración, Descomposición, Precisión. Sistema: Delegación, Automatización, Comandos, Sistematiza, Memoria, Documentación, SOPs, Loops, Recursividad, Generalización. Valor: KPIs, Meta, Base, Retorno, Prioridad, Cierre.
4. Fusionar el recuadro del ADN de talento con el recuadro del Spiderweb de la radiografía (una sola caja).
5. Un color y un ícono animado por arquetipo (`hooks/icons.ts`, bucle 5 s, estilo suave y mate del design system 100x, nunca neón). Van frente al ADN y frente a cada nombre de arquetipo en el Spiderweb.
6. Nivel real y Momento actual del mismo tamaño, con una animación de puntitos que viajan entre los dos.
7. Columna oculta (se enciende en el selector de columnas) con el consumo de tokens del propio mod, para vigilar costo. Solo admins reciben ese dato.
8. Título «Tu ADN de talento» grande y visible, igual de grande el resultado (nombre del par).
9. Tabla de ranking sin barra de scroll horizontal: un ícono que al hover desplaza la tabla; columnas # y Persona fijas.
10. Top 50 por defecto; flecha abajo para mostrar 50 más y otra al lado para mostrar todo. Sutiles y con movimiento.
11. Nombre con apellido si se deduce (fullName o parte local del correo); si no, nombre con iniciales.
12. Ranking: filtrar y ordenar por cada encabezado, reordenar columnas arrastrando, elegir columnas, y una columna con el arquetipo / ADN de talento (ícono + nombre del par).
13. En «Mi nivel», bajo el ADN: «¿Quién sería tu compañero ideal?» con 5 personas y «¿Quién sería tu maestro ideal?» con 3 personas.
14. Bajo el Spiderweb del equipo (admins): campana de Gauss con la distribución del talento del equipo.
15. Filtros arriba del Ranking: por categoría, por las 41 dimensiones, por una dimensión y por top / mid / low performers. Los mismos filtros aplican a la tabla, al Spiderweb del equipo y a la campana.
16. Íconos: no neón ni brillantes; estilo suave y pacífico pero con movimiento y dimensión del design system 100x.

## Ronda 2026-11-28 (pendiente, 4 hilos en paralelo; nadie publica, Claude integra)

Hilo A · Portal y pantallas (dueño de `hooks/visuals.ts`, `hooks/guide.ts` y `openReport` en `register.tsx`)
- A1. El portal pasa de 4 MB y la app rechaza la escritura (`$.fs.write` límite 4 194 304 bytes; hoy 5 MB con 17 personas). Que nunca pase en ninguna computadora, crezca el equipo lo que crezca: partir en varios archivos (página + datos por persona bajo demanda) o adelgazar, con una prueba que falle si un archivo pasa de ~3,5 MB con un equipo sintético de 300 personas.
- A2. Títulos de los Spiderweb: «CUÁNTO Y CÓMO USAS CLAUDE», «CÓMO ESTRUCTURAS Y ELABORAS», «SISTEMATIZACIÓN, AUTOMATIZACIÓN Y RECURSIVIDAD», «¿SABES ENCONTRAR VALOR DE NEGOCIO?» (no «SPIDERWEB CHART · USO DE LA HERRAMIENTA»).
- A3. Radiografía de talento: quitar el título chico «Radiografía de talento» y pasar su ⓘ a «Tu ADN de talento»; «Tu ADN de talento» al 50 % de su tamaño actual, como título principal. Quitar «SPIDERWEB CHART · RADIOGRAFÍA DE TALENTO / Pasa el cursor por cada eje…». En ese lugar, lado a lado: «Tu superpoder» (antes zona de genio) y «Tu kriptonita» (antes punto ciego).
- A4. Instalación solo personal (sin empresa dada de alta): sin barra de pestañas; no se ven «Mi nivel» ni «Ranking», solo el contenido de Mi nivel.
- A5. Ranking: quitar el párrafo bajo el título (solo el título). Quitar textos de la barra de filtros («Medir por», «Top desde», «Low hasta»). Flecha animada hacia abajo después de la tabla, solo owners y admins (hay Spiderweb y campana debajo). Debajo de la tabla, dos botones lado a lado «Mostrar más» y «Mostrar todo». ADN = tercera columna (después de Nivel real y Nivel momentáneo). Columna «Momento» → «Nivel momentáneo».
- A6. Licencia premium (Pro/Max, cualquiera no estándar): un punto minúsculo frente al nombre, sin texto. Coronita 👑 solo al #1 en Nivel real y otra al #1 en Nivel momentáneo.
- A7. Spiderweb del equipo (admins): filtro adicional por arquetipo.
- A8. Campana de Gauss del mismo alto que el Spiderweb del equipo (campana + puntitos). Funcional completa: mismos filtros y desgloses que el Spiderweb, varias formas de verla, accionable (clic en un tramo o un punto lleva a las personas).
- A9. Filtros con jerarquías (categoría › dimensión; luego área › subárea del hilo D) con un registro de filtros enchufable para que el hilo D agregue «Áreas de negocio».

Hilo B · Instalador sin versión (dueño de `deploy/`, `scripts/`, `.claude-plugin/marketplace.json` de la raíz, README y guías 0C/0D)
- B1. Managed settings no debe cambiar al publicar una versión: marketplace que sigue al repo (fuente github o url) con actualización automática; publicar = subir la versión en `plugin.json` y hacer push/release.

Hilo C · Alta por dominio (dueño de `deploy/sql/0007_*` y de la parte de identidad/registro de `register.tsx`)
- C1. Entra al ranking cualquier persona con correo de un dominio de la empresa, aunque use plan personal fuera del Team (otra organización).

Hilo D · Áreas de negocio (dueño de archivos nuevos `hooks/areas*.ts` y `deploy/sql/0008_*`; en `visuals.ts` y `register.tsx` solo bloques marcados `// areas:`)
- D1. Medir áreas de expertise con todo el historial (experiencia pura): primer cálculo profundo, luego cada 50 prompts. Responde dos cosas: si la persona hace ese tipo de trabajo y si piensa o puede ser apta para esa área. Fuerte en todas o en pocas: especialista o generalista.
- D2. Barras horizontales por área y subárea que crecen. Visible al final de Mi nivel, en el Ranking (columna y filtro), como filtro jerárquico en Spiderweb y campana del equipo, y vista consolidada del equipo (mismas barras) para admins.
- D3. Áreas: Growth & Marketing (Growth Hacking & Experimentación, Generación de Demanda, Brand & Comms, Content & Community, Performance Marketing) · Ventas y Revenue (RevOps, Prospección, Closing / Cierre de Ventas, Desarrollo de Negocios y Alianzas, Customer Success, CX Experiencia del Cliente) · Producto y Diseño (Gestión de Producto, Product Ops, UX/UI Design) · Ingeniería, Tecnología y Data (Desarrollo de Software, Infra Cloud & DevOps, Infra Física y Redes, Cyber & InfoSec, Ciencia de Datos e IA, Business Intelligence & Analytics) · Operaciones y Logística (BizOps, Suministro y Logística, Fulfillment, Compras y Abastecimiento) · Talento y Cultura (People Ops, Adquisición de Talento, Branding y Endomarketing, Aprendizaje y Desarrollo, Experiencia del Empleado) · Finanzas, Legal y Estrategia (FP&A, Contabilidad e Impuestos, Estrategia Corporativa, Legal Riesgo y Cumplimiento, Relación con Inversionistas) · R&D (UXR Consumidor y Usuario, Mercado y Competencia, Tecnológica y Prototipado, IA y Ciencia Aplicada, Producto e Innovación, Nuevos Modelos de Negocio, Nuevas Fuentes de Ingresos).
- D4. Línea base de cálculo (para que el puntaje sea comparable entre personas y en el tiempo):
  - Rúbrica anclada por subárea en `hooks/areas-rubric.ts`: qué cuenta como «hace este trabajo» (en pantalla desde 0.6.2: **Ocupación**) y qué cuenta como «piensa como alguien de esta área» (en pantalla: **Expertise**), con las 5 anclas de la escala E1 (0 Sin evidencia · 1 Junior: toca el tema · 2 Semi-senior: lo ejecuta · 3 Senior: lo dirige o lo diseña · 4 Referente: lo enseña o lo transforma) y 2 ejemplos de prompt anonimizados por ancla.
  - Set de referencia fijo (`hooks/areas-golden.ts`, ~40 prompts sintéticos con su puntaje esperado): la prueba falla si el modelo se desvía más de 1 ancla en más del 10 %.
  - El modelo solo clasifica contra las anclas (salida JSON con ancla y evidencia corta por subárea); el puntaje lo calcula el código: acumulado con todo el historial, saturación logarítmica (pocas pruebas no inflan, muchas no explotan) y escala 0–100.
  - Versión de rúbrica en cada envío (`areas.v`): si cambia la rúbrica, el siguiente cálculo vuelve a ser profundo.
  - Mismo criterio de anclas para revisar más adelante las 41 dimensiones y el ADN de talento.

Hilo E · Líneas base por seniority (dueño de `hooks/rubric.ts`, `hooks/score.ts`, `hooks/talent*.ts` y archivos nuevos `hooks/baseline*.ts`; no toca `areas*`, `visuals.ts` ni `register.tsx`)
- E1. Escala única de seniority para TODO (41 dimensiones, ADN de talento y áreas de negocio): 0 Sin evidencia · 1 Junior · 2 Semi-senior · 3 Senior · 4 Referente. Cada nivel con definición observable y 2 ejemplos de prompt anonimizados.
- E2. Línea base por dimensión: valores esperados de la métrica para Junior, Semi-senior, Senior y Referente (por ejemplo, % de prompts con criterio de terminado) y la curva que los lleva a 0–100 (Junior ≈ 25, Semi-senior ≈ 45, Senior ≈ 70, Referente ≈ 90), con la fuente o el razonamiento de cada corte.
- E3. Personas sintéticas de referencia (una por nivel, con historial de prompts sintético): prueba que cada una cae en su banda en las 41 dimensiones, en el ADN y en las áreas. Si una dimensión no separa Junior de Senior, se reporta.
- E4. Exportar la línea base (`BASELINE`) para que el portal pueda dibujar anillos de referencia Junior/Senior en los Spiderweb (el dibujo lo integra la sesión integradora).
- E5. El 100 % de lo evaluado lleva línea base: 41 dimensiones, 4 categorías, Nivel real, Nivel momentáneo, 11 arquetipos y par de talento, 43 subáreas y 8 áreas, especialista/generalista. Los cortes los decide una mesa de asesores (investigador de adopción de IA, líder de AI enablement, psicólogo organizacional de competencias, líder de operaciones de negocio, científico de datos con la distribución real agregada): tabla elemento | cortes | consenso | disenso | fuente; sin consenso gana la mediana.
- D usa la misma escala E1 en `areas-rubric.ts` (5 anclas 0–4 en lugar de 4).

## Estilo (design system 100x, tema oscuro)

Papel `#0D0E11`, tarjeta `#15171A`, tinta `#E6E8EA`, línea `#24272A`, acento azul `#6D92D6` (≤ 1 %), amarillo mate `#E9D25B` (≤ 0,4 %, decorativo), familia mate para series. Sin sombras, sin degradados fuera del objeto firma, sin neón. El movimiento explica un cambio de estado o da vida suave; respeta `prefers-reduced-motion`. Curva `cubic-bezier(.16,1,.30,1)`, duraciones 180 / 320 / 560 ms.

## Integración 0.6.0 (2026-11-28)

- [x] Hilos A–E fusionados en `main` (367a00d). D tenía `register.tsx` en CRLF: se normalizó a LF antes de fusionar.
- [x] Áreas de D enchufadas en `portalFiles` de A (`registerPortalFilter(areasPortalFilter)`, barras personales y del equipo).
- [x] Líneas base de E conectadas: anillos Junior/Senior, nombres de nivel nuevos, segmentos absolutos (top ≥ 57,5 · low < 30), cortes de áreas `b2`.
- [x] SQL 0007 y 0008 aplicadas en producción y verificadas (885 envíos con origen `team`).
- [x] Instalador: cero preguntas, configuración recomendada, instala git si falta (`docs/0D_*`).
- [x] 0.6.0 publicada en la rama `release` (protegida: sin force-push ni borrado). 47 pruebas, tsc y validate en verde. Portal admin ISMO: 543 KB + 68 KB de datos.
- [ ] Managed settings ISMO → JSON sin versión (`deploy/managed-settings.ism-mods.json`). Bloqueado: sesión de claude.ai cerrada en el navegador integrado.
- [ ] Sin conectar: `SUB_CASES`/`AREA_CASES` a `scoreOf`, cortes por área (`AREA_CUTS`), ancla «lo enseña o lo transforma».

## 0.6.1 (2026-11-28)

- [x] Escala de 10 niveles para mostrar (Junior/Senior sigue como línea base). Hoja completa de cada persona visible para todos (sin resumen ni recomendaciones, que siguen para admins).
- [x] Áreas: barra principal y subbarras siempre dibujadas, marcador ◆ «piensa como» (desde 0.6.2: Expertise), tablas expandidas con Expandir/Colapsar todo.
- [x] Admins: 106 medidas (total, 4 categorías, 41 dimensiones, 11 arquetipos, 8 áreas, 41 subáreas) como filtro, medida y color; ejes clicables.
- [x] Ranking de 10 en 10 con Mostrar más / todo / menos; sin el enlace que mandaba a «Mi nivel». Hovers en viñetas (prueba de 110 caracteres).
- [x] Publicada en `release` (eec4d4f). 54 pruebas, tsc y validate en verde. Portal real ISMO verificado en el navegador integrado.
- [ ] Managed settings ISMO → JSON sin versión. Bloqueado: sesión de claude.ai cerrada.
- [x] Textos del ADN en 3.ª persona para la hoja de otra persona (0.6.2, rama `x100-masters-062-ui`).
- [ ] `tablero/index.html` agrupa por `nivel` guardado (mezcla 3 generaciones de nombres).

## 0.6.2 · interfaz (2026-11-28, rama `x100-masters-062-ui`)

- [x] Hoja de otra persona en 3.ª persona: ADN (superpoder, kriptonita, radiografía), titulares y títulos de los Spiderweb, «qué mide» de cada dimensión. «Mi nivel» sigue en 2.ª.
- [x] Áreas: «Hace este trabajo» → **Ocupación** y «Piensa como esta área» → **Expertise** en leyendas, hovers, ⓘ, «Medir por», columnas, filtro y Spiderweb del equipo. Escala en el ⓘ: 10 recién egresado · 100 senior doctoral laureado. Campos del paquete sin cambio (`a`, `s`, `[hace, apto]`).
- [ ] Decisión de Tomás: los pasos de «Cómo subir» (`GUIDE.how`) siguen en imperativo con «tu/te» también en la hoja de otra persona.

## 0.6.2 (2026-11-28)

- [x] Áreas r3 · b3: Ocupación (proporción de 90 días) y Expertise (mejores frases, 10 recién egresado · 100 doctoral) independientes. Golden r3: 4,7 % con `PHRASE_MAX` 600 (8,5–9,9 % con 220): queda 600.
- [x] Renombre a «Ocupación» y «Expertise»; ADN en 3.ª persona en la hoja de otra persona; áreas del equipo con toda la población (barras superpuestas y marcas por persona).
- [x] Las áreas r2 no viajan al portal: el equipo solo mezcla lecturas r3. Cada persona reaparece tras su recálculo (≈ USD 0,1–0,2 por instalación, una vez).
- [x] M10 (`offHours: 1`). 64 pruebas, tsc y validate en verde.
- [ ] 0.6.4 (antes 0.6.3): M1–M2 (métricas de tiempo/volumen y pesos, decisión de Tomás), M12 → M3–M7, M8, M9, M11.

## 0.6.3 (2026-11-30)

- [x] «Tus áreas de negocio» (Mi nivel): una sola barra de color sólida hasta la Ocupación y la línea vertical con ◆ en el Expertise. Sin barra translúcida adicional, ni en el área ni en las subáreas. Prueba nueva en `areas.test.ts`.
- [x] Los pendientes M1–M12 pasan de 0.6.3 a 0.6.4.

## 0.7.1 (2026-11-29, rama `fix/x100-masters-071-tab-portal`)

- [x] Comentario de Tomás (2026-11-29): «El tab 100x (todas las organizaciones) debe ser el tercer tab del portal HTML que abre /masters, junto a "Mi nivel" y "Ranking <empresa>"; no solo en el panel lateral». El portal gana `#100x` solo con `X100_SCORE_PRIVATE` (`portalFiles`, 7.º parámetro); URL como estado (`#100x?org=<id>&orden=media&dir=desc`). El panel lateral conserva su tab.

- [x] Comentario de Tomás (2026-11-29): «Los modos de instalación se llaman Organización e Individuo, no A y B». Renombrado en 0C, 0D (es y en), diseño y READMEs; no queda ninguna mención a Prompt/Modo A o B.
- [x] Comentario de Tomás (2026-11-29): «El protocolo de instalación obliga a Claude a preguntar con el módulo de preguntas (AskUserQuestion), con opciones según la licencia del usuario, y a preguntar o sugerir los dominios y la lista de correos personales/individuos». `docs/0D_*` (protocolo de preguntas: tipo de instalación, dominios, individuos aceptados, confirmación; lee `~/.claude.json` antes y recomienda según plan y rol; texto con las mismas opciones si la superficie no tiene el módulo).
- [x] Comentario de Tomás (2026-11-29): «La instalación para el usuario final debe ser copiar y pegar una sola cosa». Un solo prompt (0C); para el equipo, una sola línea `/masters-llave <llave>`, solo si el ranking dice que falta la llave.
- [x] Llaves por organización (no por equipo) y `/masters-llave`: Managed settings > `~/.claude/x100-score-keys.json` > `settings.json` solo de la primera organización que lo usó; `X100_SCORE_PRIVATE` solo en empresa interna. Registro único por persona y llave (causa del re-registro en cada reinicio: registros simultáneos y token rotado en el servidor).
- [ ] Sin verificar [?]: que el rol Admin (no Owner) pueda ver Managed settings; que el `env` baje solo en el app de escritorio; cuánto de la línea `/masters-llave …` lee el modelo desde el historial de la conversación.
- [x] Comentario de Tomás (2026-11-29): «el ranking de los clientes de 100x (tab 3) debería ser idéntico al ranking de empresa demo solo que agrega a nivel 3 la información y permite drill down hacia abajo». El tab «100x» ES el ranking de empresa (mismo panel y mismo script de `visuals.ts`, sin pantalla propia), un nivel arriba:
  - Nivel 3 `#100x`: cada fila es una organización cliente (puntaje, nivel, categorías y métricas = media de sus personas con puntaje en 30 días; columna «Personas»).
  - Nivel 2 `#100x?org=<id>`: el ranking de esa organización, sus personas como «Usuario NN».
  - Nivel 1 `#100x?org=<id>&persona=<NN>`: la misma hoja de persona.
  - `orden` y `dir` viajan en la URL; «←» en cada nivel.
  - La copia anónima no trae nombre, nivel real, días, ADN, áreas, licencia, resumen, recomendaciones ni consumo: esas columnas, filtros, ejes y bloques NO se dibujan (nunca «en formación» ni un cero). **0.8:** esto quedó viejo para el nivel real, el ADN y el perfil: desde 0.8 la copia /6 SÍ trae el nivel real, el ADN y el perfil (Expertise por área), y esas columnas, filtros y ejes se dibujan en el tab «100x» (decisión de Tomás del 2026-11-29/30; ver `docs/0A_PLAN_X100_MASTERS_080.md`, trabajo 6). Siguen sin viajar: nombre, días, licencia, resumen, recomendaciones, consumo, Ocupación y evidencia de las áreas.
  - Regla para lo que venga: lo nuevo del ranking de empresa llega solo al tab «100x»; no crear vistas propias en `global-portal.ts`.

## Ronda 2026-12-30 (0.12)

1. Ranking: solo Nivel real, ADN, área más fuerte en ocupación, área más fuerte en conocimiento y las cuatro categorías. Iconos y números; la etiqueta sale al pasar el cursor. Un icono distinto por ADN.
2. Todo en un pantallazo, media pantalla, sin desplazamiento horizontal.
3. Nombres con mayúscula solo en la primera letra. Encabezados en «Nivel real», no en mayúsculas.
4. El AI Score se abre desde cualquier sesión, también de nube; si no se puede, como artefacto.
5. La medición incluye todo Claude, no solo Claude Code: Cowork, chat, proyectos y artefactos, por una vía oficial.
6. El ranking muestra las primeras 15 filas, ocupa el ancho de la página y no se desplaza en horizontal. Cada columna tiene su icono. Impacto sale en la vista inicial.
7. Cada gráfico de «Mi nivel», del ranking de la empresa y de 100x tiene el selector «Actual | Evolución». Los gráficos y las tablas no cambian de lugar.
8. La banda sobre la barra de comandos mide 25 % menos y cambia de mensaje cada 20 minutos.
9. Nada se publica hasta que Tomás lo diga.
10. La evolución se dibuja con áreas apiladas, no con líneas. En las áreas de negocio, un clic abre las subáreas.
11. Las áreas de negocio en el tiempo son dos gráficas, Ocupación y Expertise, como la gráfica de Cobranza: áreas sólidas, línea clara entre bandas, punto rojo y total al final, nombre abajo.
12. La campana en el tiempo es tridimensional.
13. Sin las tablas «Qué partes de Claude cuentan», «Tu entorno de Claude» y «Otras IA». Otras IA va en la segunda línea del pie.
14. **Regla de diseño 100x: un control cambia el dibujo, nada más.** Ningún botón, título, recuadro o gráfico cambia de tamaño ni de lugar al hacer clic. Un control que no aplica queda en su sitio, apagado. Se comprueba con `scripts/mide_layout.js`.
15. En los Spiderweb, la evolución muestra solo el nivel momentáneo. El nivel real es una línea resaltada dentro de la misma gráfica. Sin tabla debajo.
16. Las dos gráficas de áreas de negocio tienen historial. El Expertise es suma de puntos, no base 100 %: sube con el tiempo. La Ocupación queda como está.
17. En el ranking, los mini gráficos de la evolución se quedan. La tabla crece con una transición suave: es la única excepción a la regla 14.
18. La pestaña 100x también tiene Evolución.
