# x100-masters · AI Score (The 100x Company)

Mide qué tan bien usa Claude cada persona y envía los puntajes cifrados en la computadora, nunca los prompts.

- **30 métricas, niveles 1 a 5**, en tres categorías: uso de la herramienta (40 %), estructuración y elaboración (40 %), impacto y valor de negocio (20 %).
- **Evaluadores:** el código cuenta el uso en cada prompt y herramienta; Haiku lee cada ventana de 10 prompts; Sonnet hace la evaluación completa una vez al día y escribe las recomendaciones. Cada métrica enviada dice qué evaluador la calificó. Los evaluadores leen lo que la persona escribió, sin los avisos del sistema que el app antepone: hasta 4.000 caracteres por prompt (los primeros 3.000 y los últimos 1.000 si es más largo), y como máximo 60.000 caracteres de extractos por llamada.
- **Envío (0.7.0):** cada 10 prompts, una vez al día y al cerrar la sesión, solo con la llave de la empresa (`X100_SCORE_KEY`, una por organización: Managed settings, o lo guardado con `/masters-llave <llave>` en `~/.claude/x100-score-keys.json`; `/masters-llave` sin argumento dice de dónde se lee); sin llave no se registra ni se envía nada. Se cifra TODO en el equipo (nombre, puntaje, métricas, resumen, consumo): en claro quedan la empresa, el hash de la persona, el día y la versión. Móvil y nube salen «sin medir» si no hay ningún día con dato en este equipo.
- **Ranking:** el servidor entrega filas cifradas y el mod las abre con la llave y arma el equipo; varias cuentas de una persona se muestran con un ícono sin texto.
- **En pantalla:** un botón ⬡ en la banda y `/masters` abren el panel con las telarañas, las métricas y las recomendaciones.

- **Instalación:** un solo prompt que se pega en Claude; el agente pregunta si es **Organización** o **Individuo** y el resto. Guía: `docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md`; pasos del agente: `docs/0D_AGENTE_INSTALAR_X100_MASTERS.md`.
