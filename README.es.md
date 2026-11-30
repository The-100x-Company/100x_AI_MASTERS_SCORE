# AI Score by The 100x Company

[English](README.md) · **Español** · [Português](README.pt.md) · [Français](README.fr.md)

AI Score es un mod de Claude Code que mide qué tan bien usa Claude cada persona y lo muestra como un puntaje, un nivel y un mapa de fortalezas. Todo se calcula en la computadora de la persona y se envía cifrado con una llave que es de su empresa; los prompts nunca salen.

Corre dentro de Claude Code (terminal y pestaña **Code** del app de escritorio). No toca la pestaña Chat, Cowork ni claude.ai.

![Mi nivel: puntaje, nivel real frente a nivel momentáneo, ADN de talento y Spiderweb Charts](docs/img/ai-score-my-level.png)

![Ranking del equipo con filtro por nivel y columnas de nivel real, nivel momentáneo, ADN y perfil](docs/img/ai-score-ranking.png)

![Vista 100x: organizaciones comparadas con datos anónimos](docs/img/ai-score-100x-organizations.png)

## Abierto a cualquiera (desde 0.9.0)

No hace falta llave ni código para empezar: instalas el plugin y tienes tu propio score. Una empresa enciende su ranking pegando una llave (`/masters-llave`); 100x confirma cada empresa nueva antes de abrir su ranking. Una persona sola envía únicamente la copia anónima para 100x. Detalles: [guía de instalación](docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md).

## Qué mide

- **41 métricas en 4 categorías**, cada una calificada en una escala de seniority de «sin evidencia» a «referente» y convertida en un puntaje de 0 a 100. Pesos: uso de la herramienta 30 %, estructuración y elaboración 30 %, sistematización y recursividad 20 %, valor de negocio 20 %.
  - *Herramienta:* cuánto y qué tan a fondo usas Claude (frecuencia, jornada, profundidad, variedad, skills, conectores, escritorio, móvil, artefactos, nube).
  - *Estructura:* cómo planteas y conduces el trabajo (objetivo, contexto, criterios de terminado, excepciones, preguntas, verificación).
  - *Sistema:* si conviertes lo que haces en sistema (memoria, SOPs, comandos, loops, automatizaciones, agentes).
  - *Valor:* si trabajas sobre lo que mueve el negocio (KPIs, metas, línea base, retorno, prioridad, cierre).
- **Quién califica qué.** El código cuenta lo que se puede contar (20 métricas). Haiku lee cada ventana de 10 prompts y Sonnet hace una evaluación completa una vez al día y escribe las recomendaciones (las otras 21 métricas). Los dos corren por la propia sesión de Claude de la persona.
- **Diez niveles con nombre** para el puntaje de 0 a 100.
- **Nivel real frente a nivel momentáneo.** El *nivel real* es el más alto que alcanzaste al menos 10 días en los últimos 60, 3 de ellos dentro de 15 días seguidos; se queda 180 días, así que unas vacaciones no lo bajan. El *nivel momentáneo* sigue tu actividad reciente.
- **Áreas de negocio.** 8 áreas con 44 subáreas (growth y marketing, ventas y revenue, producto y diseño, ingeniería y datos, operaciones, talento, finanzas y legal, I+D). Cada subárea recibe dos lecturas con todo tu historial: *Ocupación* (si haces ese tipo de trabajo) y *Expertise* (si piensas como alguien de esa área). Muestran si eres especialista o generalista.
- **ADN de talento.** 11 arquetipos (10 más Learner); tu ADN es el par que mejor te describe, con un compañero ideal y un maestro ideal de tu equipo.
- **Empujones diarios** que escribe Sonnet sobre lo de ayer, dirigidos a los hábitos que más mueven el puntaje.

## Privacidad y cifrado

- **Los prompts nunca salen de la computadora.** Ni su texto ni frases sueltas. Un modelo de Claude, por tu propia sesión, lee extractos para calificarlos, igual que con cualquier mensaje que le mandas a Claude. Nadie más los recibe.
- **Todo lo que se envía se cifra en la computadora** con la llave de tu empresa (XChaCha20-Poly1305). El servidor guarda solo texto cifrado. Quien tenga acceso a la base, 100x incluido, no puede leer nombres, puntajes ni textos. Solo los abre quien tiene la llave de la empresa.
- **Los correos nunca salen.** La base identifica a la persona con un HMAC calculado con la llave de la empresa: no se puede revertir ni recalcular a partir de un correo sin esa llave. El dominio sí queda en claro.
- **Lo que queda en claro:** id de la empresa, el identificador HMAC de la persona, herramienta (`claude-code`), fechas, versión del mod e id de la llave.
- **Prueba de llave en el alta.** La base entrega un token de acceso solo a una instalación que demuestra tener la llave de la empresa (una prueba calculada con la llave; la llave nunca se envía). 100x carga un verificador de la llave de cada empresa (no es la llave y no abre nada). Mientras no esté cargado el verificador de una empresa, nadie de esa empresa puede registrarse.
- **Una llave por organización.** Una computadora con cuentas de dos empresas cifra cada cuenta con la llave de su propia organización, nunca con la de la otra.
- **Copia anónima para 100x, siempre activa y declarada al instalar.** Va cifrada con la llave pública de 100x, así que solo 100x la abre. Trae: nombre de la organización, un seudónimo estable por persona, puntaje, nivel, nivel real, ADN de talento, expertise por área y la fecha. No trae nombre, correo, resumen, recomendaciones ni consumo. Sirve para comparar organizaciones, no personas. No se puede apagar.
- **El resumen, las recomendaciones y el consumo de tokens del propio mod** viajan en un sobre aparte que el servidor entrega solo a quien declara rol de owner o admin.

El contrato completo: [docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md](docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md).

## Instalación

Un solo prompt, el mismo para todos. Se pega en Claude Code; el agente lee la cuenta y pregunta lo que necesita.

```text
Instala el mod «AI Score by The 100x Co». Sigue las instrucciones de:
https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS.md
```

**Organización** (un Owner de la organización de Claude, una vez). Pega el prompt en Claude y contesta unas preguntas (dominios de la empresa, personas fuera de esos dominios que deben entrar). El agente crea la llave de la empresa en ese equipo y deja listo un JSON. El admin guarda la llave en su gestor de contraseñas, pega el JSON en claude.ai en **Organization settings > Claude Code > Managed settings** y le manda a 100x un mensaje de alta con el verificador de la llave (no es la llave) y sin correos. Después, cada persona de la empresa recibe el mod sola.

**Individuo** (cuenta personal, miembro sin rol de owner). Una línea: pega el mismo prompt. El agente instala el plugin y tú pegas, tú mismo, la línea `/masters-llave …` que te dio tu admin, en una sesión nueva, y luego escribes `/clear`. El agente nunca pide la llave en el chat ni la escribe en un archivo.

Requisitos: Claude Code 2.1.286 o posterior y `git` (el agente lo instala si falta).

Guías: [docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md](docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md) (qué hace cada quien, rotación y recuperación de la llave) y [docs/0D_AGENTE_INSTALAR_X100_MASTERS.md](docs/0D_AGENTE_INSTALAR_X100_MASTERS.md) (los pasos del agente).

## Idiomas

En esta versión el mod habla español e inglés. Elige el idioma por el ajuste de idioma de Claude y el del sistema, con español de respaldo. El panel, el portal, la banda sobre el prompt y los empujones lo siguen. Portugués y francés: próximamente, sin fecha. Quien tenga el sistema en otro idioma ve el mod en español.

## Límites conocidos

- Mide solo Claude Code: terminal y pestaña Code del app de escritorio.
- Móvil y nube se ven solo por rastro local: días con sesiones manejadas por Remote Control, y sesiones cloud, rutinas y tareas programadas lanzadas o gestionadas desde este equipo. Lo que ocurre por completo fuera del equipo no se ve. Sin rastro, la métrica muestra «sin medir» y no entra al promedio.
- El dominio y el rol de owner o admin los declara el mod; la base no puede verificarlos contra Anthropic. Quien se registre sin la llave de la empresa recibe sobres que no puede abrir.
- Quien tenga la llave de la empresa lee todo lo de esa empresa. Se reparte solo por canal privado.
- Las listas que carga 100x (individuos aceptados, admins, perfiles vinculados) usan el SHA-256 simple de cada correo, así que quien conoce un correo puede comprobar si está en esas listas. En cada alta el servidor recibe ese hash simple solo para buscarlo y no lo guarda. En todo lo demás la persona es el identificador HMAC.
- `claude --safe-mode` apaga todos los mods.

## Preguntas frecuentes

**¿Mi jefe ve mis prompts?** No. Los prompts nunca salen de tu computadora. Tu jefe ve lo que ve cualquiera en el ranking de la empresa: puntaje, niveles, ADN y perfil. Los owners y admins además ven las gráficas del equipo y el detalle de cada persona (con resumen y recomendaciones).

**¿Qué pasa si perdemos la llave?** Los datos ya enviados quedan ilegibles para siempre, para la empresa y para 100x: no hay copia ni recuperación en 100x. Un Owner puede volver a leer la llave en Managed settings. Si ya no está en ningún lado, el admin crea una llave nueva (`k2`), se reparte como siempre y cada equipo reenvía su historia local. La historia que estaba en el servidor se pierde. Detalle en la guía 0C, sección «Recuperar la llave».

**¿100x ve mi empresa?** 100x ve la copia anónima: nombre de la organización, un seudónimo por persona, puntajes y niveles. No puede leer nombres, correos, resúmenes, recomendaciones ni consumo, y no puede saber quién hay detrás de un seudónimo.

**¿Funciona con varias cuentas u organizaciones en un mismo equipo?** Sí. Cada cuenta usa la llave de su propia organización; nunca se mezclan. Si una persona tiene cuentas en varias empresas, 100x puede vincularlas en un perfil combinado (más abajo). El ranking de cada empresa muestra entonces el resultado combinado con un ícono pequeño.

**¿Qué implica vincular cuentas?** Se suman los contadores de uso de esas cuentas y se queda el mejor nivel de texto. De las personas vinculadas, 100x además ve sus contadores de actividad, nunca prompts.

**¿Cómo se desinstala?** Individuo: `claude plugin uninstall x100-masters@ism-mods`, y borra `~/.claude/x100-score-keys.json` si quieres quitar la llave guardada. Organización: un Owner quita la entrada `x100-masters@ism-mods` (y `X100_SCORE_KEY`) de Managed settings; un plugin activado por Managed settings no se puede desactivar desde el equipo.

## Development

Usar el CLI que trae el app de escritorio (el `claude` de terminal debe ser 2.1.286 o posterior):

```powershell
claude plugin validate .
claude plugin test plugins/x100-masters
python -I scripts/build.py --check
```

Publicar una versión: subir `version` en `plugins/<mod>/.claude-plugin/plugin.json`, commitear en `main` y correr `.\scripts\0A_PUBLICAR.ps1 -Mod <mod>`. Revisa, empuja `main`, mueve `release` y etiqueta `<mod>-v<version>`. Las computadoras la reciben en su siguiente sesión o con `/reload-plugins`. Sin versión nueva nadie se actualiza. `release` es producción: protegerla en GitHub.

El JSON de Managed settings no lleva versión y no cambia nunca: [deploy/managed-settings.ism-mods.json](deploy/managed-settings.ism-mods.json) es el genérico, y los de [100x](deploy/managed-settings.100x.json) e [ISMO](deploy/managed-settings.ismo.json) quedan listos para pegar una vez copiada la llave de Bitwarden.

<sub>Otros mods de este repositorio</sub>

| <sub>Mod</sub> | <sub>Qué hace</sub> |
|---|---|
| <sub>`x100-org-badge`</sub> | <sub>Muestra `ISMO` en la banda sobre el prompt y entre las etiquetas de modo.</sub> |
| <sub>`x100-solo-resultado`</sub> | <sub>Respuestas en cuatro partes (pasos, resultados, alertas, próximas acciones) y el hilo sin pasos. `/solo-resultado` lo apaga por sesión.</sub> |
