# Tu AI Score by The 100x Co

> **Este repositorio es público. No subas datos de ISMO, clientes ni llaves.**

**English** · [Español](README.es.md) · [Português](README.pt.md) · [Français](README.fr.md)

Tu AI Score is a Claude Code mod that measures how well each person uses Claude and shows it as a score, a level and a map of strengths. The score is calculated on the person's computer. What goes to the ranking is encrypted there first. The prompts are never sent.

It runs inside Claude Code (terminal and the **Code** tab of the desktop app). It also reads Cowork on the computer and, if you ask, your claude.ai chat export.

> This page describes 0.12. 0.12 is **in review, not published**.

![My level: score, real level versus current level, talent DNA and Spiderweb charts](docs/img/ai-score-my-level.png)

![Team ranking with level filter, real level, current level, DNA and profile columns](docs/img/ai-score-ranking.png)

![The 100x view: organizations compared](docs/img/ai-score-100x-organizations.png)

## Open to anyone (since 0.9.0)

No key and no code are needed to start. Install the plugin and you get your own score. A company turns its ranking on at once: an Owner or Admin creates it in `/masters`. A person on their own sends the copy for 100x and an envelope that only they can open. Details: [install guide](docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md).

## New in 0.12 (in review, not published)

- **Evolution:** stacked-area charts over time on every chart of My level, the company ranking and 100x. It needs two days of data.
- **Business areas over time:** Occupation and Expertise, one chart each. Click an area to see its subareas.
- **Bell:** a 3D surface over time.
- **Ranking:** an icon per column, 15 rows at first.
- **Impact:** business results against their own starting value. Publishing one needs a server change (`0016`) that awaits approval.
- **All of Claude:** Claude Code, Cowork and the claude.ai chat export count.
- **Band:** a new message every 20 minutes.
- **Private artifact:** your page opens from the cloud or your phone.

Past weeks of other people in Evolution need a server change (`0017`) that awaits approval.

## What it measures

- **41 metrics in 4 categories**, each graded on a seniority scale from "no evidence" to "reference" and turned into a 0 to 100 score. Weights: tool use 30 %, structure and elaboration 30 %, systems and recursion 20 %, business value 20 %.
  - *Tool use:* how much and how deeply you use Claude (frequency, working day, depth, variety, skills, connectors, desktop, mobile, artifacts, cloud).
  - *Structure:* how you frame and steer the work (goal, context, acceptance criteria, edge cases, questions, verification).
  - *Systems:* whether you turn what you do into a system (memory, SOPs, commands, loops, automations, agents).
  - *Value:* whether you work on what moves the business (KPIs, targets, baseline, return, priority, closing the loop).
- **Who grades what.** Code counts what can be counted (20 metrics). Haiku reads each window of 10 prompts and Sonnet does a full pass once a day and writes the recommendations (the other 21 metrics). Both run through the person's own Claude session.
- **Ten named levels** for the 0 to 100 score.
- **Real level versus current level.** The *real level* is the highest level you reached on at least 10 days in the last 60, with 3 of them inside 15 consecutive days; it stays for 180 days, so a vacation does not lower it. The *current level* follows your recent activity.
- **Business areas.** 8 areas with 44 subareas (growth and marketing, sales and revenue, product and design, engineering and data, operations, talent, finance and legal, R&D). Each subarea gets two readings from your whole history: *Occupation* (do you do this kind of work) and *Expertise* (do you think like someone in this area). They show whether you are a specialist or a generalist.
- **Talent DNA.** 11 archetypes (10 plus Learner); your DNA is the pair that fits you best, with an ideal partner and an ideal teacher from your team.
- **Nudges** written by Sonnet once a day about yesterday's work. The band above the prompt changes the message every 20 minutes.
- **All of Claude.** Claude Code counts live. Cowork counts once a day. Claude chat and projects count if you add your export. Adding a source never lowers a figure. Claude in Chrome and Office are not counted.

## Commands

| Command | What it does |
|---|---|
| `/masters` | Opens your panel. |
| `/masters report` | Opens the full page in the browser. |
| `/masters chat [ZIP path]` | Adds your claude.ai chat from your export. `/masters chat remove` takes it out. |
| `/masters artefacto no` | Stops the private artifact. `/masters artefacto` turns it on again. |
| `/masters-empresa [all\|organization\|anonymous] [name]` | Owner or Admin: creates the ranking or copies the team's line. Also `managed` and `domains`. |
| `/masters-llave [key] [todo\|organizacion\|anonimo]` | Saves the company key. With nothing: where the key is read from. |
| `/masters-datos [100x anonimo\|todo]` | Shows the last send. A person on their own chooses what 100x sees. |
| `/masters-pausa [estado]` | Stops or resumes the sends. |
| `/masters-enlazar [code\|salir\|oculto\|visible]` | Links your accounts, up to 2. |
| `/masters-visores [emails]` | Owner or Admin: who else sees the whole organization. |

## Privacy and encryption

- **Prompts are never sent.** Not their text, not single phrases. A Claude model, through your own session, reads excerpts to grade them, as with any message you send to Claude.
- **Cowork is read once a day** on your computer.
- **Claude chat is read only if you ask.** `/masters chat` reads the official claude.ai export that you download. It is read on your computer and the unzipped copy is deleted. Your ZIP stays.
- **Your page is published as your private artifact.** Once a day your computer publishes it on your claude.ai account. Only you can open it, until you share it. It is not encrypted with the company key.
  - It holds your own view: your advice and the business results you published. It does not hold the X-ray notes.
  - It holds the ranking you already see, without admin-only data and without the 100x tab.
  - Turn it off with `/masters artefacto no`. An artifact that already exists stays until you delete it on claude.ai.
  - Not verified in a real account.
- **What goes to the server is encrypted on your computer** (XChaCha20-Poly1305). A company uses the company key. A person on their own uses a personal key. The server stores ciphertext.
- **100x gets its own copy**, encrypted with the public key of 100x. You cannot turn the copy off. `/masters-pausa` stops all sends.
  - `todo` (default): organization, your name (after the notice) and scores.
  - `organizacion`: organization and scores, no name.
  - `anonimo`: scores, with no organization and no name.
  - Scores means: a stable pseudonym, score, levels, metrics, categories, real level, talent DNA, expertise per area, their history (score, real level, categories), the combined score of linked accounts and the date.
  - It never holds email, summary, advice, consumption, occupation or phrases.
  - A company: whoever creates it chooses for everyone. A person on their own: `/masters-datos 100x anonimo` or `/masters-datos 100x todo`.
- **Summary and advice are not sent to the server.** Owners and admins get only the mod's token use and the role.
- **Business results** go to the company only when you publish them, encrypted with the company key.
- **Emails never leave.** The database identifies the person by an HMAC computed with the key. It cannot be reversed without that key. The email domain is stored in the clear.
- **In the clear:** company id and name, the person's HMAC identifier, tool (`claude-code`), dates, mod version and key id.
- **Key check at registration.** The database stores a verifier of the company key, sent when the company is created. It is not the key and opens nothing. Only an install that proves it holds the key gets an access token.
- **One key per organization.** A computer with accounts from two companies encrypts each account with the key of its own organization.

The contract: [docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md](docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md) (Spanish).

## Install

Needs Claude Code 2.1.275 or later (the version `claude plugin validate` states for this kind of install).

**Before you paste:** if your organization already gives you the mod through Managed settings, do not paste the line. You would have the mod twice.

**One person.** Paste this line in Claude Code (terminal or the app's Code tab). No `git` needed.

```text
Install Tu AI Score: run claude plugin install x100-masters --marketplace https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/release/instala/marketplace.json (instead of "claude" use the executable in the CLAUDE_CODE_EXECPATH variable, if it is set) and then tell me to open a new session and type /masters.
```

You can ignore the notice «1 userConfig option not yet set».

**Your company.** An Owner or Admin installs with the line above, types `/masters` and chooses what 100x sees. The mod makes the key on that computer and copies the team's line. Each person pastes that line and is in the ranking.

**With nobody pasting anything** (Team or Enterprise). The Owner presses "Copy the JSON for claude.ai" and adds it in **Organization settings > Claude Code > Managed settings**. Do not delete settings that are already there.

- The team's line carries the company key. Send it over a private channel and keep it in your password manager.
- The line stays in the history of the conversation where it is pasted. Delete that conversation afterwards.
- A personal account does not join the company ranking on its own: the person presses "Join with this account".
- New version: the mod says so and updates with one click. With Managed settings it arrives by itself.

Earlier versions were tested with Claude Code 2.1.332 and 2.1.358 on Windows. Not verified: macOS, the one-line install from the published branch, the artifact in a real account.

## Languages

In this version the mod speaks Spanish and English. It picks the language from the Claude language setting and the system, with Spanish as fallback. The panel, the portal, the band above the prompt and the nudges follow it. Portuguese and French: coming soon, no date. A person whose system is in another language sees the mod in Spanish.

## Known limits

- It reads Claude Code, Cowork and the chat export. It cannot read claude.ai by itself. Claude in Chrome and Office are not counted.
- The formats of Cowork and of the chat export are not documented. Not verified with a real session or a real export.
- Mobile and cloud are seen only through local traces: days with sessions driven by Remote Control, and cloud sessions, routines and scheduled tasks launched or managed from this computer. When there is no trace the metric shows "not measured" and stays out of the average.
- The domain and the owner or admin role are declared by the mod. The database cannot check them against Anthropic. Someone who registers without the company key receives envelopes they cannot open.
- Whoever holds the company key reads everything of that company. Share it only through a private channel.
- The lists that 100x loads (accepted individuals, admins, linked profiles) use the plain SHA-256 of each email, so whoever knows an email can check whether it is on those lists. At each registration the server receives that plain hash only to look it up and does not store it.
- `claude --safe-mode` turns off every mod.

## FAQ

**Can my boss see my prompts?** No. Prompts are never sent. Your boss sees what everyone in the company ranking sees: score, levels, DNA and profile. Owners and admins also see the team charts and the detail of each person. They do not get your summary or your advice.

**What does 100x see?** Its own copy, at the level chosen: `todo` (default, with your name), `organizacion` or `anonimo`. See Privacy.

**What if we lose the key?** The data already sent becomes unreadable for good. An Owner can read the key again in Managed settings. If it is gone everywhere, the admin creates a new key (`k2`), it is shared as usual and each computer re-sends its local history. The history on the server is lost. Exception: if 100x set up your company with the zip route, 100x made the key and keeps a copy. Details in the 0C guide, section "Recovering the key".

**Does it work with several accounts or organizations on one computer?** Yes. Each account uses the key of its own organization.

**What does linking accounts do?** `/masters-enlazar` joins up to 2 accounts of one person in a combined score. Your computers calculate it. Your company sees it unless you type `/masters-enlazar oculto`.

**How do I uninstall it?**

- Installed with the line: `claude plugin uninstall x100-masters@ai-score`.
- Given by Managed settings: an Owner removes `x100-masters@ai-score` (or `x100-masters@ism-mods` in older setups) and `X100_SCORE_KEY`. You cannot turn it off from your computer.
- Uploaded as a zip in claude.ai (`x100-masters@synced`): an Owner removes the plugin there.
- To remove the saved key, delete `~/.claude/x100-score-keys.json`. To remove the artifact, delete it on claude.ai.

## Development

Use the CLI that ships with the desktop app (the terminal `claude` must be 2.1.286 or later):

```powershell
claude plugin validate .
claude plugin test plugins/x100-masters
python -I scripts/build.py --check
```

Publish a version: raise `version` in `plugins/<mod>/.claude-plugin/plugin.json`, commit on `main`, then run `.\scripts\0A_PUBLICAR.ps1 -Mod <mod>`. It checks, pushes `main`, moves `release` and tags `<mod>-v<version>`. Computers receive it in their next session or with `/reload-plugins`. Without a new version nobody updates. `release` is production: protect it in GitHub.

The Managed settings JSON carries no version and never changes: [deploy/managed-settings.ism-mods.json](deploy/managed-settings.ism-mods.json) is the generic one, and [100x](deploy/managed-settings.100x.json) and [ISMO](deploy/managed-settings.ismo.json) are ready to add to Managed settings once the key is copied from Bitwarden. Add them; do not delete what is there.

<sub>Other mods in this repository</sub>

| <sub>Mod</sub> | <sub>What it does</sub> |
|---|---|
| <sub>`x100-org-badge`</sub> | <sub>Shows the ISMO label above the prompt and among the mode labels.</sub> |
| <sub>`x100-solo-resultado`</sub> | <sub>Four-part replies (steps, results, alerts, next actions) and the thread without steps. `/solo-resultado` turns it off per session.</sub> |
