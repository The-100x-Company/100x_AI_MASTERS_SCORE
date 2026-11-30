# x100-masters · Claude Masters (The 100x Company)

Mide qué tan bien usa Claude cada persona y envía los puntajes, nunca los prompts.

- **30 métricas, niveles 1 a 5**, en tres categorías: uso de la herramienta (40 %), estructuración y elaboración (40 %), impacto y valor de negocio (20 %).
- **Evaluadores:** el código cuenta el uso en cada prompt y herramienta; Haiku lee cada ventana de 10 prompts; Sonnet hace la evaluación completa una vez al día y escribe las recomendaciones. Cada métrica enviada dice qué evaluador la calificó. Los evaluadores leen lo que la persona escribió, sin los avisos del sistema que el app antepone: hasta 4.000 caracteres por prompt (los primeros 3.000 y los últimos 1.000 si es más largo), y como máximo 60.000 caracteres de extractos por llamada.
- **Envío:** cada 10 prompts, una vez al día y al cerrar la sesión, solo desde correos de los dominios del grupo con sesión verificada.
- **En pantalla:** un botón ⬡ en la banda y `/masters` abren el panel con las telarañas, las métricas y las recomendaciones.
