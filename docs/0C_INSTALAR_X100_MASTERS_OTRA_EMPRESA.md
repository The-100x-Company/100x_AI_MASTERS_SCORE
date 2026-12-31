# Instalar «Tu AI Score by The 100x Co» en otra empresa

> **Desde 0.11 basta una línea.** Ver [Instalación](../README.es.md#instalación). Lo de abajo sirve para rotar o recuperar la llave y para empresas ya instaladas. Esta guía describe la 0.12, **en revisión, sin publicar**.

English: [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md)

Un solo mod sirve a todas las empresas (el plugin se llama `x100-masters`; lo que se ve es «Tu AI Score»). Lo que va al ranking se cifra con una **llave de organización** que crea el admin: sin la llave nadie puede leerlo. Cada organización ve solo su ranking. La organización es su llave: no hay dominios ni aprobación de 100x.

## INFO de instalación (léela antes de instalar)

**Qué se mide.** Cómo usa Claude cada persona: 41 dimensiones en 4 categorías (herramienta, estructura, sistema, valor), nivel real y nivel momentáneo, radiografía de talento y áreas de negocio. Se calcula en la computadora de cada persona.

**Qué va al servidor, cifrado con la llave de la organización.** Nombre, puntaje, nivel, categorías, métricas, talento, áreas, historia, consumo de tokens del mod y rol. Solo quien tiene la llave de la organización los abre. El resumen y los consejos no se envían al servidor.

**Qué queda en claro.** Id y nombre de la organización, código de la persona (derivado de su llave; el correo nunca sale), dominio del correo, herramienta (`claude-code`), fechas, versión del mod e id de la llave.

**Qué ve 100x, según «¿Qué ve 100x?».** El mod manda a 100x una copia cifrada con la llave pública de 100x, que solo 100x abre.
- **Todo (organización, nombres y puntajes)** (por defecto): la organización, el nombre, el seudónimo estable, el puntaje, las categorías, el nivel por métrica, el nivel real, la columna ADN, el expertise por área, su historia (puntaje, nivel real, categorías) y, si la persona enlazó cuentas, el puntaje combinado.
- **Organización y puntajes:** lo mismo sin nombre («Usuario NN»).
- **Solo puntajes, anónimo:** los puntajes sin la organización y sin nombre.

Para una organización decide su owner, por todas las personas. Una persona sola decide ella (`/masters-datos 100x <todo|anonimo>`). Un owner o admin puede nombrar visores de toda la organización que no son owner (por ejemplo, la directora de RH) con `/masters-visores correo1 correo2 …`: el mod convierte cada correo en un identificador ligado a la llave en esa computadora y los correos no salen. Nunca trae resumen, recomendaciones, consumo, ocupación por área ni ninguna frase.

**Los prompts nunca se envían.** Ni su texto ni frases sueltas. El mod lee hasta 60 días de Claude Code y de Cowork en la computadora, con la propia cuenta de Claude. El chat de claude.ai solo entra si la persona usa `/masters chat` con su exportación oficial.

**Artefacto privado.** Una vez al día la computadora publica la página propia como artefacto privado en claude.ai, con sus consejos, los resultados de negocio que publicó y el ranking que ya ve. No va cifrado con la llave. `/masters artefacto no` lo apaga. Sin verificar en una cuenta real.

**Pendiente de aprobación del dueño.** Las migraciones `deploy/sql/0016_x100_masters_impacto.sql` (Impacto) y `0017_x100_masters_pasado.sql` (semanas pasadas para Evolución; solo funciones de lectura) no están aplicadas. Tampoco `0018_x100_masters_no_pisa.sql` (un envío incompleto no borra uno completo).

**Control de cada persona.** Ve un aviso una vez. `/masters-datos` muestra el último envío exacto; `/masters-pausa` detiene los envíos.

**Una llave por organización.** Una computadora puede usar cuentas de dos empresas: cada cuenta cifra con la llave de su propia organización, nunca con la de la otra.

**Rotar la llave.** Se crea una llave nueva con id `k2` y se pone en `X100_SCORE_KEY` de Managed settings con la anterior en `X100_SCORE_KEY_PREV`. Quien la recibe con `/masters-llave k2…` conserva sola la anterior como respaldo. Los equipos abren lo viejo con la anterior y envían lo nuevo con `k2`; cuando todos hayan enviado con `k2`, se quita `X100_SCORE_KEY_PREV`.

**Si se pierde la llave.** Los datos enviados quedan ilegibles para siempre, para la empresa y para 100x: no hay copia ni recuperación en 100x. Ver «Recuperar la llave» más abajo.

## Qué hace cada quien

**Admin de la organización (una vez).** Es el Owner, Primary owner o Admin de la organización de Claude. Instala con una línea, escribe `/masters-empresa <todo|organizacion|anonimo>` y copia la línea del equipo. Guarda esa línea en su gestor de contraseñas. No hay nada que enviar a 100x.

**Cada persona.** Pega la línea del equipo y queda en el ranking. La línea lleva la llave: queda en el historial de esa conversación, así que conviene borrarla después. Si el Owner usa Managed settings, nadie pega nada; la entrega **puede tardar** (se consulta al arrancar Claude Code y cada hora). Quien ya tiene el mod por Managed settings no pega la línea. El aviso «1 userConfig option not yet set» se puede ignorar si usas el mod solo.

**100x.** No aprueba ni registra nada. Recibe la copia que dicen las respuestas a «¿Qué ve 100x?».

## Dos formas de instalar

Las dos llevan al mismo agente y a las mismas preguntas. Los pasos completos viven en [0D_AGENTE_INSTALAR_X100_MASTERS.md](0D_AGENTE_INSTALAR_X100_MASTERS.md).

**Con la página** (`docs/site/score/index.html`). La persona contesta 3 preguntas, y la página arma en vivo el prompt exacto para pegar en Claude Code. El prompt manda al agente a leer el 0D de la rama `release` y trae las respuestas ya dadas: el agente no las repite. La página no envía nada a ningún servidor; su estado vive en la URL.

**Pidiéndoselo a Claude.** La persona escribe: «Instala Tu AI Score desde The-100x-Company/100x_AI_MASTERS_SCORE». El agente lee el 0D y hace las mismas preguntas, una por una, con el módulo de preguntas.

Las preguntas (la opción recomendada va primero):

1. **¿Para quién?** **Toda mi organización** (solo para Owner, Primary owner o Admin de una cuenta Team o Enterprise) o **Solo mi cuenta**. Una cuenta de miembro o personal pasa directo a «Solo mi cuenta».
2. **¿Qué ve 100x?** **Todo (organización, nombres y puntajes)**, **Organización y puntajes** o **Solo puntajes, anónimo**. Para la organización decide el owner, por todas las personas; para «Solo mi cuenta», la persona.
3. **¿Tienes otra cuenta de Claude?** **No**, o **Sí, quiero sumarla**: se explica `/masters-enlazar` (un código en una cuenta, `/masters-enlazar <código>` en la otra; máximo 2 cuentas; el combinado se ve por defecto).
4. **Confirmar.** Resumen de 3 líneas (qué se escribe, qué se envía). **Instalar** o **Cancelar**.

Con «Solo mi cuenta» el agente instala el plugin y no hay llave. Si el admin de su organización le dio una línea `/masters-llave …`, la persona la pega ella misma en el cuadro de mensaje. El agente no la pide en el chat ni la escribe en archivos. Conviene hacerlo en una sesión nueva y borrar esa conversación después: lo que se escribe en una sesión puede quedar en su historial.

La llave es un secreto de la empresa: quien la tiene lee los datos de todos sus equipos. Reenvía la línea solo por un canal privado, nunca en un canal público ni por correo abierto.

### La línea `/masters-llave`

- `/masters-llave <llave>` guarda la llave en `~/.claude/x100-score-keys.json`, bajo la organización de la cuenta activa, y responde con una línea: «Llave k1 guardada para <empresa>», «Llave no válida» o «Esta cuenta no pertenece a una empresa registrada». Si ya había otra con id distinto, la anterior queda como respaldo. Después registra, envía y refresca el ranking.
- `/masters-llave` sin nada dice de dónde lee la llave la cuenta activa (Managed settings, este equipo, `settings.json` o ninguna) y su id; nunca el valor.
- Orden de lectura para la cuenta activa: Managed settings de su organización, luego lo guardado con `/masters-llave`, y por último `env.X100_SCORE_KEY` de `settings.json`, que solo vale como respaldo de la primera organización que lo usó. Otra organización en la misma computadora lo ignora.
- La línea que se escribe queda en el historial de esa conversación y puede llegar al modelo [?: el motor no deja ocultar los argumentos de un comando, y no se verificó cuánto del historial lee el modelo]. El mod no la manda a ningún servicio de evaluación ni la guarda en su estado.

## Qué hace 100x (0.10)

Nada por cada organización. `/masters-llave <llave> <todo|organizacion|anonimo>` crea la organización activa al instante (nombre de la organización de Claude, sin dominios ni correos). Quien tiene la llave entra al ranking; quien no la tiene no obtiene nada. 100x ajusta `ve_100x` por organización solo si el owner se lo pide (SQL al final de `deploy/sql/0015_x100_masters_abierto.sql`).

## Recuperar la llave

La llave es `X100_SCORE_KEY`, con formato `k1.` más 43 caracteres. 100x **no puede recuperarla**: nunca la recibe. Excepción: en la vía del zip (abajo) 100x crea la llave y guarda una copia.

**Dónde vive.**

- **Managed settings en claude.ai** (Organization settings › Claude Code › Managed settings), campo `env.X100_SCORE_KEY`. La puede leer cualquier Owner de la organización de Claude, actual o futuro. [?: no está verificado si el rol Admin, sin ser Owner, puede ver Managed settings.]
- **En cada equipo**, `/masters-llave` sin argumento dice de dónde la lee (Managed settings o este equipo) y su id, sin mostrar el valor.
- **El gestor de contraseñas del admin**, donde el agente le pidió guardarla al instalar.

**Si cambió el admin.** El nuevo Owner la copia de Managed settings; no hace falta nada de quien instaló.

**Miembro sin Managed settings.** Se copia de un equipo que aún la tenga: en `~/.claude/x100-score-keys.json` (Windows: `%USERPROFILE%\.claude\x100-score-keys.json`), la entrada de su organización, campo `X100_SCORE_KEY`. En equipos instalados antes de 0.7.1 puede estar en `~/.claude/settings.json` → `env.X100_SCORE_KEY`. Se reparte con la línea `/masters-llave <llave>`, por un canal privado.

**Pérdida total** (ya no está en ningún lado). Se genera una llave nueva `k2` (ver «Rotar la llave» en el 0D), se reparte como siempre y cada computadora reenvía sus últimos 60 días con ella. **Se pierde la historia anterior del servidor**: lo cifrado con `k1` no se puede abrir. Las computadoras conservan su propia historia local.

## Sin git: zip en claude.ai (0.10.1)

Para organizaciones cuyos equipos no tienen `git` (pasa con el app de escritorio en Windows: `claude plugin marketplace add` falla con «Command 'git' not found»). No hay agente ni preguntas del lado del cliente.

- **100x** corre `node --experimental-strip-types scripts/x100_alta_cliente.mts <CLI> --nombre "<Nombre>"`. El script genera la llave, la guarda primero en Bitwarden (`<CLI>_SCORE_KEY`), crea la organización activa en el servidor (`x100_masters_alta_org`, nivel `todo`; `--ve` para otro) y deja dos archivos en `C:\100x\zScratch\X100_MASTERS_<CLI>\`: el plugin (`.zip`) y la llave (`_MANAGED.json`, solo `env`). Nunca imprime la llave. `--dry-run` ensaya sin Bitwarden ni servidor.
- **El Owner** sigue https://www.the100xco.com/score/subir/?c=<CLI>: sube el zip (Organization settings › Plugins › Upload a plugin, acceso «Required»), suma `env.X100_SCORE_KEY` a Managed settings sin borrar lo que ya está (si existen `ism-mods` y `x100-masters@ism-mods`, quita solo esas entradas), reinicia la app y abre `/masters`. Requisitos de claude.ai: Owner o Primary Owner, plan Team o Enterprise, Skills y Cowork activos. Cada miembro lo recibe como `x100-masters@synced` en su siguiente sesión (Claude Code 2.1.273 o más).
- **Actualizaciones:** el zip no depende del cliente. Tras publicar una versión, `x100_alta_cliente.mts <CLI> --zip` lo regenera y el Owner lo vuelve a subir en el mismo marketplace; claude.ai lo entrega a todos. El mod avisa a owners y admins de una instalación por zip (un toast por versión y una línea en la banda) cuando `release` tiene una versión más nueva.
- **Quien ya lo intentó con carpeta local:** desinstalar `x100-masters@ism-mods`, quitar el marketplace `ism-mods` y borrar el archivo de texto con la llave. Desde 0.10.1 el mod también funciona leído desde una carpeta fuera de `.claude` (usa la carpeta del usuario).
- Sin verificar en una organización real: que un plugin subido cargue el mod y que el `env` de Managed settings llegue sin el marketplace.

## Qué hay que saber del despliegue

- Las instalaciones nuevas usan la línea o el JSON que copia `/masters-empresa managed` (marketplace `ai-score`, sin `git`).
- Las instalaciones anteriores usan `deploy/managed-settings.ism-mods.json` (`x100-masters@ism-mods`). Ese archivo no lleva versión y **no cambia**: apunta a la rama `release`. La llave va aparte, en `env.X100_SCORE_KEY`.
- Esa vía anterior necesita `git` en la computadora.
- claude.ai conserva y reparte el `env` de Managed settings (plan Team), pero la bajada a cada equipo **puede tardar**: se consulta al arrancar Claude Code y cada hora ([documentación oficial](https://code.claude.com/docs/en/server-managed-settings)). En un equipo que solo usa el app de escritorio no bajó tras dos reinicios (unos 15 min); bajó al abrir una sesión de terminal `claude` con `/login` de la cuenta de la organización, sin diálogo de aprobación. No se ha visto bajar sola en el app [?]: puede tardar; si el ranking dice que falta la llave, se pega la línea `/masters-llave …`.
- El mod lee las llaves de la cuenta activa en este orden: `~/.claude/remote-settings.json` (lo que entrega claude.ai), `~/.claude/x100-score-keys.json` (lo que guarda `/masters-llave`) y `~/.claude/settings.json` (solo como respaldo de la primera organización que lo usó). Sin llave, una persona sola envía su copia para 100x y un sobre que solo ella abre.
- Owners y admins ven el Spiderweb y la campana del equipo después de su primer envío, que es el que declara su rol. Ese envío llega al terminar el barrido del historial o al cerrar la sesión.

## Actualizaciones (para 100x)

1. Subir `version` en `plugins/x100-masters/.claude-plugin/plugin.json` y commitear en `main`.
2. `.\scripts\0A_PUBLICAR.ps1 -Mod x100-masters` (mueve la rama `release`).
3. Cada computadora la recibe en su siguiente sesión (hasta ~10 min después del primer mensaje) o con `/reload-plugins`.

Sin versión nueva en `plugin.json` nadie se actualiza. Managed settings y el prompt no se tocan.

## Qué protege la base

- Cifrado de extremo a extremo: la base guarda sobres cifrados con la llave de la empresa. Sin la llave no se lee nada.
- Sin correos: la base guarda el código de la persona derivado de su llave; nunca el correo.
- Llave de instalación: el mod la pide en su primer registro; la base guarda solo su hash. Sin ella no hay envío ni lectura. Se registra una sola vez por persona y llave.
- Tablas cerradas, solo funciones revisadas, con límites por empresa. Una empresa nunca recibe los sobres de otra.
- El consumo de tokens del mod y el rol van en un sobre aparte que el servidor entrega solo a quien declara rol de owner o admin. El resumen y los consejos no se envían.

## Límites conocidos

- El rol (owner o admin) lo declara el mod: la base no puede verificarlo contra Anthropic. Aun así, quien se registre sin la llave de la organización recibe sobres que no puede abrir.
- Quien tenga la llave de la empresa lee todo lo de esa empresa. Por eso se reparte solo por canal privado y se guarda en el gestor de contraseñas.
- 100x recibe solo la copia descrita en «Qué ve 100x»; es su única lectura sobre los datos de una organización.
- Las funciones de la 0.6.x siguen vivas mientras algún equipo no haya pasado a la 0.7.0. Hasta que se borre el histórico en claro, los datos anteriores a la 0.7.0 siguen legibles en la base.

## Alta abierta (0.10)

Cualquiera se suma al score sin pasar por 100x:

- **Persona sola** («Solo mi cuenta»). Instala el plugin y funciona, sin llave. Su score es solo suyo. A 100x llega lo que ella decide en «¿Qué ve 100x?» (por defecto todo) y un sobre que nadie más puede abrir, sellado con una llave personal que se hace en su computadora. En 100x aparece como «Comunidad».
- **Organización** («Toda mi organización»). El Owner, Primary owner o Admin genera la llave y pega `/masters-llave <llave> <todo|organizacion|anonimo>`: la organización nace activa, sin aprobación. La organización es su llave.
- **Miembro sin la llave** usa el score personal hasta pegar la línea `/masters-llave …` de su admin.
- **Límite declarado:** el servidor no puede comprobar el rol contra Anthropic; quien crea una organización con una llave propia solo obtiene un ranking de quienes tengan esa llave.
