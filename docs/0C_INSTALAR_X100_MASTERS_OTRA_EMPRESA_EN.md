# Install «Tu AI Score by The 100x Co» in another company

> **Since 0.11 one line is enough.** See [Install](../README.md#install). What follows is for rotating or recovering the key and for companies already installed. This guide describes 0.12, **in review, not published**.

Español: [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md)

One mod serves every company (the plugin is called `x100-masters`; what people see is «Tu AI Score»). What goes to the ranking is encrypted with an **organization key** the admin creates: without the key nobody can read it. Each organization sees only its own ranking. The organization is its key: there are no domains and no approval from 100x.

## Install INFO (read before installing)

**What is measured.** How each person uses Claude: 41 dimensions in 4 categories (tool, structure, system, value), real level and current level, talent X-ray and business areas. It is computed on each person's computer.

**What goes to the server, encrypted with the organization key.** Name, score, level, categories, metrics, talent, areas, history, the mod's token use and role. Only whoever holds the organization key opens them. The summary and the advice are not sent to the server.

**What stays in the clear.** Organization id and name, person code (derived from their key; the email never leaves), email domain, tool (`claude-code`), dates, mod version and key id.

**What 100x sees, according to «What does 100x see?».** The mod sends 100x a copy encrypted with 100x's public key, which only 100x opens.
- **Everything (organization, names and scores)** (default): the organization, name, stable pseudonym, score, categories, level per metric, real level, DNA column, expertise per area, their history (score, real level, categories) and, if the person linked accounts, the combined score.
- **Organization and scores:** the same without name («Usuario NN»).
- **Scores only, anonymous:** the scores with neither the organization nor the name.

For an organization its owner decides, for everyone. A person on their own decides for themselves (`/masters-datos 100x <todo|anonimo>`). An owner or admin can name organization-wide viewers who are not owners (for example, the HR director) with `/masters-visores email1 email2 …`: the mod turns each email into a key-bound identifier on that computer and the emails never leave. It never carries summary, recommendations, consumption, per-area occupation or any phrase.

**Prompts are never sent.** Neither their text nor loose phrases. The mod reads up to 60 days of Claude Code and Cowork on the computer, with the person's own Claude account. The claude.ai chat counts only if the person uses `/masters chat` with their official export.

**Private artifact.** Once a day the computer publishes the person's own page as a private artifact on claude.ai, with their advice, the business results they published and the ranking they already see. It is not encrypted with the key. `/masters artefacto no` turns it off. Not verified in a real account.

**Awaiting the owner's approval.** The migrations `deploy/sql/0016_x100_masters_impacto.sql` (Impact) and `0017_x100_masters_pasado.sql` (past weeks for Evolution; read-only functions) are not applied. Neither is `0018_x100_masters_no_pisa.sql` (an incomplete send does not overwrite a complete one).

**Each person's control.** They see a notice once. `/masters-datos` shows the last send exactly; `/masters-pausa` stops the sends.

**One key per organization.** A computer can use accounts of two companies: each account encrypts with the key of its own organization, never with the other's.

**Rotating the key.** Create a new key with id `k2` and put it in `X100_SCORE_KEY` of Managed settings with the previous one in `X100_SCORE_KEY_PREV`. Whoever receives it with `/masters-llave k2…` keeps the previous one as a backup by itself. Teams open old data with the previous key and send new data with `k2`; once every team has sent with `k2`, remove `X100_SCORE_KEY_PREV`.

**If the key is lost.** The data already sent stays unreadable forever, for the company and for 100x: there is no copy nor recovery at 100x. See «Recovering the key» below.

## Who does what

**Organization admin (once).** The Owner, Primary owner or Admin of the Claude organization. Installs with one line, types `/masters-empresa <todo|organizacion|anonimo>` and copies the team's line. Saves that line in their password manager. Nothing is sent to 100x.

**Each person.** Pastes the team's line and is in the ranking. The line carries the key: it stays in that conversation's history, so delete it afterwards. If the Owner uses Managed settings, nobody pastes anything; delivery **can take a while** (it is checked when Claude Code starts and every hour). Whoever already has the mod through Managed settings does not paste the line. The notice «1 userConfig option not yet set» can be ignored if you use the mod on your own.

**100x.** Approves and registers nothing. It receives the copy the answers to «What does 100x see?» describe.

## Two ways to install

Both lead to the same agent and the same questions. The full steps live in [0D_AGENTE_INSTALAR_X100_MASTERS_EN.md](0D_AGENTE_INSTALAR_X100_MASTERS_EN.md).

**With the page** (`docs/site/score/index.html`). The person answers 3 questions and the page builds, live, the exact prompt to paste in Claude Code. The prompt tells the agent to read the 0D of the `release` branch and carries the answers already given: the agent does not repeat them. The page sends nothing to any server; its state lives in the URL.

**By asking Claude.** The person types: «Install Tu AI Score from The-100x-Company/100x_AI_MASTERS_SCORE». The agent reads the 0D and asks the same questions, one by one, with the question module.

The questions (the recommended option comes first):

1. **Who is it for?** **My whole organization** (only for the Owner, Primary owner or Admin of a Team or Enterprise account) or **Only my account**. A member or personal account goes straight to «Only my account».
2. **What does 100x see?** **Everything (organization, names and scores)**, **Organization and scores** or **Scores only, anonymous**. For the organization the owner decides, for everyone; for «Only my account», the person.
3. **Do you have another Claude account?** **No**, or **Yes, I want to add it**: `/masters-enlazar` is explained (a code in one account, `/masters-enlazar <code>` in the other; at most 2 accounts; the combined score shows by default).
4. **Confirm.** A 3-line summary (what is written, what is sent). **Install** or **Cancel**.

With «Only my account» the agent installs the plugin and there is no key. If their organization's admin gave them a `/masters-llave …` line, the person pastes it themselves in the message box. The agent does not ask for it in chat nor write it to files. It is best done in a new session, deleting that conversation afterwards: what is typed in a session can stay in its history.

The key is a company secret: whoever holds it reads the data of all its computers. Forward the line only over a private channel, never in a public channel nor open email.

### The `/masters-llave` line

- `/masters-llave <key>` saves the key in `~/.claude/x100-score-keys.json`, under the organization of the active account, and answers with one line: «Llave k1 guardada para <company>», «Llave no válida» or «Esta cuenta no pertenece a una empresa registrada». If there was another one with a different id, the previous one stays as a backup. Then it registers, sends and refreshes the ranking.
- `/masters-llave` with nothing says where the active account reads the key from (Managed settings, this computer, `settings.json` or none) and its id; never the value.
- Reading order for the active account: Managed settings of its organization, then what `/masters-llave` saved, and last `env.X100_SCORE_KEY` of `settings.json`, which only counts as the fallback of the first organization that used it. Another organization on the same computer ignores it.
- The line that is typed stays in the history of that conversation and may reach the model [?: the engine does not let a command's arguments be hidden, and how much of the history the model reads was not verified]. The mod sends it to no evaluation service and does not keep it in its state.

## What 100x does (0.10)

Nothing per organization. `/masters-llave <key> <todo|organizacion|anonimo>` creates the organization, active, at once (name of the Claude organization, no domains or emails). Whoever holds the key joins the ranking; whoever lacks it gets nothing. 100x adjusts `ve_100x` per organization only if the owner asks (SQL at the end of `deploy/sql/0015_x100_masters_abierto.sql`).

## Recovering the key

The key is `X100_SCORE_KEY`, in the format `k1.` plus 43 characters. 100x **cannot recover it**: it never receives it. Exception: with the zip route (see the Spanish guide) 100x makes the key and keeps a copy.

**Where it lives.**

- **Managed settings in claude.ai** (Organization settings › Claude Code › Managed settings), field `env.X100_SCORE_KEY`. Any Owner of the Claude organization can read it, current or future. [?: not verified whether the Admin role, without being Owner, can see Managed settings.]
- **On each computer**, `/masters-llave` with no argument says where it reads it from (Managed settings or this computer) and its id, without showing the value.
- **The admin's password manager**, where the agent asked them to save it at install.

**If the admin changed.** The new Owner copies it from Managed settings; nothing is needed from whoever installed.

**Member without Managed settings.** Copy it from a computer that still has it: in `~/.claude/x100-score-keys.json` (Windows: `%USERPROFILE%\.claude\x100-score-keys.json`), the entry of its organization, field `X100_SCORE_KEY`. On computers installed before 0.7.1 it may be in `~/.claude/settings.json` → `env.X100_SCORE_KEY`. It is handed out with the `/masters-llave <key>` line, over a private channel.

**Total loss** (it is nowhere any more). Generate a new key `k2` (see «Rotate the key» in 0D), hand it out as usual and each computer resends its last 60 days with it. **The server's previous history is lost**: what was encrypted with `k1` cannot be opened. Computers keep their own local history.

## What to know about the deployment

- New installs use the line or the JSON that `/masters-empresa managed` copies (marketplace `ai-score`, no `git`).
- Older installs use `deploy/managed-settings.ism-mods.json` (`x100-masters@ism-mods`). That file holds no version and **never changes**: it points to the `release` branch. The key goes apart, in `env.X100_SCORE_KEY`.
- That older route needs `git` on the computer.
- claude.ai keeps and distributes the `env` of Managed settings (Team plan), but delivery to each computer **can take a while**: it is checked when Claude Code starts and every hour ([official documentation](https://code.claude.com/docs/en/server-managed-settings)). On a computer that only uses the desktop app it did not arrive after two restarts (about 15 min); it arrived when a `claude` terminal session was opened with `/login` of the organization's account, with no approval dialog. It has not been seen arriving by itself in the app [?]: it can take a while; if the ranking says the key is missing, paste the `/masters-llave …` line.
- The mod reads the keys of the active account in this order: `~/.claude/remote-settings.json` (what claude.ai delivers), `~/.claude/x100-score-keys.json` (what `/masters-llave` saves) and `~/.claude/settings.json` (only as the fallback of the first organization that used it). Without a key, a person on their own sends their copy for 100x and an envelope only they can open.
- Owners and admins see the team Spiderweb and bell after their first send, the one that declares their role. That send arrives when the history sweep ends or when the session closes.

## Updates (for 100x)

1. Bump `version` in `plugins/x100-masters/.claude-plugin/plugin.json` and commit to `main`.
2. `.\scripts\0A_PUBLICAR.ps1 -Mod x100-masters` (moves the `release` branch).
3. Each computer gets it on its next session (up to ~10 min after the first message) or with `/reload-plugins`.

Without a new version in `plugin.json` nobody updates. Managed settings and the prompt are not touched.

## What protects the database

- End-to-end encryption: the database stores envelopes encrypted with the company key. Without the key nothing is read.
- No emails: the database stores the person code derived from their key; never the email.
- Install key: the mod asks for it on its first registration; the database stores only its hash. Without it there is no sending nor reading. It registers only once per person and key.
- Closed tables, only reviewed functions, with limits per company. A company never receives another's envelopes.
- The mod's token use and the role travel in a separate envelope that the server hands only to whoever declares the owner or admin role. The summary and the advice are not sent.

## Known limits

- The role (owner or admin) is declared by the mod: the database cannot verify it against Anthropic. Even so, whoever registers without the organization key receives envelopes they cannot open.
- Whoever holds the company key reads everything of that company. That is why it is handed out only over a private channel and kept in the password manager.
- 100x receives only the copy described in «What 100x sees»; it is its only read of an organization's data.
- The 0.6.x functions stay alive while any computer has not moved to 0.7.0. Until the plain-text history is deleted, data from before 0.7.0 stays readable in the database.

## Open registration (0.10)

Anyone joins the score without going through 100x:

- **A person on their own** («Only my account»). Install the plugin and it works, with no key. Their score is only theirs. 100x receives what they decide in «What does 100x see?» (default everything) and an envelope nobody else can open, sealed with a personal key made on their computer. At 100x they show up as «Comunidad».
- **An organization** («My whole organization»). The Owner, Primary owner or Admin makes the key and pastes `/masters-llave <key> <todo|organizacion|anonimo>`: the organization is born active, with no approval. The organization is its key.
- **A member without the key** uses the personal score until they paste their admin's `/masters-llave …` line.
- **Declared limit:** the server cannot check the role against Anthropic; whoever creates an organization with their own key only gets a ranking of the people who hold that key.
