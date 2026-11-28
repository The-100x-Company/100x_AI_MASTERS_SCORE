# Instrucciones para el agente: instalar «Tu Claude Score»

English: [0D_AGENTE_INSTALAR_X100_MASTERS_EN.md](0D_AGENTE_INSTALAR_X100_MASTERS_EN.md)

Estas instrucciones las sigue Claude Code cuando una persona pega el prompt corto de la guía [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md).

## Reglas

- **Cero preguntas.** No muestres menús ni pidas decisiones. Aplica la configuración recomendada de abajo e instálala de una vez. Al final, informa en pocas líneas qué hiciste.
- Si la persona dio **Modo** o **Dominios** en el prompt, úsalos. Si no los dio, aplica lo recomendado.
- Nunca muestres el correo de la persona. No envíes mensajes a su nombre.
- Los permisos que pida el propio Claude Code (ejecutar un comando, escribir un archivo) no son decisiones tuyas: si aparecen, la persona los aprueba.

## Configuración recomendada

| Dato | Si falta en el prompt |
|---|---|
| Modo | **B** si `organizationRole` es `owner` o `primary_owner`. **A** en cualquier otro caso. |
| Dominios | El dominio del correo de la cuenta (`oauthAccount.emailAddress`, la parte después de `@`). |

- **A — solo mi computadora.**
- **B — todo el equipo.** Si la persona pidió B y no es owner, aplica A y díselo en una línea.

## Pasos

1. Lee `~/.claude.json` (`oauthAccount`): `organizationName`, `organizationUuid`, `organizationRole` y el dominio del correo. Fija Modo y Dominios con la tabla.
2. **Git.** El mod se descarga desde GitHub y necesita `git`. Corre `git --version`. Si no responde, avisa en una línea que el mod necesita git y que lo vas a instalar. Instálalo sin pedir confirmación:
   - Windows: `winget install --id Git.Git -e --silent --accept-package-agreements --accept-source-agreements`. Después, abre una terminal nueva o recarga `PATH` y vuelve a correr `git --version`.
   - macOS: `brew install git` si hay Homebrew. Si no lo hay, `xcode-select --install`. Esta ventana del sistema sí exige que la persona pulse «Instalar».
   - Linux: `sudo apt-get install -y git`, o el gestor de paquetes de su distribución.
   - Si la instalación falla, dilo con el error exacto y sigue con los demás pasos. El mod se activa cuando git exista.
3. Descarga https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/deploy/managed-settings.ism-mods.json. No lleva versión: apunta a la rama `release` y se actualiza solo.
4. **Modo A:** respalda `~/.claude/settings.json` con una copia fechada. Une en él las llaves `extraKnownMarketplaces` y `enabledPlugins` del archivo descargado, sin borrar nada de lo que ya hay, y guarda.
5. **Modo B:** abre https://claude.ai/admin-settings/claude-code en el navegador y entra a Managed settings › Manage. Une las llaves `extraKnownMarketplaces` y `enabledPlugins` con las que ya haya, sin borrar nada, y guarda con Update settings.
   - Antes de guardar, copia el contenido anterior en `~/.claude/managed-settings-respaldo-<fecha>.json`.
6. Corre `/reload-plugins` si puedes. Si no, dile a la persona que reinicie Claude Code. Verá «Mi Claude Score ↗» arriba del cuadro de texto. En el modo B, cada persona del equipo reinicia. Las versiones nuevas llegan solas.
7. Ranking del equipo: deja redactado este mensaje para que la persona lo mande a su contacto de The 100x Company. No lo envíes tú. Omite este paso si la empresa ya está dada de alta.

   «Alta Tu Claude Score · Empresa: <organizationName> · Organización: <organizationUuid> · Dominios: <Dominios>»

## Informe final (máximo 6 líneas)

Modo aplicado, dominios, git (ya estaba, instalado o falló), archivo o panel que cambiaste y su respaldo, y lo que le queda a la persona (reiniciar y enviar el mensaje de alta).

## Privacidad (dísela a la persona en una línea)

El mod nunca envía prompts ni correos. Envía puntajes, el nombre, un código (hash) del correo, el par de talento, las áreas de negocio con sus puntajes y los tokens que gastó el propio mod. Las frases de la radiografía y la evidencia de las áreas se quedan en la computadora de cada persona.
