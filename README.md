# ISM_APP_CLAUDEMODS

Mods de Claude Code para ISMO Motors. Los mantiene The 100x Company.

Un mod es un plugin con un modulo de hooks (`hooks/hooks.json` → `modules`) que corre dentro de
Claude Code: terminal y pestaña **Code** del app de escritorio. **No toca la pestaña Chat, Cowork
ni claude.ai.**

| Mod | Que hace |
|---|---|
| `x100-org-badge` | Muestra `ISMO` en la banda sobre el prompt (`AbovePrompt`) y entre las etiquetas de modo (`SessionMode`) |
| `x100-masters` | Tu AI Score by The 100x Co: 40 métricas en 4 categorías, Spiderweb Charts, nivel real por máximo recurrente, radiografía de talento local y empujones diarios; envía todo cifrado en la computadora (llave de la empresa en `env.X100_SCORE_KEY`) a Supabase (`x100_masters`), nunca prompts ni correos, y deja a 100x una copia anónima declarada en el INFO de instalación. Diseño: `docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md`. Multiempresa: ver `docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md`. `/masters` abre el panel |
| `x100-solo-resultado` | Respuestas en cuatro partes (PASOS EJECUTADOS, RESULTADOS, ALERTAS, TUS PRÓXIMAS ACCIONES) y el hilo sin pasos. No toca `claude -p` ni el SDK. `/solo-resultado` lo apaga por sesión |

## Limite conocido

La barra superior del app (toggle Chat/Code, menu, ventana) es del app de escritorio, no de Claude
Code. Ningun mod puede dibujar ahi: los sitios de render son `AbovePrompt`, `SessionMode`,
`PromptHint`, `Pane` y las filas del transcript.

## Desarrollo

Usar el CLI que trae el app (el `claude` de terminal debe ser 2.1.286 o mas):

```powershell
& "$env:APPDATA\Claude\claude-code\<version>\<hash>\claude.exe" plugin validate .
& "$env:APPDATA\Claude\claude-code\<version>\<hash>\claude.exe" plugin test plugins/x100-org-badge
```

## Instalacion para una persona (sus equipos)

```powershell
$cli = Get-ChildItem "$env:APPDATA\Claude\claude-code" -Recurse -Filter claude.exe | Sort-Object LastWriteTime | Select-Object -Last 1
& $cli.FullName plugin marketplace add C:\100x\01_APPS\ISM_APP_CLAUDEMODS
& $cli.FullName plugin install x100-solo-resultado@ism-mods
```

Carga en las sesiones nuevas, o con `/reload-plugins` en una abierta.

## Despliegue a toda la organizacion (JSON que se pega una sola vez)

`deploy/managed-settings.ism-mods.json` declara este repo como marketplace (`github`, rama `release`,
`autoUpdate: true`) y activa `x100-masters@ism-mods`. **No lleva version ni hash y no cambia nunca.**

`x100-masters` (AI Score) se instala con un solo prompt que el agente resuelve preguntando si es instalacion de **Organizacion** o de **Individuo**
(`docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md`); el JSON de abajo es lo que el agente arma para la organizacion, con la llave de la empresa.

Una sola vez: un Owner de la organizacion de claude.ai pega el JSON en
**Organization settings > Claude Code > Managed settings**, **fusionado** con lo que ya haya ahi.
Por defecto gana una sola fuente administrada: una clave servida desde claude.ai anula las del
archivo o MDM del equipo. `enabledPlugins: true` administrado no se puede desactivar desde el equipo.

Publicar una version (3 pasos):

1. Subir `version` en `plugins/<mod>/.claude-plugin/plugin.json` y commitear en `main`.
2. `.\scripts\0A_PUBLICAR.ps1 -Mod <mod>`: revisa (`scripts/build.py --check`), empuja `main`, mueve `release` (sin `--force`) y etiqueta `<mod>-v<version>`.
3. Cada computadora la recibe en su siguiente sesion (hasta ~10 min despues del primer mensaje) o con `/reload-plugins`.

Sin version nueva en `plugin.json` nadie se actualiza (con `version` fijada, un commit solo no cuenta).
`release` es produccion para toda la organizacion: protegerla en GitHub (solo owners, sin force-push).
La computadora necesita `git` (clona por HTTPS; repo publico, sin cuenta). Ya no se generan zips.

## Huecos

- `claude --safe-mode` apaga todos los mods.
- Un mod descargado (archive, GitHub) cuenta como "de usuario": no corre en `prependPlugins` y
  `allowManagedModsOnly` lo bloquea. Para que cuente como mod de la organizacion, el marketplace
  tiene que ser un directorio local copiado por Intune/MDM (`"source": "directory"`).

Docs: https://code.claude.com/docs/en/plugins/mods/admin · https://code.claude.com/docs/en/plugins/org
