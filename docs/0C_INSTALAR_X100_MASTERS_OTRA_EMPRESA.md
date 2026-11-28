# Instalar «Tu Claude Score» en otra empresa

English: [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md)

Un solo mod sirve a todas las empresas. La base reconoce a cada empresa por los dominios de correo (la organización de Claude queda como dato). Quien tenga correo de un dominio de la empresa entra al ranking, aunque use un plan personal fuera del Team. Cada empresa ve solo su ranking.

## Qué hace 100x (una vez por empresa)

- Recibe tres datos: nombre de la empresa, id de organización de Claude, dominios de correo.
- Da de alta la fila en `x100_masters.empresas` (un agente con el MCP de Supabase lo hace en 1 minuto):

```sql
insert into x100_masters.empresas (nombre, organizacion, dominios)
values ('<Nombre>', '<uuid de la organización>', array['<dominio1.com>', '<dominio2.com>']);
```

- Para agregar un dominio después: `update x100_masters.empresas set dominios = dominios || array['nuevo.com'] where nombre = '<Nombre>';`

## Dos formas de instalar

- **Solo en mi computadora:** cualquier persona. Une el JSON de `deploy/managed-settings.ism-mods.json` dentro de su `~/.claude/settings.json` (llaves `extraKnownMarketplaces` y `enabledPlugins`) y reinicia Claude Code.
- **En todo el equipo:** solo Owner o Primary owner de un plan Team o Enterprise. Pega el mismo JSON en claude.ai › Admin settings › Claude Code › Managed settings › Manage › Update settings, uniendo llaves si ya hay contenido. Cada persona reinicia Claude Code.
- El JSON no lleva versión ni hash y **no cambia nunca**: apunta a la rama `release` de este repo con actualización automática. Se pega una sola vez. Cada versión nueva llega sola (ver «Actualizaciones»).
- Requisito: la computadora tiene `git` (el marketplace se descarga por HTTPS desde GitHub; el repo es público, sin cuenta). El agente instalador lo instala si falta. Con Managed settings, una computadora sin git no recibe el mod hasta que lo tenga.
- En los dos casos el puntaje, los Spiderweb Charts y la radiografía funcionan desde el primer día. El ranking del equipo aparece cuando 100x da de alta la empresa.
- Owners y admins ven el Spiderweb y la campana del equipo después de su primer envío desde la 0.5.0, que es el que declara su rol. Ese envío llega al terminar el barrido del historial o al cerrar la sesión.

## Actualizaciones (para 100x)

1. Subir `version` en `plugins/x100-masters/.claude-plugin/plugin.json` y commitear en `main`.
2. `.\scripts\0A_PUBLICAR.ps1 -Mod x100-masters` (mueve la rama `release`).
3. Cada computadora la recibe en su siguiente sesión (hasta ~10 min después del primer mensaje) o con `/reload-plugins`.

Sin versión nueva en `plugin.json` nadie se actualiza. Managed settings y el prompt corto no se tocan.

## Prompt para enviar (lo pega la persona en su Claude Code)

Pégalo en Claude Code. Los dos datos entre `< >` son opcionales: si se borran, el agente aplica lo recomendado (owner → todo el equipo; si no, solo su computadora; dominio de su correo). El agente instala sin hacer preguntas y, si falta git, lo instala. Las instrucciones completas para el agente viven en [0D_AGENTE_INSTALAR_X100_MASTERS.md](0D_AGENTE_INSTALAR_X100_MASTERS.md).

```text
Instala el mod «Tu Claude Score by The 100x Co». Sigue las instrucciones de:
https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS.md

Modo (opcional): <A = solo mi computadora | B = todo mi equipo, solo owners>
Dominios de correo de mi empresa (opcional): <empresa.com, filial.com>
```

## Qué protege la base

- Sin correos: la base guarda el hash sha256 del correo, el nombre y el dominio.
- El consumo de tokens del mod solo lo reciben owners y admins (columna oculta del ranking).
- Llave por instalación: el mod la pide en su primer envío. Sin llave no hay envío ni ranking. La base guarda solo el hash de la llave.
- Tablas cerradas: solo se entra por 3 funciones revisadas (`registro`, `ingest`, `equipo`), con límites de 30 envíos por 10 min, 120 lecturas por hora y 60 registros por hora por empresa.
- Una empresa nunca ve a otra.

## Límites conocidos

- Quien conoce un correo puede calcular su hash. El hash evita que alguien saque la lista de correos; no oculta si una persona concreta participa.
- El dominio lo declara el mod: no hay forma de verificar desde la base que la persona controla ese correo. Quien conozca un dominio dado de alta puede registrar una instalación falsa y leer nombres y puntajes de esa empresa. Antes la barrera era el id de organización; ahora solo es el dominio.
- Mitigación: cada envío guarda `origen` (`team` si la organización de Claude es la de la empresa, `personal` si es otra). Owners y admins consultan quién entró con origen personal con `x100_masters_origenes(llave)`; revisar esa lista y revocar la llave de quien no corresponda. Los registros de origen personal tienen un tope propio de 20 por hora por empresa.
- Un dominio en dos empresas: gana la empresa que también coincide en organización; si ninguna coincide, no hay alta.
- El rol (owner o admin) lo declara el mod. No hay forma de verificarlo contra Anthropic desde la base.
