# Instrucciones para el agente: instalar «AI Score» (0.7.0)

English: [0D_AGENTE_INSTALAR_X100_MASTERS_EN.md](0D_AGENTE_INSTALAR_X100_MASTERS_EN.md)

Claude Code sigue estas instrucciones cuando una persona pega uno de los dos prompts cortos de la guía [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md). Hay dos caminos:

- **Prompt B**: lo pega el admin de la organización de Claude. Crea la llave de la empresa y despliega por Managed settings.
- **Prompt A**: lo pega una cuenta personal o un equipo suelto que recibió la llave. Instala solo en esa computadora.

El plugin se llama `x100-masters`; el producto visible se llama «AI Score».

## Reglas (valen para A y B)

- **Cero preguntas.** No muestres menús ni pidas decisiones. Ejecuta los pasos en orden. Al final, informa en pocas líneas qué hiciste.
- **Una llave es un secreto.** Nunca la muestres en el informe final ni la copies a ningún lugar distinto de los que dice el paso. La única excepción es el archivo local de B, que existe para eso.
- Nunca muestres el correo de la persona ni envíes mensajes a su nombre.
- Fusiona siempre: no borres ninguna llave que ya exista en un JSON. Antes de escribir un archivo de configuración, respáldalo con la fecha en el nombre (`<archivo>.respaldo-AAAA-MM-DD`).
- Los permisos que pida el propio Claude Code (ejecutar un comando, escribir un archivo) no son decisiones tuyas: si aparecen, la persona los aprueba.
- El mod necesita `git` (descarga el marketplace por HTTPS desde GitHub; el repo es público). Corre `git --version`. Si no responde, dilo en una línea e instálalo sin pedir confirmación:
  - Windows: `winget install --id Git.Git -e --silent --accept-package-agreements --accept-source-agreements`, y abre una terminal nueva o recarga `PATH`.
  - macOS: `brew install git` si hay Homebrew; si no, `xcode-select --install` (esa ventana del sistema sí exige que la persona pulse «Instalar»).
  - Linux: `sudo apt-get install -y git`, o el gestor de paquetes de la distribución.
  - Si falla, dilo con el error exacto y sigue: el mod se activa cuando git exista.

---

## Prompt B · admin de la organización

Entrada opcional en el prompt: **Individuos aceptados** (correos de personas fuera del dominio de la empresa que deben entrar al ranking). Si no hay, la lista queda vacía. **Dominios** también es opcional: si falta, usa el dominio del correo de la cuenta (`oauthAccount.emailAddress` de `~/.claude.json`, lo que va después de `@`).

Si `organizationRole` de `~/.claude.json` no es `owner` ni `primary_owner`, no hagas nada de lo que sigue: dile a la persona que B es solo para admins y que le pida a su admin el Prompt A con la llave.

### Paso 1 · Generar la llave de empresa

32 bytes del aleatorio del sistema, formato `k1.<base64url>` (`k1` es el id de la llave; una rotación usa `k2`).

Windows PowerShell 5.1:

```powershell
$b = New-Object byte[] 32
$r = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$r.GetBytes($b); $r.Dispose()
$llave = 'k1.' + [Convert]::ToBase64String($b).TrimEnd('=').Replace('+','-').Replace('/','_')
```

macOS y Linux:

```bash
LLAVE="k1.$(openssl rand 32 | openssl base64 -A | tr '+/' '-_' | tr -d '=')"
```

Guárdala en una variable de la sesión del comando. No la imprimas en pantalla ni en tu respuesta. Debe medir 46 caracteres (`k1.` más 43).

### Paso 2 · Respaldar

Copia con fecha en el nombre, en la misma carpeta, de:

- `~/.claude/settings.json`;
- `~/.claude/remote-settings.json` (lo que claude.ai entrega hoy como Managed settings);
- el managed settings local si existe: Windows `C:\Program Files\ClaudeCode\managed-settings.json`; macOS `/Library/Application Support/ClaudeCode/managed-settings.json`; Linux `/etc/claude-code/managed-settings.json`.

### Paso 3 · Armar el JSON de Managed settings

Parte del contenido que claude.ai ya entrega (`~/.claude/remote-settings.json`) y fusiona estas tres cosas sin borrar nada:

1. `extraKnownMarketplaces["ism-mods"]` = fuente `github`, repo `The-100x-Company/ISM_APP_CLAUDEMODS`, `ref` `release`, `autoUpdate: true`. Descarga https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/deploy/managed-settings.ism-mods.json y toma esas dos llaves de ahí; ese archivo no lleva versión y no cambia nunca.
2. `enabledPlugins["x100-masters@ism-mods"]` = `true`.
3. `env.X100_SCORE_KEY` = la llave del paso 1. Si ya existe `env`, conserva sus otras variables.

Resultado (la llave real solo aparece en el archivo del paso 5):

```json
{
  "extraKnownMarketplaces": {
    "ism-mods": {
      "source": { "source": "github", "repo": "The-100x-Company/ISM_APP_CLAUDEMODS", "ref": "release" },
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

### Paso 5 · Dejar dos textos listos en un archivo local

Escribe `~/.claude/ai-score-alta-<AAAA-MM-DD>.txt` con estas dos secciones. Es el único archivo que contiene la llave: no está en ninguna carpeta sincronizada ni en un repo.

**Sección 1 · Mensaje de alta para 100x.** Nunca lleva la llave ni correos:

```text
Alta AI Score · Empresa: <organizationName> · Organización: <organizationUuid> ·
Dominios: <Dominios> · Individuos aceptados (hash): <hash1, hash2 | ninguno>
```

**Sección 2 · Prompt A ya relleno**, para reenviar por un canal privado a cuentas personales o a equipos sueltos:

```text
Instala el mod «AI Score by The 100x Co». Sigue la sección «Prompt A» de:
https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS.md

Llave de empresa: <LLAVE>
```

(con la llave real del paso 1 en lugar de `<LLAVE>`). No envíes ninguno de los dos textos: la persona decide a quién y por qué canal.

### Paso 6 · Pedirle al admin dos cosas

1. Guardar la llave en su gestor de contraseñas **ahora**, antes de pegar el JSON. Si se pierde, los datos ya enviados quedan ilegibles para siempre (ver 0C).
2. Pegar el JSON del paso 3 en claude.ai › Organization settings › Claude Code › Managed settings › Manage › Update settings, y guardar. Hazlo tú en el navegador si tienes uno conectado; si no, entrégale el JSON listo para pegar.

Después, dile que borre el archivo del paso 5 cuando haya enviado el mensaje de alta y el Prompt A.

### Paso 7 · Verificar

Pídele reiniciar Claude Code. Tras el reinicio, lee `~/.claude/remote-settings.json`:

- Si trae `env.X100_SCORE_KEY` (solo comprueba que existe y mide 46 caracteres; no la muestres): listo, el mod envía cifrado.
- Si no la trae, claude.ai descartó la clave `env`. En esta computadora cae al modo A: escribe la llave en `~/.claude/settings.json` → `env.X100_SCORE_KEY` como en el Prompt A (pasos 2 y 3), con respaldo. Dilo en el informe: **el despliegue de equipo no entregó la llave y cada computadora necesita el Prompt A** (el archivo del paso 5 ya lo trae).

### Informe final de B (máximo 6 líneas)

Dominios, individuos aceptados (cantidad), respaldos hechos, si `remote-settings.json` trajo la llave o hubo que caer a modo A, git (ya estaba, instalado o falló), y lo que le queda al admin: guardar la llave, pegar el JSON, enviar el mensaje de alta a 100x y reenviar el Prompt A. Sin la llave.

---

## Prompt A · cuenta personal o equipo suelto

Entrada obligatoria en el prompt: **Llave de empresa** (formato `k<n>.<43 caracteres>`). Si falta o no cumple el formato, dilo en una línea y no hagas nada más.

1. **Git.** Ver «Reglas».
2. **Llave.** Respalda `~/.claude/settings.json` con la fecha en el nombre (si no existe, créalo con `{}`). Fusiona `env.X100_SCORE_KEY` con la llave recibida, sin tocar el resto de `env` ni de las demás llaves. Si ya había una llave distinta, muévela a `env.X100_SCORE_KEY_PREV` y dilo.
3. **Marketplace y plugin con el CLI del app.** Corre:

   ```text
   claude plugin marketplace add The-100x-Company/ISM_APP_CLAUDEMODS#release
   claude plugin install x100-masters@ism-mods
   ```

   Si el comando `claude` no existe o falla, fusiona en `~/.claude/settings.json` las llaves `extraKnownMarketplaces` y `enabledPlugins` del archivo https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/deploy/managed-settings.ism-mods.json (sin `env`; esa ya la escribiste) y dilo.
4. **Verificar.** Corre `/reload-plugins` si puedes; si no, pídele reiniciar Claude Code. Después, pide que escriba `/masters`: debe abrir el panel de AI Score y mostrar «Mi nivel». Sin la llave el panel funciona pero no envía nada; el pane del equipo lo dice.

### Informe final de A (máximo 4 líneas)

Archivo cambiado y su respaldo, si el CLI instaló el plugin o se usó el respaldo por settings, git, y que debe reiniciar. Sin la llave.

---

## Privacidad (dísela a la persona en una línea)

El mod nunca envía prompts. Todo lo que envía sale cifrado con la llave de la empresa: ni la base ni 100x pueden leer nombres, puntajes ni textos. Aparte, 100x recibe una copia anónima (organización, seudónimo, puntaje, categorías y niveles por métrica); sin nombre, resumen, recomendaciones ni consumo.
