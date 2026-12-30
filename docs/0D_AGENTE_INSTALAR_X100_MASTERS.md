# Instrucciones para el agente: instalar «Tu Claude Score» (0.10)

> **Desde 0.11, haz solo esto:** ejecuta `claude plugin install x100-masters --marketplace https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/release/instala/marketplace.json`. En lugar de `claude` usa el ejecutable de `CLAUDE_CODE_EXECPATH`, si existe. Luego pide abrir una sesión nueva y escribir `/masters`: ahí un Owner crea su empresa y copia la línea de su equipo. No generes llaves ni archivos. Lo de abajo queda para rotar una llave.

English: [0D_AGENTE_INSTALAR_X100_MASTERS_EN.md](0D_AGENTE_INSTALAR_X100_MASTERS_EN.md)

Claude Code sigue estas instrucciones cuando una persona quiere instalar el mod desde el repositorio público `The-100x-Company/100x_AI_MASTERS_SCORE` (rama `release`). Hay dos entradas, y las dos terminan aquí:

- **Con la página.** La persona contesta las preguntas en `docs/site/score/index.html`, copia el prompt que arma la página y lo pega. Ese prompt trae una sección «Respuestas ya dadas».
- **Sin la página.** La persona pide «instala Tu Claude Score desde The-100x-Company/100x_AI_MASTERS_SCORE». No trae respuestas: tú haces las mismas preguntas, una por una.

El plugin se llama `x100-masters`; el producto visible se llama «Tu Claude Score» (antes «AI Score»; el panel puede seguir diciendo «AI Score»).

## Protocolo de preguntas (obligatorio, antes de tocar nada)

1. **Primero lee, sin preguntar.** De `~/.claude.json` → `oauthAccount`: `organizationName`, `organizationRole` y `seatTier`; del tipo de cuenta y plan, los campos que existan (`organizationType`, `billingType`, `userRateLimitTier`) [?: los nombres exactos varían entre versiones; sin organización, la cuenta es personal]. No escribas, instales ni ejecutes nada todavía.
2. **Lee las respuestas ya dadas.** Si la persona pegó un prompt de la página, sus líneas «Respuestas ya dadas» responden las preguntas 1 a 3. **No las preguntes de nuevo.** Pregunta solo lo que falte.
3. **Pregunta una por una** con el módulo de preguntas (`AskUserQuestion`): una llamada, una pregunta. Si la superficie no lo tiene, haz la misma pregunta en texto, con las mismas opciones numeradas. Siempre la opción recomendada primero, con «(Recomendada)» en su etiqueta. Nunca pidas una llave en el chat.
4. **Después ejecuta sin más preguntas.** Los permisos que pida el propio Claude Code (ejecutar un comando, escribir un archivo) no son preguntas tuyas: la persona los aprueba.

### Pregunta 1 · ¿Para quién?

| Opción | Cuándo se ofrece | Descripción que se muestra |
|---|---|---|
| **Toda mi organización** (Recomendada) | La cuenta es Team o Enterprise y `organizationRole` es `owner`, `primary_owner` o `admin` | Crea la llave de la organización y reparte plugin y llave a todas las personas por Managed settings. Nadie más instala nada. |
| **Solo mi cuenta** | Siempre | Instala el plugin solo en esta computadora. No necesita llave. |

- **Cuenta de miembro** (sin rol de owner, primary_owner ni admin) o **cuenta personal** (Pro, Max, sin organización): **no hagas la pregunta 1.** Ve directo a «Solo mi cuenta» y dilo en una línea.
- Si la respuesta ya dada es «Toda mi organización» y la cuenta no tiene ese rol: dilo en una línea («Managed settings solo los puede cambiar un Owner») y sigue con «Solo mi cuenta».
- Si el rol es `admin` y no `owner`: avisa que pegar el JSON en claude.ai puede requerir a un Owner [?: no verificado].

### Pregunta 2 · ¿Qué ve 100x?

| Opción | Qué sale hacia 100x |
|---|---|
| **Todo (organización, nombres y puntajes)** (Recomendada) | La organización, el nombre y los puntajes, sin resumen ni recomendaciones. |
| **Organización y puntajes** | La organización y los puntajes con un seudónimo (Usuario NN), sin nombre. |
| **Solo puntajes, anónimo** | Solo puntajes: ni la organización ni las personas. |

- **Toda mi organización:** el owner decide por todas las personas. El servidor guarda la decisión con la organización. Dilo en la descripción.
- **Solo mi cuenta:** la persona decide por sí misma y puede cambiarla cuando quiera con `/masters-datos 100x <todo|anonimo>`. «Organización y puntajes» no aplica a una persona sola (equivale a «Solo puntajes, anónimo»): ofrece solo las otras dos opciones.
- **Miembro cuya organización ya tiene llave** (`~/.claude/remote-settings.json` trae `env.X100_SCORE_KEY`): su owner ya decidió. No hagas la pregunta 2 [?: confirmar con 0.10 que el servidor aplica la decisión de la organización a los miembros].

### Pregunta 2b · ¿Alguien más ve toda la organización sin ser owner? (opcional, solo «Toda mi organización»)

Opciones: **No** (Recomendada) y **Sí: escribe los correos**.

Con «Sí», dile al owner que ejecute él mismo `/masters-visores correo1 correo2 …` cuando termine la instalación (máximo 200; una lista vacía borra los visores). El mod convierte cada correo en un identificador ligado a la llave de la organización en esa computadora, y los correos no salen. **No pidas los correos en el chat, no los guardes en ningún archivo y no ejecutes el comando tú.**

### Pregunta 3 · ¿Tienes otra cuenta de Claude?

Opciones: **No** (Recomendada) y **Sí, quiero sumarla**.

Con «Sí», explica en pocas líneas, sin ejecutar nada: en una cuenta se escribe `/masters-enlazar` y muestra un código; en la otra cuenta se pega `/masters-enlazar <código>`. Máximo 2 cuentas. El score combinado se ve por defecto; `/masters-enlazar oculto` lo esconde en esa organización y `/masters-enlazar salir` desenlaza. Esto lo hace la persona cuando termine la instalación. **El código nunca va al chat ni a ningún archivo.**

### Pregunta 4 · Confirmar

Una última pregunta con un resumen de 3 líneas:

- **Escribe:** qué archivos respalda y escribe (según la ruta) y que la llave nueva se genera aquí y no se muestra.
- **Envía:** a quién llega qué, según las respuestas 1 y 2 (todo, organización y puntajes, o solo puntajes; los prompts nunca salen).
- **Después:** el aviso que cada persona ve una vez, y los comandos `/masters-datos` y `/masters-pausa`.

Opciones: **Instalar** (Recomendada) y **Cancelar**. Con «Cancelar», no escribas nada y termina. Solo con «Instalar» sigues.

## Reglas (valen para las dos rutas)

- **Una llave es un secreto.** Nunca la muestres en el informe final ni la copies a ningún lugar distinto de los que dice el paso. La única excepción es el archivo local de la ruta Organización, que existe para eso.
- **El agente nunca pide ni escribe la llave de una organización que ya existe.** Esa llave la pega la persona, ella misma, en el cuadro de mensaje (`/masters-llave …`). No la pidas en el chat, no la escribas en ningún archivo, no la repitas.
- Nunca muestres el correo de la persona ni envíes mensajes a su nombre.
- Fusiona siempre: no borres ninguna llave que ya exista en un JSON. Antes de escribir un archivo de configuración, respáldalo con la fecha en el nombre (`<archivo>.respaldo-AAAA-MM-DD`).
- Ventanas de PowerShell ocultas en Windows (`-WindowStyle Hidden`), salvo cuando la persona debe ver algo.
- **No instales `git` ni ningún otro programa, ni lo ofrezcas.** Claude Code ya lo necesita para funcionar, así que existe. Esta instalación solo escribe la configuración que dicen los pasos.

---

## Ruta «Toda mi organización»

Entradas: la respuesta a la pregunta 2 (`<modo>` = `todo`, `organizacion` o `anonimo`). No hay dominios ni lista de personas: **la organización es su llave**. No hay aprobación de 100x: la organización se crea al instante.

### Paso 1 · Generar la llave de la organización

32 bytes del aleatorio del sistema, formato `k1.<base64url>` (`k1` es el id de la llave). Si `~/.claude/remote-settings.json` ya trae `env.X100_SCORE_KEY` (la organización ya tenía una), esta es una **rotación**: el id es el siguiente (`k2`, `k3`…) y la llave anterior pasa a `env.X100_SCORE_KEY_PREV` en el paso 3. Si el admin dice que repone una llave perdida, usa `k2` (o el siguiente) aunque `remote-settings.json` no traiga ninguna: nunca repitas un id ya usado. Dilo en el informe.

Windows PowerShell 5.1 (ventana oculta):

```powershell
$b = New-Object byte[] 32
$r = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$r.GetBytes($b); $r.Dispose()
$id = 'k1'   # k2, k3… en una rotación
$llave = "$id." + [Convert]::ToBase64String($b).TrimEnd('=').Replace('+','-').Replace('/','_')
```

macOS y Linux:

```bash
ID=k1   # k2, k3… en una rotación
LLAVE="$ID.$(openssl rand 32 | openssl base64 -A | tr '+/' '-_' | tr -d '=')"
```

Guárdala en una variable de la sesión del comando. No la imprimas en pantalla ni en tu respuesta. Debe medir 46 caracteres (el id `k1.` más 43).

### Paso 2 · Respaldar

Copia con fecha en el nombre, en la misma carpeta, de:

- `~/.claude/settings.json`;
- `~/.claude/remote-settings.json` (lo que claude.ai entrega hoy como Managed settings);
- el managed settings local si existe: Windows `C:\Program Files\ClaudeCode\managed-settings.json`; macOS `/Library/Application Support/ClaudeCode/managed-settings.json`; Linux `/etc/claude-code/managed-settings.json`.

### Paso 3 · Armar el JSON de Managed settings

Parte del contenido que claude.ai ya entrega (`~/.claude/remote-settings.json`) y fusiona estas tres cosas sin borrar nada:

1. `extraKnownMarketplaces["ism-mods"]` = fuente `github`, repo `The-100x-Company/100x_AI_MASTERS_SCORE`, `ref` `release`, `autoUpdate: true`. Descarga https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/deploy/managed-settings.ism-mods.json y toma esas dos llaves de ahí; ese archivo no lleva versión y no cambia nunca.
2. `enabledPlugins["x100-masters@ism-mods"]` = `true`.
3. `env.X100_SCORE_KEY` = la llave del paso 1. En una rotación, `env.X100_SCORE_KEY_PREV` = la que estaba. Si ya existe `env`, conserva sus otras variables.

Resultado (la llave real solo aparece en el archivo del paso 4):

```json
{
  "extraKnownMarketplaces": {
    "ism-mods": {
      "source": { "source": "github", "repo": "The-100x-Company/100x_AI_MASTERS_SCORE", "ref": "release" },
      "autoUpdate": true
    }
  },
  "enabledPlugins": { "x100-masters@ism-mods": true },
  "env": { "X100_SCORE_KEY": "<LLAVE>" }
}
```

Valida que sea JSON válido antes de seguir.

### Paso 4 · Dejar dos textos listos en un archivo local

Escribe `~/.claude/ai-score-alta-<AAAA-MM-DD>.txt` con estas dos secciones. Es el único archivo que contiene la llave: no está en ninguna carpeta sincronizada ni en un repo.

**Sección 1 · JSON para pegar en claude.ai.** El del paso 3, con la llave real.

**Sección 2 · Las líneas de `/masters-llave`**, con la llave real:

```text
/masters-llave <LLAVE> <modo>     (para el admin: crea la organización)
/masters-llave <LLAVE>            (para quien no recibió la llave por Managed settings)
```

Con esta frase debajo: «Pega la segunda línea tal cual en el cuadro de mensaje de Claude Code, solo si el ranking dice que falta la llave; lo demás es automático». La persona decide a quién y por qué canal la envía. La línea es el secreto de la organización: solo por canal privado.

### Paso 5 · Crear la organización

Ejecuta `/masters-llave <LLAVE> <modo>` en esta cuenta. El mod llama a `x100_masters_alta_org` (solo con rol owner, primary_owner o admin): crea la organización **activa** con el nombre `organizationName` de `~/.claude.json` y la decisión `<modo>` de la pregunta 2. Si el entorno no te deja ejecutar el comando, deja la línea en el archivo del paso 4 y pide al admin pegarla él mismo. Responde «Llave k1 guardada para <organización>»; con «Llave no válida» avisa y no sigas. Nadie de 100x aprueba nada.

### Paso 6 · Pedirle al admin dos cosas

1. Guardar la llave en su gestor de contraseñas **ahora**, antes de pegar el JSON. Si se pierde, los datos ya enviados quedan ilegibles para siempre (ver «Recuperar la llave» en 0C).
2. Pegar el JSON de la sección 1 en claude.ai › Organization settings › Claude Code › Managed settings › Manage › Update settings, y guardar. Hazlo tú en el navegador si tienes uno conectado; si no, entrégale el JSON listo para pegar. Después, borrar el archivo del paso 4.

### Paso 7 · Verificar

claude.ai conserva y reparte el `env` de Managed settings (plan Team), pero **la bajada a cada equipo puede tardar**: Claude Code la consulta al arrancar y cada hora (https://code.claude.com/docs/en/server-managed-settings). Ejemplo verificado: en un equipo que solo usa el app de escritorio no bajó tras dos reinicios (unos 15 min); bajó al abrir una sesión de terminal `claude` con `/login` de la cuenta de la organización, sin diálogo de aprobación. En el app de escritorio no se ha visto bajar sola [?]. Por eso:

- Pídele reiniciar Claude Code y lee `~/.claude/remote-settings.json`. Si trae `env.X100_SCORE_KEY` (solo comprueba que existe y mide 46 caracteres; no la muestres): listo en esta computadora.
- Si no la trae, **no es un fallo**: dilo así: «puede tardar; si el ranking dice que falta la llave, pega la línea». No escribas la llave en `settings.json` ni en ningún otro archivo.
- `/masters-llave` sin argumento dice de dónde lee la llave esa computadora (Managed settings, este equipo, `settings.json` o ninguna).

Cierra con la pregunta 3 si la respuesta fue «Sí» (explicación de `/masters-enlazar`).

### Informe final de «Toda mi organización» (máximo 5 líneas)

Respuesta de «¿Qué ve 100x?», llave nueva o rotación y su id, respaldos hechos, si `remote-settings.json` trajo la llave o falta que baje, y lo que le queda al admin: guardar la llave, pegar el JSON y repartir la línea. Sin la llave.

---

## Ruta «Solo mi cuenta»

Se llega aquí por la pregunta 1, o directo si la cuenta es de miembro o personal. **No hay llave que escribir.**

1. **Marketplace y plugin con el CLI del app.** Corre:

   ```text
   claude plugin marketplace add The-100x-Company/100x_AI_MASTERS_SCORE#release
   claude plugin install x100-masters@ism-mods
   ```

   Si el comando `claude` no existe o falla, fusiona en `~/.claude/settings.json` (con respaldo) las llaves `extraKnownMarketplaces` y `enabledPlugins` del archivo https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/deploy/managed-settings.ism-mods.json (sin `env`) y dilo.
2. **Recargar.** Corre `/reload-plugins` si puedes; si no, pídele reiniciar Claude Code.
3. **Lo que ve 100x.** Con «Todo (organización, nombres y puntajes)» no hay nada que hacer (es lo normal). Con «Solo puntajes, anónimo», pídele escribir `/masters-datos 100x anonimo` (valores del diseño §11), o ejecútalo tú si el entorno lo permite.
4. **Llave de una organización.** Si su admin le dio una línea `/masters-llave …`, la pega la persona, ella misma, en una sesión nueva, y escribe `/clear` después. **No la pidas en el chat, no la escribas tú, no la guardes en archivos.** Sin esa línea el score es solo suyo.
5. **Verificar.** Pídele escribir `/masters`: debe abrir el panel y mostrar «Mi nivel».
6. **Otra cuenta.** Con «Sí» en la pregunta 3, explícale `/masters-enlazar` (pregunta 3).

### Informe final de «Solo mi cuenta» (máximo 4 líneas)

Si el CLI instaló el plugin o se usó el respaldo por settings, archivo cambiado y su respaldo (si lo hubo), y la decisión de «¿Qué ve 100x?». Sin llave.

---

## Qué sale y qué controla la persona (dísela en una línea)

Los prompts nunca salen. El resumen y las recomendaciones tampoco. El mod lee hasta 60 días de conversaciones locales de Claude Code y Cowork con la propia cuenta de Claude, y el chat solo si la persona usa `/masters chat`. Lo que sale va sellado con la llave de la organización; 100x ve todo (organización, nombres y puntajes), la organización y los puntajes, o solo puntajes, según la pregunta 2. Cada persona ve un aviso una vez. `/masters-datos` muestra el último envío tal como salió; `/masters-pausa` detiene los envíos.
