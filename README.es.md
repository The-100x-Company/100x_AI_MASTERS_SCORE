# Tu AI Score by The 100x Co

[English](README.md) · **Español** · [Português](README.pt.md) · [Français](README.fr.md)

Tu AI Score es un mod de Claude Code que mide qué tan bien usa Claude cada persona y lo muestra como un puntaje, un nivel y un mapa de fortalezas. El puntaje se calcula en la computadora de la persona. Lo que va al ranking se cifra ahí primero. Los prompts nunca se envían.

Corre dentro de Claude Code (terminal y pestaña **Code** del app de escritorio). También lee Cowork en la computadora y, si lo pides, la exportación de tu chat de claude.ai.

> Esta página describe la 0.12. La 0.12 está **en revisión, sin publicar**.

![Mi nivel: puntaje, nivel real frente a nivel momentáneo, ADN de talento y Spiderweb Charts](docs/img/ai-score-my-level.png)

![Ranking del equipo con filtro por nivel y columnas de nivel real, nivel momentáneo, ADN y perfil](docs/img/ai-score-ranking.png)

![Vista 100x: organizaciones comparadas](docs/img/ai-score-100x-organizations.png)

## Abierto a cualquiera (desde 0.9.0)

No hace falta llave ni código para empezar. Instalas el plugin y tienes tu propio score. Una empresa enciende su ranking al momento: un Owner o Admin lo crea en `/masters`. Una persona sola envía la copia para 100x y un sobre que solo ella puede abrir. Detalles: [guía de instalación](docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md).

## Nuevo en 0.12 (en revisión, sin publicar)

- **Evolución:** gráficas de áreas apiladas en el tiempo en cada gráfica de Mi nivel, del ranking de la empresa y de 100x. Necesita dos días de datos.
- **Áreas de negocio en el tiempo:** Ocupación y Expertise, una gráfica cada una. Un clic en un área muestra sus subáreas.
- **Campana:** una superficie 3D en el tiempo.
- **Ranking:** un icono por columna, 15 filas al inicio.
- **Impacto:** resultados de negocio contra su propio valor inicial. Publicar uno necesita un cambio en el servidor (`0016`) que espera aprobación.
- **Todo Claude:** cuentan Claude Code, Cowork y la exportación del chat de claude.ai.
- **Banda:** un mensaje nuevo cada 20 minutos.
- **Artefacto privado:** tu página se abre desde la nube o tu teléfono.

Las semanas anteriores de otras personas en Evolución necesitan un cambio en el servidor (`0017`) que espera aprobación.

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
- **Empujones** que Sonnet escribe una vez al día sobre lo de ayer. La banda sobre el prompt cambia de mensaje cada 20 minutos.
- **Todo Claude.** Claude Code cuenta en vivo. Cowork cuenta una vez al día. El chat y los proyectos cuentan si agregas tu exportación. Agregar una fuente nunca baja una cifra. No cuentan Claude in Chrome ni Office.

## Comandos

| Comando | Qué hace |
|---|---|
| `/masters` | Abre tu panel. |
| `/masters reporte` | Abre la página completa en el navegador. |
| `/masters chat [ruta del ZIP]` | Agrega tu chat de claude.ai desde tu exportación. `/masters chat quitar` lo quita. |
| `/masters artefacto no` | Detiene el artefacto privado. `/masters artefacto` lo enciende de nuevo. |
| `/masters-empresa [todo\|organizacion\|anonimo] [nombre]` | Owner o Admin: crea el ranking o copia la línea del equipo. También `managed` y `dominios`. |
| `/masters-llave [llave] [todo\|organizacion\|anonimo]` | Guarda la llave de la empresa. Sin nada: de dónde se lee la llave. |
| `/masters-datos [100x anonimo\|todo]` | Muestra el último envío. Una persona sola elige qué ve 100x. |
| `/masters-pausa [estado]` | Detiene o reanuda los envíos. |
| `/masters-enlazar [código\|salir\|oculto\|visible]` | Une tus cuentas, hasta 2. |
| `/masters-visores [correos]` | Owner o Admin: quién más ve toda la organización. |

## Privacidad y cifrado

- **Los prompts nunca se envían.** Ni su texto ni frases sueltas. Un modelo de Claude, por tu propia sesión, lee extractos para calificarlos, como con cualquier mensaje que le mandas a Claude.
- **Cowork se lee una vez al día** en tu computadora.
- **El chat de Claude se lee solo si lo pides.** `/masters chat` lee la exportación oficial de claude.ai que tú descargas. Se lee en tu computadora y la copia descomprimida se borra. Tu ZIP se queda.
- **Tu página se publica como tu artefacto privado.** Una vez al día tu computadora la publica en tu cuenta de claude.ai. Solo tú puedes abrirlo, hasta que lo compartas. No va cifrado con la llave de la empresa.
  - Lleva tu propia vista: tus consejos y los resultados de negocio que publicaste. No lleva las notas de la radiografía.
  - Lleva el ranking que ya ves, sin los datos solo de admins y sin la pestaña 100x.
  - Se apaga con `/masters artefacto no`. Un artefacto que ya existe se queda hasta que lo borres en claude.ai.
  - Sin verificar en una cuenta real.
- **Lo que va al servidor se cifra en tu computadora** (XChaCha20-Poly1305). Una empresa usa la llave de la empresa. Una persona sola usa una llave personal. El servidor guarda texto cifrado.
- **100x recibe su propia copia**, cifrada con la llave pública de 100x. La copia no se puede apagar. `/masters-pausa` detiene todos los envíos.
  - `todo` (por defecto): organización, tu nombre (después del aviso) y puntajes.
  - `organizacion`: organización y puntajes, sin nombre.
  - `anonimo`: puntajes, sin organización y sin nombre.
  - Puntajes quiere decir: un seudónimo estable, puntaje, nivel, métricas, categorías, nivel real, ADN de talento, expertise por área, su historia (puntaje, nivel real, categorías), el puntaje combinado de cuentas enlazadas y la fecha.
  - Nunca lleva correo, resumen, consejos, consumo, ocupación ni frases.
  - Una empresa: quien la crea elige por todos. Una persona sola: `/masters-datos 100x anonimo` o `/masters-datos 100x todo`.
- **El resumen y los consejos no se envían al servidor.** Los owners y admins reciben solo el consumo de tokens del mod y el rol.
- **Los resultados de negocio** llegan a la empresa solo cuando los publicas, cifrados con la llave de la empresa.
- **Los correos nunca salen.** La base identifica a la persona con un HMAC calculado con la llave. No se puede revertir sin esa llave. El dominio del correo queda en claro.
- **En claro:** id y nombre de la empresa, el identificador HMAC de la persona, herramienta (`claude-code`), fechas, versión del mod e id de la llave.
- **Prueba de llave en el alta.** La base guarda un verificador de la llave de la empresa, que se envía al crear la empresa. No es la llave y no abre nada. Solo una instalación que demuestra tener la llave recibe un token de acceso.
- **Una llave por organización.** Una computadora con cuentas de dos empresas cifra cada cuenta con la llave de su propia organización.

El contrato: [docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md](docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md).

## Instalación

Necesita Claude Code 2.1.275 o posterior (la versión que `claude plugin validate` indica para este tipo de instalación).

**Antes de pegar:** si tu organización ya te entrega el mod por Managed settings, no pegues la línea. Tendrías el mod dos veces.

**Una persona.** Pega esta línea en Claude Code (terminal o pestaña Code de la app). No necesita `git`.

```text
Instala Tu AI Score: ejecuta claude plugin install x100-masters --marketplace https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/release/instala/marketplace.json (en lugar de «claude» usa el ejecutable de la variable CLAUDE_CODE_EXECPATH, si existe) y después dime que abra una sesión nueva y escriba /masters.
```

Puedes ignorar el aviso «1 userConfig option not yet set».

**Tu empresa.** Un Owner o Admin instala con la línea de arriba, escribe `/masters` y elige qué ve 100x. El mod crea la llave en esa computadora y copia la línea del equipo. Cada persona pega esa línea y queda en el ranking.

**Sin que nadie pegue nada** (Team o Enterprise). El Owner oprime «Copiar JSON para claude.ai» y lo suma en **Organization settings > Claude Code > Managed settings**. No borres los ajustes que ya están ahí.

- La línea del equipo lleva la llave de la empresa. Envíala por un canal privado y guárdala en tu gestor de contraseñas.
- La línea se queda en el historial de la conversación donde se pega. Borra esa conversación después.
- Una cuenta personal no entra sola al ranking de la empresa: la persona oprime «Unir esta cuenta».
- Versión nueva: el mod avisa y se actualiza con un clic. Con Managed settings llega sola.

Versiones anteriores se probaron con Claude Code 2.1.332 y 2.1.358 en Windows. Sin verificar: macOS, la instalación de una línea desde la rama publicada, el artefacto en una cuenta real.

## Idiomas

En esta versión el mod habla español e inglés. Elige el idioma por el ajuste de idioma de Claude y el del sistema, con español de respaldo. El panel, el portal, la banda sobre el prompt y los empujones lo siguen. Portugués y francés: próximamente, sin fecha. Quien tenga el sistema en otro idioma ve el mod en español.

## Límites conocidos

- Lee Claude Code, Cowork y la exportación del chat. No puede leer claude.ai por sí solo. No cuentan Claude in Chrome ni Office.
- Los formatos de Cowork y de la exportación del chat no están documentados. Sin verificar con una sesión real ni con una exportación real.
- Móvil y nube se ven solo por rastro local: días con sesiones manejadas por Remote Control, y sesiones cloud, rutinas y tareas programadas lanzadas o gestionadas desde esta computadora. Sin rastro, la métrica muestra «sin medir» y no entra al promedio.
- El dominio y el rol de owner o admin los declara el mod. La base no puede verificarlos contra Anthropic. Quien se registre sin la llave de la empresa recibe sobres que no puede abrir.
- Quien tenga la llave de la empresa lee todo lo de esa empresa. Se comparte solo por canal privado.
- Las listas que carga 100x (individuos aceptados, admins, perfiles vinculados) usan el SHA-256 simple de cada correo, así que quien conoce un correo puede comprobar si está en esas listas. En cada alta el servidor recibe ese hash simple solo para buscarlo y no lo guarda.
- `claude --safe-mode` apaga todos los mods.

## Preguntas frecuentes

**¿Mi jefe ve mis prompts?** No. Los prompts nunca se envían. Tu jefe ve lo que ve cualquiera en el ranking de la empresa: puntaje, niveles, ADN y perfil. Los owners y admins además ven las gráficas del equipo y el detalle de cada persona. No reciben tu resumen ni tus consejos.

**¿Qué ve 100x?** Su propia copia, con el nivel elegido: `todo` (por defecto, con tu nombre), `organizacion` o `anonimo`. Ver Privacidad.

**¿Qué pasa si perdemos la llave?** Los datos ya enviados quedan ilegibles para siempre. Un Owner puede leer de nuevo la llave en Managed settings. Si ya no está en ningún lado, el admin crea una llave nueva (`k2`), se comparte como siempre y cada computadora reenvía su historia local. La historia del servidor se pierde. Excepción: si 100x dio de alta tu empresa por la vía del zip, 100x creó la llave y guarda una copia. Detalle en la guía 0C, sección «Recuperar la llave».

**¿Funciona con varias cuentas u organizaciones en una misma computadora?** Sí. Cada cuenta usa la llave de su propia organización.

**¿Qué hace enlazar cuentas?** `/masters-enlazar` une hasta 2 cuentas de una persona en un puntaje combinado. Tus computadoras lo calculan. Tu empresa lo ve, salvo que escribas `/masters-enlazar oculto`.

**¿Cómo se desinstala?**

- Instalado con la línea: `claude plugin uninstall x100-masters@ai-score`.
- Entregado por Managed settings: un Owner quita `x100-masters@ai-score` (o `x100-masters@ism-mods` en configuraciones anteriores) y `X100_SCORE_KEY`. No se puede apagar desde tu computadora.
- Subido como zip en claude.ai (`x100-masters@synced`): un Owner quita el plugin ahí.
- Para quitar la llave guardada, borra `~/.claude/x100-score-keys.json`. Para quitar el artefacto, bórralo en claude.ai.

## Development

Usar el CLI que trae el app de escritorio (el `claude` de terminal debe ser 2.1.286 o posterior):

```powershell
claude plugin validate .
claude plugin test plugins/x100-masters
python -I scripts/build.py --check
```

Publicar una versión: subir `version` en `plugins/<mod>/.claude-plugin/plugin.json`, commitear en `main` y correr `.\scripts\0A_PUBLICAR.ps1 -Mod <mod>`. Revisa, empuja `main`, mueve `release` y etiqueta `<mod>-v<version>`. Las computadoras la reciben en su siguiente sesión o con `/reload-plugins`. Sin versión nueva nadie se actualiza. `release` es producción: protegerla en GitHub.

El JSON de Managed settings no lleva versión y no cambia nunca: [deploy/managed-settings.ism-mods.json](deploy/managed-settings.ism-mods.json) es el genérico, y los de [100x](deploy/managed-settings.100x.json) e [ISMO](deploy/managed-settings.ismo.json) quedan listos para sumar a Managed settings una vez copiada la llave de Bitwarden. Súmalos; no borres lo que ya está.

<sub>Otros mods de este repositorio</sub>

| <sub>Mod</sub> | <sub>Qué hace</sub> |
|---|---|
| <sub>`x100-org-badge`</sub> | <sub>Muestra `ISMO` en la banda sobre el prompt y entre las etiquetas de modo.</sub> |
| <sub>`x100-solo-resultado`</sub> | <sub>Respuestas en cuatro partes (pasos, resultados, alertas, próximas acciones) y el hilo sin pasos. `/solo-resultado` lo apaga por sesión.</sub> |
