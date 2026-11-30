# x100-masters 0.8.0 · Plan de la corrida del 2026-11-30 (14:00 → 17:00 hora de México)

Encargo de Tomás, con sus respuestas ya dadas. Quien ejecute esto NO vuelve a preguntar: decide con lo
escrito aquí, y lo que no pueda cerrar lo deja en el reporte final. Meta: a las 17:00 la 0.8.0 está en
`release`, probada de punta a punta, lista para que cualquier cliente la instale.

## 0. Punto de partida

- Repo `C:\100x\01_APPS\ISM_APP_CLAUDEMODS`, rama `fix/x100-masters-071-tab-portal` (commit `9d7e572` o
  posterior): 0.7.1 SIN publicar = tab «100x» como ranking de empresa en 3 niveles + llaves por organización +
  `/masters-llave` + docs Organización/Individuo. En `release` está la 0.7.0.
- Contrato de cifrado: `docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md`. Checklist obligatoria (pasarla a CADA
  subagente de interfaz, o el hook lo bloquea): `docs/0A_CHECKLIST_X100_MASTERS.md`.
- Estándares: `C:\100x\0A_ENV\06 Estandares\0A Estandar Nomenclatura Global.md` (leer antes de nombrar
  cualquier activo), `0E Estandar Desarrollo Apps.md`. Anti-slop: `C:\100x\0C_BRAIN\01_GUSTO\`.
- CLI del app (pruebas): buscar el `claude.exe` más reciente bajo
  `C:\Users\TomasMorenoPlese\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\claude-code\`.
  `plugin test plugins/x100-masters`, `plugin validate .`, `python -I scripts/build.py --check`.
- Base: Supabase `oqhqazffrdeegqesukia`, schema `x100_masters` (ES PRODUCCIÓN). Migraciones solo aditivas;
  los RPC de 0.6.x y 0.7.0 siguen vivos. Los `DELETE` por MCP están bloqueados: no dejar filas de prueba
  (usar transacciones con rollback o `herramienta` de prueba que luego limpia Tomás con SQL dado en el reporte).
- Secretos: Bitwarden Secrets Manager (`bws`, proyecto `100x Integrations`). Nunca en chat, repo, logs ni
  archivos fuera de `~/.claude/`. Ventanas de PowerShell ocultas.
- Método: Opus/Fable diseña, revisa y prueba; Sonnet construye. Subagentes en paralelo solo si no tocan los
  mismos archivos (`register.tsx`, `visuals.ts` y `score.ts` son cuellos de botella: secuenciar).
- Sin estimaciones en semanas. Formato de respuesta final de `~/.claude/CLAUDE.md`.

## 1. Trabajos (decisiones cerradas)

1. **Idiomas: ES, EN, PT, FR.** Detección automática por idioma del sistema/Claude, respaldo español.
   Cubre panel, portal, banda, empujones, textos de rúbrica y guía, y los consejos de Haiku/Sonnet (se pide la
   respuesta en el idioma detectado). Un solo diccionario por idioma; ninguna cadena visible fuera de él.
   Prueba: no quedan cadenas sin traducir (test que recorre claves) y el portal renderiza en los 4.
2. **Recalibración: un nivel más dura** en dimensiones y en áreas de negocio. Lo que hoy da 4 pasa a ~3; un
   usuario típico queda en 2–3 de 5; el 5 exige evidencia repetida. En áreas: «mencionar» un tema NO puntúa;
   hace falta trabajo concreto, reiterado, o que se note que la persona entiende de lo que habla. Revisar
   rúbricas (`rubric.ts`, `areas-rubric.ts`), cortes (`score.ts`), casos dorados (`areas-golden.ts`) y línea base
   (`baseline*.ts`); ajustar los casos dorados a la escala nueva. Revisar si faltan subcategorías de áreas de
   negocio y agregar MÁXIMO 7, solo si de verdad falta algo (justificar cada una en el reporte).
   **Se recalcula todo:** cada equipo recalcula su ventana con la escala nueva y reenvía; el portal marca
   discretamente «escala 0.8» en la evolución.
3. **Nivel real más exigente.** Texto: «El nivel más alto que alcanzaste al menos 10 días en los últimos 60,
   3 de ellos dentro de 15 días seguidos. Se queda 180 días». Reglas: una «vez» = un día en que se alcanzó el
   nivel (una o varias veces ese día); 10 días en los últimos 60; al menos 3 dentro de una misma ventana de 15
   días de calendario; permanencia 180 días. La ventana de datos sube de 45 a 60 días (uso, `scoreLog`,
   reenvío; el servidor ya admite `dia` hasta hoy-60).
4. **Revisión de código completa, nivel alto,** de todo `plugins/x100-masters/` y `deploy/sql/0010*`
   (corrección, seguridad del cifrado y de los RPC, fugas de llave a store/logs/portal). Corregir lo grave;
   lo menor va al reporte.
5. **Móvil y nube: rastro local ampliado.** Móvil = días con sesiones manejadas por Remote Control (registros
   `bridge-session` en los transcripts; reconstruye historia en el barrido). Nube = sesiones cloud, rutinas y
   tareas programadas lanzadas o gestionadas desde el equipo (revisar transcripts y herramientas:
   `RemoteTrigger` con acción distinta de list/get, `start_session`/`move_to_cloud`, `scheduled-tasks`,
   `CronCreate`, y cualquier marca de sesión cloud visible localmente). Lo hecho 100 % fuera del equipo sigue
   sin verse: se declara en el texto de la métrica. Sin autodeclaración.
6. **Rankings (empresa y todos los clientes 100x).**
   - Filtro en el encabezado por nivel (todos / cada rango), además de los filtros actuales; va en la URL.
   - Tabla compacta con columnas visibles: Persona · Nivel real · Nivel momentáneo · ADN · Perfil.
   - En las columnas de nivel se muestra solo el nombre del rango («Experto»), nunca «Nivel 6 Experto».
   - **Perfil** = por EXPERTISE en áreas de negocio (no por ocupación), con nombres de forma + área:
     «Especialista en Finanzas» (I), «T: Ventas + Datos», «Pi: …», «Peine: …», «Generalista». Reglas de
     corte documentadas y probadas; traducido a los 4 idiomas.
   - **La copia anónima para 100x se amplía** con nivel real, ADN (talento) y expertise por área, para que el
     ranking de clientes 100x tenga las mismas columnas. Sigue sin nombre, correo, resumen, recomendaciones ni
     consumo. Actualizar el contrato (§5), el INFO de instalación y el esquema (`x100-masters/6`).
7. **Motion: solo microinteracciones** en el portal (entradas cortas, hover, dibujo de Spiderweb/barras),
   respetando «reducir movimiento». Sin historia, sin scroll narrativo, sin librerías externas.
8. **Página de GitHub.** README en inglés por defecto + ES, PT, FR enlazados; capturas reales del portal
   (Mi nivel, Ranking, tab 100x con datos ficticios), qué mide, privacidad/cifrado, instalación de una línea,
   preguntas frecuentes. Presentada como «AI Score by The 100x Company».
9. **Renombrar hoy** repo y catálogo a un nombre 100x (leer el estándar de nomenclatura; decidido por Tomás:
   repo `100x_AI_MASTERS_SCORE`; catálogo `x100-mods` como propuesta). Orden seguro: (a) publicar la 0.8.0 con los nombres actuales y
   comprobar que BST la recibe; (b) renombrar el repo en GitHub (la URL vieja redirige) y actualizar remotos,
   scripts y docs; (c) cambiar el id del catálogo SOLO si se comprueba en BST que un equipo con el JSON viejo
   sigue actualizando o hay una ruta de migración probada; si no, dejar `ism-mods` como id y reportarlo.
   Dejar listo el JSON nuevo de Managed settings para 100x e ISMO.
10. **Clientes: dejar todo listo para instalar.**
    - **ISMO:** generar su llave (`k1.…`, 32 bytes del sistema), guardarla en Bitwarden como `ISM_SCORE_KEY`
      con nota completa (mismo formato que `X100_SCORE_KEY`), y dejar el JSON de Managed settings listo.
    - **Prompts corporativos (Organización)** para ISMO, WarnerBros y 2R Travel: un archivo por empresa, listo
      para copiar y pegar, en `J:\My Drive` (carpeta según nomenclatura). Sin llaves dentro: el prompt la genera
      en el equipo del admin (ISMO usa la ya generada: indicar que se toma de Bitwarden). WarnerBros y 2R Travel
      no existen en `x100_masters.empresas`: el alta se hace cuando vuelva su «mensaje de alta».
    - **Prompts individuales (Individuo)** para Felipe Escalera (ISMO) y Holman Jimenez (100x): texto listo,
      con el paso «pega la línea `/masters-llave …`»; la línea con la llave NO va en el archivo: se indica el
      secreto de Bitwarden del que Tomás la copia. Si sus correos no son del dominio de la empresa, hay que
      darlos de alta en `aceptados` por hash: pedir el correo a Tomás en el reporte.
    - **Perfiles a fusionar:** Tomás ya está (4 cuentas). Dejar en el reporte el procedimiento de una línea
      para fusionar a otra persona (hashes → `x100_masters.perfiles`) y preguntar a quién más.
    - Histórico en claro de ISMO (`0011`): NO se borra en esta corrida.

## 2. Pruebas de punta a punta (obligatorias antes de publicar)

- Las tres verificaciones del CLI en verde.
- Ida y vuelta real contra la base desde BST con las llaves reales (alta `registro2`, `envia` con esquema /6,
  `equipo2` abre, `global` abre con la privada, `aportes`/`combina`), sin dejar filas de prueba.
- Consulta SQL que muestre que `x100_masters.sobres` solo contiene texto cifrado.
- Portal generado con datos ficticios en los 4 idiomas, abierto en el navegador integrado: capturas de Mi
  nivel, Ranking (con filtro por nivel y columnas nuevas), tab 100x en sus 3 niveles; sin errores de consola.
- `/masters-llave` probado en el arnés y, si el motor lo permite, en una sesión real.
- Dos organizaciones en un mismo equipo no comparten llave.
- Tras publicar: comprobar que BST instala la 0.8.0 y que llega al menos un sobre /6 cifrado.

## 3. Publicación

Automática SOLO si todo lo de §2 pasa y la revisión de código no deja hallazgos graves abiertos: versión
`0.8.0` en `plugin.json` y `VERSION`, fusionar a `main`, `scripts\0A_PUBLICAR.ps1 -Mod x100-masters`.
Si algo falla: NO publicar; dejar la rama lista y decir exactamente qué falta.

## 4. Cierre

- Reporte final con el formato de `~/.claude/CLAUDE.md`: tabla tarea · estado · evidencia · hora del último
  dato real. Capturas abiertas al frente.
- Captura de decisiones en el cerebro (skill `100x-brain:capture`).
- Actualizar las notas de `X100_SCORE_KEY`, `X100_SCORE_PRIVATE` e `ISM_SCORE_KEY` en Bitwarden si cambian
  rutas, repo o nombres.
- Lista de lo que Tomás debe hacer al despertar (pegar JSON en claude.ai de 100x e ISMO, enviar prompts).
