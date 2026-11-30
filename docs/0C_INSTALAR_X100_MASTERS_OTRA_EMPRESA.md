# Instalar «AI Score» en otra empresa

English: [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md)

Un solo mod sirve a todas las empresas (el plugin se llama `x100-masters`; lo que se ve es «AI Score»). Todo lo que sale de la computadora va cifrado con una **llave de empresa** que crea el admin: sin la llave nadie puede leerlo, ni siquiera 100x. Cada empresa ve solo su ranking.

## INFO de instalación (léela antes de instalar)

**Qué se mide.** Cómo usa Claude cada persona: 41 dimensiones en 4 categorías (herramienta, estructura, sistema, valor), nivel real y nivel momentáneo, radiografía de talento y áreas de negocio. Se calcula en la computadora de cada persona.

**Qué sale de la computadora, todo cifrado con la llave de la empresa.** Nombre, puntaje, nivel, categorías, métricas, resumen, recomendaciones, talento, áreas, consumo del propio mod, rol y licencia. Nadie con acceso a la base, 100x incluido, puede leer nombres, puntajes ni textos. Solo quien tiene la llave de la empresa los abre.

**Qué queda en claro.** Id de la empresa, hash del correo, herramienta (`claude-code`), fechas, versión del mod e id de la llave. El hash es un código del correo; el correo en sí nunca sale.

**Copia anónima para 100x, siempre activa.** Además del envío de la empresa, el mod manda a 100x una copia cifrada con la llave pública de 100x, que solo 100x abre. Trae: nombre de la organización, un seudónimo estable por persona (no es reversible sin la llave), puntaje, categorías, nivel por métrica, nivel real, la columna ADN (nombre del par y sus dos arquetipos, sin puntajes) y el nivel de expertise (0 a 5) por área de negocio y subárea, y fecha. No trae nombre, correo, resumen, recomendaciones, consumo, ocupación por área ni ninguna frase. Sirve para comparar organizaciones, no personas. No se puede apagar.

**Los prompts nunca salen.** Ni su texto ni frases sueltas. Las frases de la radiografía y la evidencia de las áreas se quedan en la computadora.

**Una llave por organización.** Una computadora puede usar cuentas de dos empresas: cada cuenta cifra con la llave de su propia organización, nunca con la de la otra.

**Rotar la llave.** Se crea una llave nueva con id `k2` y se pone en `X100_SCORE_KEY` de Managed settings con la anterior en `X100_SCORE_KEY_PREV`. Quien la recibe con `/masters-llave k2…` conserva sola la anterior como respaldo. Los equipos abren lo viejo con la anterior y envían lo nuevo con `k2`; cuando todos hayan enviado con `k2`, se quita `X100_SCORE_KEY_PREV`.

**Si se pierde la llave.** Los datos enviados quedan ilegibles para siempre, para la empresa y para 100x: no hay copia ni recuperación en 100x. Ver «Recuperar la llave» más abajo.

## Qué hace cada quien

**Admin de la organización (una vez).** Es el Owner o Primary owner de la organización de Claude. Pega el prompt de abajo en Claude Code y contesta unas preguntas (tipo de instalación, dominios, individuos aceptados). El agente genera la llave, arma el JSON de Managed settings y deja tres textos listos. El admin guarda la llave en su gestor de contraseñas, pega el JSON en claude.ai y manda el mensaje de alta a 100x.

**Cada persona (nada).** Si la empresa usa cuenta de Claude de la organización, el mod le llega solo, con su llave, por Managed settings. La entrega **puede tardar**: se consulta al arrancar Claude Code y cada hora. Si el ranking dice que falta la llave, pega en el cuadro de mensaje la línea `/masters-llave …` que le dio su admin. Una vez.

**100x (da de alta).** Recibe el mensaje de alta y registra la empresa (dominios, id de organización, hashes de los individuos aceptados y el verificador de la llave, que no es la llave: 0.8). Nunca recibe la llave ni correos.

## Un solo prompt

Es lo único que hay que copiar y pegar. Es el mismo para el admin y para cada persona: el agente lee la cuenta de quien lo pega, **pregunta con el módulo de preguntas** (opciones según su licencia y su rol) y después instala sin más preguntas. Los pasos completos viven en [0D_AGENTE_INSTALAR_X100_MASTERS.md](0D_AGENTE_INSTALAR_X100_MASTERS.md).

```text
Instala el mod «AI Score by The 100x Co». Sigue las instrucciones de:
https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS.md
```

Lo que pregunta el agente:

1. **Tipo de instalación.** **Organización** (recomendada si la cuenta es Team o Enterprise y su rol es Owner o Primary owner: reparte plugin y llave a todos por Managed settings), **Individuo** (recomendada para cuentas Pro, Max o personales, o miembros sin rol de owner: necesita la línea `/masters-llave …` de su admin) o **Ya tengo la llave de mi empresa**.
2. **Dominios de la empresa** (solo Organización). Sugiere el dominio del correo de la cuenta; se pueden agregar otros.
3. **Individuos aceptados** (solo Organización). Correos de personas fuera de esos dominios (cuentas personales, consultores); «Ninguno por ahora» es la primera opción. Se convierten en hash en esa computadora; los correos no salen de ella.
4. **Confirmación** con el resumen de lo que va a hacer.

Con **Individuo**, el agente instala el plugin y le pide a la persona pegar ella misma la línea `/masters-llave …` en el cuadro de mensaje. El agente no la pide en el chat ni la escribe en archivos. Conviene hacerlo en una sesión nueva y escribir `/clear` después: lo que se escribe en una sesión puede quedar en su historial.

La llave es un secreto de la empresa: quien la tiene lee los datos de todos sus equipos. Reenvía la línea solo por un canal privado, nunca en un canal público ni por correo abierto.

### La línea `/masters-llave`

- `/masters-llave <llave>` guarda la llave en `~/.claude/x100-score-keys.json`, bajo la organización de la cuenta activa, y responde con una línea: «Llave k1 guardada para <empresa>», «Llave no válida» o «Esta cuenta no pertenece a una empresa registrada». Si ya había otra con id distinto, la anterior queda como respaldo. Después registra, envía y refresca el ranking.
- `/masters-llave` sin nada dice de dónde lee la llave la cuenta activa (Managed settings, este equipo, `settings.json` o ninguna) y su id; nunca el valor.
- Orden de lectura para la cuenta activa: Managed settings de su organización, luego lo guardado con `/masters-llave`, y por último `env.X100_SCORE_KEY` de `settings.json`, que solo vale como respaldo de la primera organización que lo usó. Otra organización en la misma computadora lo ignora.
- La línea que se escribe queda en el historial de esa conversación y puede llegar al modelo [?: el motor no deja ocultar los argumentos de un comando, y no se verificó cuánto del historial lee el modelo]. El mod no la manda a ningún servicio de evaluación ni la guarda en su estado.

## Qué hace 100x (una vez por empresa)

- Recibe del admin el **mensaje de alta** que deja listo el agente: nombre de la empresa, dominios, id de organización de Claude, hashes de los individuos aceptados y el **verificador** de la llave (64 hex que el prompt calcula en el equipo del admin; no es la llave y no abre nada: con él la base comprueba que quien se registra tiene la llave). Nunca recibe la llave ni correos.
- Da de alta la empresa en `x100_masters.empresas` (un agente con el MCP de Supabase lo hace en 1 minuto) y carga los hashes aceptados en `x100_masters.aceptados`:

```sql
insert into x100_masters.empresas (nombre, organizacion, dominios)
values ('<Nombre>', '<uuid de la organización>', array['<dominio1.com>', '<dominio2.com>'])
returning id;

insert into x100_masters.aceptados (empresa, persona)
values ('<id de la empresa>', '<hash1>'), ('<id de la empresa>', '<hash2>');
```

- Para agregar un dominio después: `update x100_masters.empresas set dominios = dominios || array['nuevo.com'] where nombre = '<Nombre>';`
- Una persona entra al ranking si su correo es de un dominio de la empresa o si su hash está en `aceptados` (por ejemplo, un consultor con correo ajeno). Aunque use un plan personal fuera del Team.

## Recuperar la llave

La llave es `X100_SCORE_KEY`, con formato `k1.` más 43 caracteres. 100x **no puede recuperarla**: nunca la recibe.

**Dónde vive.**

- **Managed settings en claude.ai** (Organization settings › Claude Code › Managed settings), campo `env.X100_SCORE_KEY`. La puede leer cualquier Owner de la organización de Claude, actual o futuro. [?: no está verificado si el rol Admin, sin ser Owner, puede ver Managed settings.]
- **En cada equipo**, `/masters-llave` sin argumento dice de dónde la lee (Managed settings o este equipo) y su id, sin mostrar el valor.
- **El gestor de contraseñas del admin**, donde el agente le pidió guardarla al instalar.

**Si cambió el admin.** El nuevo Owner la copia de Managed settings; no hace falta nada de quien instaló.

**Instalación Individuo sin Managed settings.** Se copia de un equipo que aún la tenga: en `~/.claude/x100-score-keys.json` (Windows: `%USERPROFILE%\.claude\x100-score-keys.json`), la entrada de su organización, campo `X100_SCORE_KEY`. En equipos instalados antes de 0.7.1 puede estar en `~/.claude/settings.json` → `env.X100_SCORE_KEY`. Se reparte con la línea `/masters-llave <llave>`, por un canal privado.

**Pérdida total** (ya no está en ningún lado). Se genera una llave nueva `k2` (se vuelve a pegar el prompt, se elige Organización y se le dice al agente que repone una llave perdida: usa `k2`, nunca repite un id), se reparte como siempre y cada equipo reenvía sus últimos 60 días con ella. **Se pierde la historia anterior del servidor**: lo cifrado con `k1` no se puede abrir. Los equipos conservan su propia historia local de 60 días, que es lo que se reenvía.

## Qué hay que saber del despliegue

- El JSON de `deploy/managed-settings.ism-mods.json` (marketplace y plugin) no lleva versión ni hash y **no cambia nunca**: apunta a la rama `release` de este repo con actualización automática. La llave va aparte, en `env.X100_SCORE_KEY`, y la arma el agente.
- Requisito: la computadora tiene `git` (el marketplace se descarga por HTTPS desde GitHub; el repo es público, sin cuenta). El agente lo instala si falta. Con Managed settings, una computadora sin git no recibe el mod hasta que lo tenga.
- claude.ai conserva y reparte el `env` de Managed settings (plan Team), pero la bajada a cada equipo **puede tardar**: se consulta al arrancar Claude Code y cada hora ([documentación oficial](https://code.claude.com/docs/en/server-managed-settings)). En un equipo que solo usa el app de escritorio no bajó tras dos reinicios (unos 15 min); bajó al abrir una sesión de terminal `claude` con `/login` de la cuenta de la organización, sin diálogo de aprobación. No se ha visto bajar sola en el app [?]: puede tardar; si el ranking dice que falta la llave, se pega la línea `/masters-llave …`.
- El mod lee las llaves de la cuenta activa en este orden: `~/.claude/remote-settings.json` (lo que entrega claude.ai), `~/.claude/x100-score-keys.json` (lo que guarda `/masters-llave`) y `~/.claude/settings.json` (solo como respaldo de la primera organización que lo usó). Sin llave el mod no envía nada; el panel local sigue funcionando y la pestaña del equipo avisa que falta.
- Owners y admins ven el Spiderweb y la campana del equipo después de su primer envío, que es el que declara su rol. Ese envío llega al terminar el barrido del historial o al cerrar la sesión.

## Actualizaciones (para 100x)

1. Subir `version` en `plugins/x100-masters/.claude-plugin/plugin.json` y commitear en `main`.
2. `.\scripts\0A_PUBLICAR.ps1 -Mod x100-masters` (mueve la rama `release`).
3. Cada computadora la recibe en su siguiente sesión (hasta ~10 min después del primer mensaje) o con `/reload-plugins`.

Sin versión nueva en `plugin.json` nadie se actualiza. Managed settings y el prompt no se tocan.

## Qué protege la base

- Cifrado de extremo a extremo: la base guarda sobres cifrados con la llave de la empresa. Sin la llave no se lee nada.
- Sin correos: la base guarda el hash del correo y el dominio.
- Llave de instalación: el mod la pide en su primer registro; la base guarda solo su hash. Sin ella no hay envío ni lectura. Se registra una sola vez por persona y llave.
- Tablas cerradas, solo funciones revisadas, con límites por empresa. Una empresa nunca recibe los sobres de otra.
- El consumo de tokens del mod y el resumen y las recomendaciones van en un sobre aparte que el servidor entrega solo a quien declara rol de owner o admin.

## Límites conocidos

- Quien conoce un correo puede calcular su hash. El hash evita que alguien saque la lista de correos; no oculta si una persona concreta participa.
- El dominio y el rol (owner o admin) los declara el mod: la base no puede verificarlos contra Anthropic. Aun así, quien se registre sin la llave de empresa recibe sobres que no puede abrir.
- Quien tenga la llave de la empresa lee todo lo de esa empresa. Por eso se reparte solo por canal privado y se guarda en el gestor de contraseñas.
- 100x recibe la copia anónima descrita arriba; es la única lectura de 100x sobre los datos de una empresa. Para las personas que 100x vincula en un perfil combinado (varias cuentas de una misma persona), 100x además ve sus contadores de actividad, nunca prompts.
- Las funciones de la 0.6.x siguen vivas mientras algún equipo no haya pasado a la 0.7.0. Hasta que se borre el histórico en claro, los datos anteriores a la 0.7.0 siguen legibles en la base.

## Alta abierta (desde 0.9.0)

Cualquiera puede sumarse al score sin pasar por 100x:

- **Persona sola.** Instala el plugin y funciona, sin llave. Su score es solo suyo (no hay ranking de equipo). A 100x llega únicamente la copia anónima de siempre (sin nombre, correo, resumen ni recomendaciones) y un sobre que nadie más puede abrir, sellado con una llave personal que se hace en su computadora. En 100x aparece como «Comunidad».
- **Organización por autoservicio.** El Owner o Admin de la organización de Claude genera la llave como siempre (prompt de arriba) y pega `/masters-llave <llave>` en su cuenta. Si el dominio de su correo (que no sea de correo gratuito) no está dado de alta, el mod pide el alta a 100x con el dominio, el id de la organización y el verificador (nunca la llave) y queda **por confirmar**. Mientras 100x no la apruebe, todos usan el score personal; al aprobarla, el ranking se enciende solo con la llave que ya se repartió.
- **Quien tiene correo de una empresa dada de alta pero no la llave** usa el score personal hasta pegar la línea `/masters-llave …` de su admin.
- 100x aprueba o rechaza cada solicitud a mano (consulta y comandos al final de `deploy/sql/0013_x100_masters_abierta.sql`) después de comprobar que quien la pidió es de esa empresa. Nada cuelga de una empresa pendiente: rechazarla es borrar la fila.
