# Instalar «AI Score» en otra empresa

English: [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md)

Un solo mod sirve a todas las empresas (el plugin se llama `x100-masters`; lo que se ve es «AI Score»). Desde la 0.7.0 todo lo que sale de la computadora va cifrado con una **llave de empresa** que crea el admin: sin la llave nadie puede leerlo, ni siquiera 100x. Cada empresa ve solo su ranking.

## INFO de instalación (léela antes de instalar)

**Qué se mide.** Cómo usa Claude cada persona: 41 dimensiones en 4 categorías (herramienta, estructura, sistema, valor), nivel real y nivel momentáneo, radiografía de talento y áreas de negocio. Se calcula en la computadora de cada persona.

**Qué sale de la computadora, todo cifrado con la llave de la empresa.** Nombre, puntaje, nivel, categorías, métricas, resumen, recomendaciones, talento, áreas, consumo del propio mod, rol y licencia. Nadie con acceso a la base, 100x incluido, puede leer nombres, puntajes ni textos. Solo quien tiene la llave de la empresa los abre.

**Qué queda en claro.** Id de la empresa, hash del correo, herramienta (`claude-code`), fechas, versión del mod e id de la llave. El hash es un código del correo; el correo en sí nunca sale.

**Copia anónima para 100x, siempre activa.** Además del envío de la empresa, el mod manda a 100x una copia cifrada con la llave pública de 100x, que solo 100x abre. Trae: nombre de la organización, un seudónimo estable por persona (no es reversible sin la llave), puntaje, categorías, nivel por métrica y fecha. No trae nombre, resumen, recomendaciones ni consumo. Sirve para comparar organizaciones, no personas. No se puede apagar.

**Los prompts nunca salen.** Ni su texto ni frases sueltas. Las frases de la radiografía y la evidencia de las áreas se quedan en la computadora.

**Rotar la llave.** Se crea una llave nueva con id `k2`, se pone en `X100_SCORE_KEY` y la anterior pasa a `X100_SCORE_KEY_PREV`. Los equipos abren lo viejo con la anterior y envían lo nuevo con `k2`. Cuando todos los equipos hayan enviado con `k2`, se quita `X100_SCORE_KEY_PREV`.

**Si se pierde la llave.** Los datos enviados quedan ilegibles para siempre, para la empresa y para 100x: no hay copia ni recuperación. Se crea una llave nueva, y cada equipo reenvía sus últimos 45 días con ella. Por eso el Prompt B pide guardarla en el gestor de contraseñas antes de desplegar.

## Qué hace 100x (una vez por empresa)

- Recibe del admin el **mensaje de alta** que deja listo el Prompt B: nombre de la empresa, dominios, id de organización de Claude y hashes de los individuos aceptados. Nunca recibe la llave ni correos.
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

## Dos prompts

### Prompt B · admin de la organización (despliegue por Managed settings)

Solo lo pega un Owner o Primary owner. El agente no pregunta nada. En esa computadora: genera la llave, respalda la configuración, arma el JSON de Managed settings, calcula los hashes de los individuos aceptados y deja en un archivo el mensaje de alta y el Prompt A ya relleno. Después le pide dos cosas: guardar la llave en el gestor de contraseñas y pegar el JSON en claude.ai › Organization settings › Claude Code › Managed settings. Al final verifica que la llave llegó. Los pasos completos viven en [0D_AGENTE_INSTALAR_X100_MASTERS.md](0D_AGENTE_INSTALAR_X100_MASTERS.md).

Los dos datos entre `< >` son opcionales: sin dominios usa el de su correo; sin individuos, la lista queda vacía.

```text
Instala el mod «AI Score by The 100x Co» como admin de mi organización. Sigue la sección «Prompt B» de:
https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS.md

Dominios de correo de mi empresa (opcional): <empresa.com, filial.com>
Individuos aceptados, personas fuera de esos dominios (opcional): <consultor@otro.com, otra@gmail.com>
```

Los correos de los individuos aceptados se convierten en hashes en esa misma computadora; no salen de ella.

### Prompt A · cuenta personal o equipo suelto

Lo pega cada persona que no está cubierta por el despliegue del admin (cuenta personal, otra organización, equipo sin Managed settings). El admin se lo reenvía **ya relleno con la llave**, por un canal privado, desde el archivo que dejó el Prompt B. El agente escribe la llave en `~/.claude/settings.json` (`env.X100_SCORE_KEY`), agrega el marketplace, instala el plugin y verifica con `/masters`. Sin hacer preguntas.

```text
Instala el mod «AI Score by The 100x Co». Sigue la sección «Prompt A» de:
https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS.md

Llave de empresa: <LLAVE>
```

La llave es un secreto de la empresa: quien la tiene lee los datos de todos sus equipos. Reenvíala solo por un canal privado, nunca en un canal público ni por correo abierto.

## Qué hay que saber del despliegue

- El JSON de `deploy/managed-settings.ism-mods.json` (marketplace y plugin) no lleva versión ni hash y **no cambia nunca**: apunta a la rama `release` de este repo con actualización automática. La llave va aparte, en `env.X100_SCORE_KEY`, y la arma el Prompt B.
- Requisito: la computadora tiene `git` (el marketplace se descarga por HTTPS desde GitHub; el repo es público, sin cuenta). El agente lo instala si falta. Con Managed settings, una computadora sin git no recibe el mod hasta que lo tenga.
- Si claude.ai descarta la clave `env` del Managed settings, el Prompt B lo detecta al verificar y esa computadora queda instalada por el camino del Prompt A; los demás equipos necesitan el Prompt A con la llave.
- El mod lee las llaves de `~/.claude/remote-settings.json` (lo que entrega claude.ai) y, si no están ahí, de `~/.claude/settings.json`, en `env`. Sin `X100_SCORE_KEY` el mod no envía nada; el panel local sigue funcionando y la pestaña del equipo avisa que falta la llave.
- Owners y admins ven el Spiderweb y la campana del equipo después de su primer envío, que es el que declara su rol. Ese envío llega al terminar el barrido del historial o al cerrar la sesión.

## Actualizaciones (para 100x)

1. Subir `version` en `plugins/x100-masters/.claude-plugin/plugin.json` y commitear en `main`.
2. `.\scripts\0A_PUBLICAR.ps1 -Mod x100-masters` (mueve la rama `release`).
3. Cada computadora la recibe en su siguiente sesión (hasta ~10 min después del primer mensaje) o con `/reload-plugins`.

Sin versión nueva en `plugin.json` nadie se actualiza. Managed settings y los prompts no se tocan.

## Qué protege la base

- Cifrado de extremo a extremo: la base guarda sobres cifrados con la llave de la empresa. Sin la llave no se lee nada.
- Sin correos: la base guarda el hash del correo y el dominio.
- Llave de instalación: el mod la pide en su primer registro; la base guarda solo su hash. Sin ella no hay envío ni lectura.
- Tablas cerradas, solo funciones revisadas, con límites por empresa. Una empresa nunca recibe los sobres de otra.
- El consumo de tokens del mod y el resumen y las recomendaciones van en un sobre aparte que el servidor entrega solo a quien declara rol de owner o admin.

## Límites conocidos

- Quien conoce un correo puede calcular su hash. El hash evita que alguien saque la lista de correos; no oculta si una persona concreta participa.
- El dominio y el rol (owner o admin) los declara el mod: la base no puede verificarlos contra Anthropic. Aun así, quien se registre sin la llave de empresa recibe sobres que no puede abrir.
- Quien tenga la llave de la empresa lee todo lo de esa empresa. Por eso se reparte solo por canal privado y se guarda en el gestor de contraseñas.
- 100x recibe la copia anónima descrita arriba; es la única lectura de 100x sobre los datos de una empresa. Para las personas que 100x vincula en un perfil combinado (varias cuentas de una misma persona), 100x además ve sus contadores de actividad, nunca prompts.
- Las funciones de la 0.6.x siguen vivas mientras algún equipo no haya pasado a la 0.7.0. Hasta que se borre el histórico en claro, los datos anteriores a la 0.7.0 siguen legibles en la base.
