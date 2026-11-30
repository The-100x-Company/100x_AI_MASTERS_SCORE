# Instrucciones para el agente: instalar «AI Score» (0.7.1)

English: [0D_AGENTE_INSTALAR_X100_MASTERS_EN.md](0D_AGENTE_INSTALAR_X100_MASTERS_EN.md)

Claude Code sigue estas instrucciones cuando una persona pega el prompt único de la guía [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md). Es **el mismo prompt para todos**: lo que cambia lo decide el agente, con preguntas, según la cuenta de quien lo pega. Hay dos tipos de instalación:

- **Organización**: lo hace el Owner de la organización de Claude. Crea la llave de la empresa y despliega plugin y llave a todos por Managed settings.
- **Individuo**: lo hace una cuenta personal, un miembro sin rol de owner o un equipo suelto. Instala solo en esa computadora y recibe la llave con la línea `/masters-llave …` que le dio su admin.

El plugin se llama `x100-masters`; el producto visible se llama «AI Score».

## Protocolo de preguntas (obligatorio, antes de tocar nada)

1. **Primero lee, sin preguntar.** De `~/.claude.json` → `oauthAccount`: `emailAddress`, `organizationName`, `organizationUuid`, `organizationRole` y `seatTier`; del tipo de cuenta y plan, los campos que existan (`organizationType`, `billingType`, `userRateLimitTier`) [?: los nombres exactos varían entre versiones; sin organización, la cuenta es personal]. No escribas, instales ni ejecutes nada todavía.
2. **Pregunta con el módulo de preguntas** (`AskUserQuestion`). Si la superficie no lo tiene, haz las mismas preguntas en texto, con las mismas opciones numeradas. Siempre la opción recomendada primero, con «(Recomendada)» en su etiqueta, según lo que leíste. Una pregunta corta por tema; nunca pidas la llave ni un correo en el chat que no sea de la lista de individuos.
3. **Después ejecuta sin más preguntas.** Los permisos que pida el propio Claude Code (ejecutar un comando, escribir un archivo) no son preguntas tuyas: la persona los aprueba.

### Pregunta 1 · Tipo de instalación

| Opción | Cuándo es la recomendada | Descripción que se muestra |
|---|---|---|
| **Organización** | La cuenta es Team o Enterprise y `organizationRole` es `owner` o `primary_owner` | Reparte el plugin y la llave a todas las personas de la empresa por Managed settings: nadie más instala nada. |
| **Individuo** | La cuenta es Pro, Max o personal, o es miembro sin rol de owner | Instala el plugin solo en esta computadora. Necesita la línea `/masters-llave …` que te dio tu admin. |
| **Ya tengo la llave de mi empresa** | La persona sabe que su empresa ya desplegó la llave (por Managed settings o con la línea) | Instala el plugin si falta y comprueba de dónde lee la llave esta computadora. |

Si elige **Organización** y `organizationRole` no es `owner` ni `primary_owner`, dilo en una línea («Managed settings solo los puede cambiar un Owner») y pregunta de nuevo con Individuo recomendada. Si elige **Individuo** o **Ya tengo la llave**, salta a «Individuo» más abajo.

### Pregunta 2 · Dominios de la empresa (solo Organización)

Selección múltiple. Primera opción: el dominio del correo de la cuenta (lo que va después de `@`), marcada como recomendada. Si hay más dominios que la persona haya mencionado, ofrécelos; el campo «Otro» permite agregar los demás, separados por comas. Una persona entra al ranking si su correo es de uno de estos dominios.

### Pregunta 3 · Individuos aceptados (solo Organización)

Son las personas **fuera** de esos dominios que sí deben entrar al ranking: cuentas personales (gmail, outlook) y consultores con correo ajeno. Selección múltiple; la primera opción es **«Ninguno por ahora»**; «Otro» recibe los correos separados por comas. Sugiérele preguntar a su equipo quiénes usan Claude con correo personal, y dile que puede agregarlos después (se regenera el mensaje de alta). Los correos se convierten en hashes en esta computadora (paso 5); nunca se envían.

Las preguntas 2 y 3 van en una sola llamada del módulo de preguntas; la 1 va antes, porque de ella depende si hay 2 y 3.

### Confirmación final

Una última pregunta con el resumen de lo que va a hacer (tipo, dominios, cantidad de individuos, archivos que va a respaldar y escribir, que la llave nueva se genera aquí y no se muestra). Opciones: «Instalar» (recomendada) y «Cambiar algo». Solo con «Instalar» sigues.

## Reglas (valen para los dos tipos)

- **Una llave es un secreto.** Nunca la muestres en el informe final ni la copies a ningún lugar distinto de los que dice el paso. La única excepción es el archivo local de Organización, que existe para eso.
- **El agente nunca pide ni escribe la llave de una empresa que ya existe.** Esa llave la pega la persona, ella misma, en el cuadro de mensaje (`/masters-llave …`). No la pidas en el chat, no la escribas en ningún archivo, no la repitas.
- Nunca muestres el correo de la persona ni envíes mensajes a su nombre.
- Fusiona siempre: no borres ninguna llave que ya exista en un JSON. Antes de escribir un archivo de configuración, respáldalo con la fecha en el nombre (`<archivo>.respaldo-AAAA-MM-DD`).
- Ventanas de PowerShell ocultas en Windows (`-WindowStyle Hidden`), salvo cuando la persona debe ver algo.
- El mod necesita `git` (descarga el marketplace por HTTPS desde GitHub; el repo es público). Corre `git --version`. Si no responde, dilo en una línea e instálalo sin pedir confirmación:
  - Windows: `winget install --id Git.Git -e --silent --accept-package-agreements --accept-source-agreements`, y abre una terminal nueva o recarga `PATH`.
  - macOS: `brew install git` si hay Homebrew; si no, `xcode-select --install` (esa ventana del sistema sí exige que la persona pulse «Instalar»).
  - Linux: `sudo apt-get install -y git`, o el gestor de paquetes de la distribución.
  - Si falla, dilo con el error exacto y sigue: el mod se activa cuando git exista.

---

## Organización

Entradas: los **dominios** y los **individuos aceptados** que salieron de las preguntas 2 y 3 (nada más; ya no vienen en el prompt). Solo se llega aquí si la confirmación fue «Instalar».

### Paso 1 · Generar la llave de empresa

32 bytes del aleatorio del sistema, formato `k1.<base64url>` (`k1` es el id de la llave). Si `~/.claude/remote-settings.json` ya trae `env.X100_SCORE_KEY` (la empresa ya tenía una), esta es una **rotación**: el id es el siguiente (`k2`, `k3`…) y la llave anterior pasa a `env.X100_SCORE_KEY_PREV` en el paso 3. Si el admin dice que repone una llave perdida, usa `k2` (o el siguiente) aunque `remote-settings.json` no traiga ninguna: nunca repitas un id ya usado. Dilo en el informe.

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

Resultado (la llave real solo aparece en el archivo del paso 5):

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

### Paso 4 · Hashes de los individuos aceptados

Cada correo se convierte en esta misma computadora: se pasa a minúsculas, se quitan los espacios, se antepone `x100-masters:` y se calcula SHA-256 en hexadecimal minúsculo. Es el mismo código de persona que usa el mod; no hay otra forma de calcularlo. Los correos no salen de esta computadora ni se guardan en ningún archivo.

Windows PowerShell 5.1:

```powershell
$sha = [System.Security.Cryptography.SHA256]::Create()
$correo = 'persona@otro.com'   # uno por vez
$bytes = [Text.Encoding]::UTF8.GetBytes('x100-masters:' + $correo.Trim().ToLower().Replace(' ',''))
($sha.ComputeHash($bytes) | ForEach-Object { $_.ToString('x2') }) -join ''
```

macOS y Linux:

```bash
correo='persona@otro.com'   # uno por vez
printf '%s' "x100-masters:$(printf '%s' "$correo" | tr '[:upper:]' '[:lower:]' | tr -d '[:space:]')" | openssl dgst -sha256 | awk '{print $NF}'
```

Si no hay individuos aceptados, salta este paso y deja la lista vacía.

### Paso 4b · Verificador de la llave (0.8)

La base solo entrega un token a quien demuestra tener la llave de la empresa. Para eso 100x guarda un **verificador**, que se
calcula en esta computadora y va en el mensaje de alta. **No es la llave** y con él no se abre nada: es
`hex(HKDF-SHA256(llave, sal vacía, info "x100-score/reg", 32 bytes))`. Si es una rotación, calcula el de la llave nueva (100x
deja los dos durante la rotación).

Windows PowerShell 5.1:

```powershell
$llave = '<LLAVE>'   # k1.…
$b64 = $llave.Substring($llave.IndexOf('.') + 1).Replace('-', '+').Replace('_', '/')
while ($b64.Length % 4) { $b64 += '=' }
$k = [Convert]::FromBase64String($b64)
$prk = (New-Object System.Security.Cryptography.HMACSHA256 (,[byte[]]::new(32))).ComputeHash($k)
$info = [byte[]]([Text.Encoding]::ASCII.GetBytes('x100-score/reg') + [byte]1)
$ver = (New-Object System.Security.Cryptography.HMACSHA256 (,$prk)).ComputeHash($info)
($ver | ForEach-Object { $_.ToString('x2') }) -join ''
```

macOS y Linux:

```bash
llave='<LLAVE>'   # k1.…
b64=$(printf '%s' "${llave#*.}" | tr '_-' '/+'); while [ $(( ${#b64} % 4 )) -ne 0 ]; do b64="$b64="; done
prk=$(printf '%s' "$b64" | openssl base64 -d -A | openssl dgst -sha256 -mac HMAC -macopt hexkey:$(printf '0%.0s' $(seq 64)) | awk '{print $NF}')
printf 'x100-score/reg\001' | openssl dgst -sha256 -mac HMAC -macopt hexkey:"$prk" | awk '{print $NF}'
```

Son 64 caracteres hexadecimales. No escribas la llave en el historial de la consola si puedes evitarlo (pégala en la variable y
borra la variable al terminar).

### Paso 5 · Dejar tres textos listos en un archivo local

Escribe `~/.claude/ai-score-alta-<AAAA-MM-DD>.txt` con estas tres secciones. Es el único archivo que contiene la llave: no está en ninguna carpeta sincronizada ni en un repo.

**Sección 1 · JSON para pegar en claude.ai.** El del paso 3, con la llave real.

**Sección 2 · Mensaje de alta para 100x.** Nunca lleva la llave ni correos; sí el verificador del paso 4b (no es la llave):

```text
Alta AI Score · Empresa: <organizationName> · Organización: <organizationUuid> ·
Dominios: <Dominios> · Individuos aceptados (hash): <hash1, hash2 | ninguno> ·
Verificador <id de la llave, k1>: <64 hex del paso 4b>
```

**Sección 3 · La línea para el equipo**, para quien no recibió la llave por Managed settings (cuenta personal, otro equipo, ranking que dice que falta la llave). Una sola línea, con la llave real:

```text
/masters-llave <LLAVE>
```

con esta frase debajo: «Pégala tal cual en el cuadro de mensaje de Claude Code, solo si el ranking de AI Score dice que falta la llave; lo demás es automático». No envíes ninguno de los tres textos: la persona decide a quién y por qué canal. La línea es el secreto de la empresa: solo por canal privado.

### Paso 6 · Pedirle al admin tres cosas

1. Guardar la llave en su gestor de contraseñas **ahora**, antes de pegar el JSON. Si se pierde, los datos ya enviados quedan ilegibles para siempre (ver «Recuperar la llave» en 0C).
2. Pegar el JSON de la sección 1 en claude.ai › Organization settings › Claude Code › Managed settings › Manage › Update settings, y guardar. Hazlo tú en el navegador si tienes uno conectado; si no, entrégale el JSON listo para pegar.
3. Enviar el mensaje de alta (sección 2) a 100x y guardar la línea (sección 3) para quien la necesite. Después, borrar el archivo del paso 5.

### Paso 7 · Verificar

claude.ai conserva y reparte el `env` de Managed settings (plan Team), pero **la bajada a cada equipo puede tardar**: Claude Code la consulta al arrancar y cada hora (https://code.claude.com/docs/en/server-managed-settings). Ejemplo verificado: en un equipo que solo usa el app de escritorio no bajó tras dos reinicios (unos 15 min); bajó al abrir una sesión de terminal `claude` con `/login` de la cuenta de la organización, sin diálogo de aprobación. En el app de escritorio no se ha visto bajar sola [?]. Por eso:

- Pídele reiniciar Claude Code y lee `~/.claude/remote-settings.json`. Si trae `env.X100_SCORE_KEY` (solo comprueba que existe y mide 46 caracteres; no la muestres): listo en esta computadora.
- Si no la trae, **no es un fallo**: dilo así: «puede tardar; si el ranking dice que falta la llave, pega la línea». Para esta computadora, la persona puede abrir una sesión de terminal `claude` con la cuenta de la organización, o pegar ella misma la línea de la sección 3. No escribas la llave en `settings.json` ni en ningún otro archivo.
- `/masters-llave` sin argumento dice de dónde lee la llave esa computadora (Managed settings, este equipo, `settings.json` o ninguna).

### Informe final de Organización (máximo 6 líneas)

Dominios, individuos aceptados (cantidad), si es llave nueva o rotación y su id, respaldos hechos, si `remote-settings.json` trajo la llave o falta que baje, git (ya estaba, instalado o falló), y lo que le queda al admin: guardar la llave, pegar el JSON, enviar el mensaje de alta a 100x y repartir la línea. Sin la llave.

---

## Individuo

Se llega aquí con «Individuo» o «Ya tengo la llave de mi empresa», tras la confirmación. **No hay llave que escribir: la pega la persona.**

1. **Git.** Ver «Reglas».
2. **Marketplace y plugin con el CLI del app.** Corre:

   ```text
   claude plugin marketplace add The-100x-Company/100x_AI_MASTERS_SCORE#release
   claude plugin install x100-masters@ism-mods
   ```

   Si el comando `claude` no existe o falla, fusiona en `~/.claude/settings.json` (con respaldo) las llaves `extraKnownMarketplaces` y `enabledPlugins` del archivo https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/deploy/managed-settings.ism-mods.json (sin `env`) y dilo.
3. **Recargar.** Corre `/reload-plugins` si puedes; si no, pídele reiniciar Claude Code.
4. **La llave, la pone la persona.** Dile, en pocas líneas: «Pega ahora en el cuadro de mensaje la línea `/masters-llave …` que te dio tu admin. Hazlo en una sesión nueva y escribe `/clear` después: lo que escribes en una sesión puede quedar en su historial». **No la pidas en el chat, no la escribas tú, no la guardes en archivos.** Si la persona eligió «Ya tengo la llave de mi empresa» y cree que ya está desplegada, pídele escribir `/masters-llave` sin nada más: responde de dónde lee la llave esta computadora; si dice «Sin llave», debe pegar la línea.
5. **Verificar.** Pídele escribir `/masters`: debe abrir el panel de AI Score y mostrar «Mi nivel». Tras pegar la línea, `/masters-llave` responde «Llave k1 guardada para <empresa>»; con «Esta cuenta no pertenece a una empresa registrada» debe avisarle a su admin. Sin la llave el panel funciona pero no envía nada; el panel del equipo lo dice. Una computadora con cuentas de dos empresas guarda una llave por organización: cada cuenta usa la de su empresa.

### Informe final de Individuo (máximo 4 líneas)

Si el CLI instaló el plugin o se usó el respaldo por settings, git, archivo cambiado y su respaldo (si lo hubo), y que falta que pegue la línea `/masters-llave …` (o que ya está). Sin la llave.

---

## Privacidad (dísela a la persona en una línea)

El mod nunca envía prompts. Todo lo que envía sale cifrado con la llave de la empresa: ni la base ni 100x pueden leer nombres, puntajes ni textos. Aparte, 100x recibe una copia anónima (organización, seudónimo, puntaje, categorías, niveles por métrica, nivel real, ADN y nivel de expertise por área de negocio); sin nombre, correo, resumen, recomendaciones ni consumo.

## Desde 0.9.0: la llave ya no es obligatoria para usar AI Score

- **Individuo sin empresa o sin llave:** instala el plugin y listo. No le pidas ninguna llave ni le pegues `/masters-llave`. Dile que su score es solo suyo, que 100x recibe la copia anónima y que, si su empresa usa ranking, puede pegar después la línea `/masters-llave …` de su admin.
- **Organización:** el flujo no cambia (generas la llave, armas el JSON y el mensaje de alta). Además, si el admin pega `/masters-llave <llave>` en su cuenta y su dominio aún no está dado de alta, el propio mod pide el alta a 100x (queda por confirmar hasta que 100x la apruebe). Dile que mientras tanto todos usan el score personal.
