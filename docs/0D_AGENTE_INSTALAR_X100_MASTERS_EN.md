# Agent instructions: install «Tu Claude Score»

Español: [0D_AGENTE_INSTALAR_X100_MASTERS.md](0D_AGENTE_INSTALAR_X100_MASTERS.md)

Claude Code follows these instructions when a person pastes the short prompt of the guide [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md).

## Rules

- **Zero questions.** Do not show menus or ask for decisions. Apply the recommended setup below and install it in one go. At the end, report in a few lines what you did.
- If the person gave **Mode** or **Domains** in the prompt, use them. If not, apply the recommendation.
- Never show the person's email. Do not send messages on the person's behalf.
- Permission prompts from Claude Code itself (run a command, write a file) are not your decisions: if they appear, the person approves them.

## Recommended setup

| Fact | If missing from the prompt |
|---|---|
| Mode | **B** if `organizationRole` is `owner` or `primary_owner`. **A** in any other case. |
| Domains | The domain of the account email (`oauthAccount.emailAddress`, the part after `@`). |

- **A — only my computer.**
- **B — the whole team.** If the person asked for B and is not an owner, apply A and say so in one line.

## Steps

1. Read `~/.claude.json` (`oauthAccount`): `organizationName`, `organizationUuid`, `organizationRole` and the email domain. Set Mode and Domains with the table.
2. **Git.** The mod downloads from GitHub and needs `git`. Run `git --version`. If it does not answer, say in one line that the mod needs git and that you are installing it. Install it without asking:
   - Windows: `winget install --id Git.Git -e --silent --accept-package-agreements --accept-source-agreements`. Then open a new terminal or reload `PATH` and run `git --version` again.
   - macOS: `brew install git` if Homebrew exists. If not, `xcode-select --install`. That system window does need the person to click «Install».
   - Linux: `sudo apt-get install -y git`, or the distribution's package manager.
   - If the install fails, say so with the exact error and continue with the other steps. The mod turns on once git exists.
3. Download https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/deploy/managed-settings.ism-mods.json. It has no version: it points to the `release` branch and updates itself.
4. **Mode A:** back up `~/.claude/settings.json` with a dated copy. Merge into it the keys `extraKnownMarketplaces` and `enabledPlugins` of the downloaded file, without deleting anything already there, and save.
5. **Mode B:** open https://claude.ai/admin-settings/claude-code in the browser and go to Managed settings › Manage. Merge the keys `extraKnownMarketplaces` and `enabledPlugins` with what is there, without deleting anything, and save with Update settings.
   - Before saving, copy the previous content to `~/.claude/managed-settings-backup-<date>.json`.
6. Run `/reload-plugins` if you can. If not, tell the person to restart Claude Code. They will see «Mi Claude Score ↗» above the text box. In mode B, every person on the team restarts. New versions arrive on their own.
7. Team ranking: leave this message drafted for the person to send to their contact at The 100x Company. Do not send it yourself. Skip this step if the company is already registered.

   «Alta Tu Claude Score · Company: <organizationName> · Organization: <organizationUuid> · Domains: <Domains>»

## Final report (6 lines max)

Mode applied, domains, git (already there, installed or failed), file or panel changed and its backup, and what is left for the person (restart and send the registration message).

## Privacy (tell the person in one line)

The mod never sends prompts or emails. It sends scores, the name, a code (hash) of the email, the talent pair, the business areas with their scores and the tokens the mod itself spent. The X-ray phrases and the area evidence stay on each person's computer.
