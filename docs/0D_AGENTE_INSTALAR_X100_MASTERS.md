# Instrucciones para el agente: instalar «Tu AI Score by The 100x Co»

English: [0D_AGENTE_INSTALAR_X100_MASTERS_EN.md](0D_AGENTE_INSTALAR_X100_MASTERS_EN.md)

Claude Code sigue estas instrucciones cuando una persona quiere instalar el mod desde el repositorio público `The-100x-Company/100x_AI_MASTERS_SCORE` (rama `release`). Hay dos entradas:

- **Con la página.** La persona contesta en `docs/site/score/index.html` y pega el prompt. Ese prompt trae «Respuestas ya dadas».
- **Sin la página.** La persona pide «instala Tu AI Score desde The-100x-Company/100x_AI_MASTERS_SCORE». Tú haces las preguntas.

La instalación es una línea. No generes llaves ni archivos. No necesita `git`. La generación manual de llave solo sirve para rotarla (sección «Rotar la llave»).

**Antes de instalar:** si `~/.claude/remote-settings.json` ya activa `x100-masters`, no instales. La persona ya tiene el mod por Managed settings.

## Protocolo de preguntas (obligatorio, antes de tocar nada)

1. **Primero lee, sin preguntar.** De `~/.claude.json` → `oauthAccount`: `organizationName`, `organizationRole` y `seatTier`; del tipo de cuenta y plan, los campos que existan (`organizationType`, `billingType`, `userRateLimitTier`) [?: los nombres exactos varían entre versiones; sin organización, la cuenta es personal]. No escribas, instales ni ejecutes nada todavía.
2. **Lee las respuestas ya dadas.** Si la persona pegó un prompt de la página, sus líneas «Respuestas ya dadas» responden las preguntas 1 a 3. **No las preguntes de nuevo.** Pregunta solo lo que falte.
3. **Pregunta una por una** con el módulo de preguntas (`AskUserQuestion`): una llamada, una pregunta. Si la superficie no lo tiene, haz la misma pregunta en texto, con las mismas opciones numeradas. Siempre la opción recomendada primero, con «(Recomendada)» en su etiqueta. Nunca pidas una llave en el chat.
4. **Después ejecuta sin más preguntas.** Los permisos que pida el propio Claude Code (ejecutar un comando, escribir un archivo) no son preguntas tuyas: la persona los aprueba.

### Pregunta 1 · ¿Para quién?

| Opción | Cuándo se ofrece | Descripción que se muestra |
|---|---|---|
| **Toda mi organización** (Recomendada) | La cuenta es Team o Enterprise y `organizationRole` es `owner`, `primary_owner` o `admin` | Crea la empresa. Cada persona entra con una línea, o nadie pega nada si el Owner usa Managed settings. |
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

- **Escribe:** instala el plugin en esta computadora.
- **Envía:** a quién llega qué, según las respuestas 1 y 2. Los prompts nunca se envían.
- **Después:** el aviso que cada persona ve una vez, y los comandos `/masters-datos` y `/masters-pausa`.

Opciones: **Instalar** (Recomendada) y **Cancelar**. Con «Cancelar», no escribas nada y termina. Solo con «Instalar» sigues.

## Reglas

- **Una llave es un secreto.** Nunca la muestres ni la pidas en el chat. Nunca la escribas en archivos, salvo lo que dice «Rotar la llave».
- Nunca muestres el correo de la persona ni envíes mensajes a su nombre.
- Fusiona siempre: no borres ajustes que ya existan. Antes de escribir un archivo de configuración, respáldalo con la fecha en el nombre.
- **No instales `git` ni ningún otro programa, ni lo ofrezcas.**

## Instalar (las dos rutas)

Requiere Claude Code 2.1.275 o posterior. Corre:

```text
claude plugin install x100-masters --marketplace https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/release/instala/marketplace.json
```

En lugar de `claude` usa el ejecutable de `CLAUDE_CODE_EXECPATH`, si existe. Después pide abrir una sesión nueva y escribir `/masters`. El aviso «1 userConfig option not yet set» se puede ignorar.

## Ruta «Toda mi organización»

1. **Crear la empresa con la respuesta de «¿Qué ve 100x?».** El Owner o Admin escribe `/masters-empresa <todo|organizacion|anonimo>` (o elige en el panel de `/masters`). Con un correo gratuito, agrega el nombre de la empresa. El mod crea la llave en su computadora y copia la línea del equipo.
2. **Guardar la llave.** Pide al Owner guardar la línea en su gestor de contraseñas. La línea lleva la llave de la empresa.
3. **Repartir.** Cada persona pega la línea. La línea se envía solo por canal privado. Queda en el historial de la conversación donde se pega: cada persona borra esa conversación después.
4. **Sin que nadie pegue nada** (opcional, Team o Enterprise). `/masters-empresa managed` copia el JSON. El Owner lo suma en Organization settings › Claude Code › Managed settings. No borra lo que ya está. Quien ya tiene el mod por esta vía no pega la línea.
5. **Visores y otra cuenta.** Con «Sí» en 2b o en 3, explica `/masters-visores` o `/masters-enlazar`.

Informe final (máximo 4 líneas): qué se instaló, la respuesta de «¿Qué ve 100x?» y lo que le queda al Owner. Sin llave.

## Ruta «Solo mi cuenta»

1. **Qué ve 100x.** Con «Todo» no hay nada que hacer. Con «Solo puntajes, anónimo», pide escribir `/masters-datos 100x anonimo` después de instalar.
2. **Línea de una empresa.** Si su admin le dio una línea de equipo o `/masters-llave …`, la pega la persona en una sesión nueva. Después borra esa conversación. No la pidas ni la escribas tú. Sin esa línea el score es solo suyo.
3. **Verificar.** `/masters` abre el panel y muestra «Mi nivel».
4. **Otra cuenta.** Con «Sí» en la pregunta 3, explica `/masters-enlazar`.

Informe final (máximo 3 líneas): qué se instaló y la decisión de «¿Qué ve 100x?». Sin llave.

## Rotar la llave (solo organizaciones con Managed settings)

> Sin verificar con una empresa real en 0.11 o posterior: el servidor debe conocer la huella de la llave nueva. Prueba con una computadora antes de repartirla.

1. Genera la llave nueva: 32 bytes aleatorios, formato `k2.<base64url>` (el siguiente id; nunca repitas uno). Mide 46 caracteres. No la imprimas.

   Windows PowerShell 5.1:

   ```powershell
   $b = New-Object byte[] 32
   $r = [System.Security.Cryptography.RandomNumberGenerator]::Create()
   $r.GetBytes($b); $r.Dispose()
   $llave = 'k2.' + [Convert]::ToBase64String($b).TrimEnd('=').Replace('+','-').Replace('/','_')
   ```

   macOS y Linux:

   ```bash
   LLAVE="k2.$(openssl rand 32 | openssl base64 -A | tr '+/' '-_' | tr -d '=')"
   ```

2. Respalda `~/.claude/settings.json` y `~/.claude/remote-settings.json`.
3. Parte del JSON que claude.ai ya entrega. Pon la llave nueva en `env.X100_SCORE_KEY` y la anterior en `env.X100_SCORE_KEY_PREV`. No borres nada más.
4. El Owner guarda la llave nueva en su gestor de contraseñas y pega el JSON en Managed settings.
5. Verifica con `/masters-llave` sin argumento: dice de dónde lee la llave y su id. La bajada a cada computadora puede tardar ([documentación](https://code.claude.com/docs/en/server-managed-settings)).

## Qué sale y qué controla la persona (dísela en una línea)

Los prompts nunca se envían. El resumen y los consejos no van al servidor. El mod lee Claude Code y Cowork en la computadora, y el chat solo con `/masters chat`. Lo que va al servidor va cifrado. 100x recibe su copia según la pregunta 2. Una vez al día la página propia se publica como artefacto privado en claude.ai (`/masters artefacto no` lo apaga). `/masters-datos` muestra el último envío; `/masters-pausa` detiene los envíos.
