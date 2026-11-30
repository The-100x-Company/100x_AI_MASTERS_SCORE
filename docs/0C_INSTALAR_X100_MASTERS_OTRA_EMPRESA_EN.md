# Install «AI Score» in another company

Español: [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md)

One mod serves every company (the plugin is called `x100-masters`; what people see is «AI Score»). Everything that leaves the computer is encrypted with a **company key** the admin creates: without the key nobody can read it, not even 100x. Each company sees only its own ranking. The interface of the mod is in Spanish.

## Install INFO (read before installing)

**What is measured.** How each person uses Claude: 41 dimensions in 4 categories (tool, structure, system, value), real level and current level, talent X-ray and business areas. It is computed on each person's computer.

**What leaves the computer, all encrypted with the company key.** Name, score, level, categories, metrics, summary, recommendations, talent, areas, the mod's own consumption, role and license. Nobody with access to the database, 100x included, can read names, scores or texts. Only whoever holds the company key opens them.

**What stays in the clear.** Company id, email hash, tool (`claude-code`), dates, mod version and key id. The hash is a code of the email; the email itself never leaves.

**Anonymous copy for 100x, always on.** Besides the company's send, the mod sends 100x a copy encrypted with 100x's public key, which only 100x opens. It carries: organization name, a stable pseudonym per person (not reversible without the key), score, categories, level per metric, real level, the DNA column (pair name and its two archetypes, no scores), the expertise level (0 to 5) per business area and subarea, and date. It carries no name, email, summary, recommendations, consumption, per-area occupation or any phrase. It serves to compare organizations, not people. It cannot be turned off.

**Prompts never leave.** Neither their text nor loose phrases. The X-ray phrases and the area evidence stay on the computer.

**One key per organization.** A computer can use accounts of two companies: each account encrypts with the key of its own organization, never with the other's.

**Rotating the key.** Create a new key with id `k2` and put it in `X100_SCORE_KEY` of Managed settings with the previous one in `X100_SCORE_KEY_PREV`. Whoever receives it with `/masters-llave k2…` keeps the previous one as a backup by itself. Teams open old data with the previous key and send new data with `k2`; once every team has sent with `k2`, remove `X100_SCORE_KEY_PREV`.

**If the key is lost.** The data already sent stays unreadable forever, for the company and for 100x: there is no copy nor recovery at 100x. See «Recovering the key» below.

## Who does what

**Organization admin (once).** The Owner or Primary owner of the Claude organization. Pastes the prompt below in Claude Code and answers a few questions (installation type, domains, accepted individuals). The agent generates the key, builds the Managed settings JSON and leaves three texts ready. The admin saves the key in their password manager, pastes the JSON in claude.ai and sends the registration message to 100x.

**Each person (nothing).** If the company uses Claude accounts of the organization, the mod reaches them by itself, with its key, through Managed settings. Delivery **can take a while**: it is checked when Claude Code starts and every hour. If the ranking says the key is missing, paste in the message box the `/masters-llave …` line their admin gave them. Once.

**100x (registers).** Receives the registration message and registers the company (domains, organization id, hashes of the accepted individuals and the key verifier, which is not the key: 0.8). Never receives the key or emails.

## One prompt

It is the only thing to copy and paste. It is the same for the admin and for each person: the agent reads the account of whoever pastes it, **asks with the question module** (options according to their license and role) and then installs with no more questions. The full steps live in [0D_AGENTE_INSTALAR_X100_MASTERS_EN.md](0D_AGENTE_INSTALAR_X100_MASTERS_EN.md).

```text
Install the mod «AI Score by The 100x Co». Follow the instructions at:
https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md
```

What the agent asks:

1. **Installation type.** **Organization** (recommended if the account is Team or Enterprise and its role is Owner or Primary owner: deploys plugin and key to everyone through Managed settings), **Individual** (recommended for Pro, Max or personal accounts, or members without an owner role: it needs the `/masters-llave …` line from their admin) or **I already have my company's key**.
2. **Company domains** (Organization only). It suggests the domain of the account email; others can be added.
3. **Accepted individuals** (Organization only). Emails of people outside those domains (personal accounts, consultants); «None for now» is the first option. They are turned into hashes on that computer; the emails do not leave it.
4. **Confirmation** with the summary of what it will do.

With **Individual**, the agent installs the plugin and asks the person to paste the `/masters-llave …` line themselves in the message box. The agent does not ask for it in chat nor write it to files. It is best done in a new session, typing `/clear` afterwards: what is typed in a session can stay in its history.

The key is a company secret: whoever holds it reads the data of all its computers. Forward the line only over a private channel, never in a public channel nor open email.

### The `/masters-llave` line

- `/masters-llave <key>` saves the key in `~/.claude/x100-score-keys.json`, under the organization of the active account, and answers with one line: «Llave k1 guardada para <company>», «Llave no válida» or «Esta cuenta no pertenece a una empresa registrada». If there was another one with a different id, the previous one stays as a backup. Then it registers, sends and refreshes the ranking.
- `/masters-llave` with nothing says where the active account reads the key from (Managed settings, this computer, `settings.json` or none) and its id; never the value.
- Reading order for the active account: Managed settings of its organization, then what `/masters-llave` saved, and last `env.X100_SCORE_KEY` of `settings.json`, which only counts as the fallback of the first organization that used it. Another organization on the same computer ignores it.
- The line that is typed stays in the history of that conversation and may reach the model [?: the engine does not let a command's arguments be hidden, and how much of the history the model reads was not verified]. The mod sends it to no evaluation service and does not keep it in its state.

## What 100x does (once per company)

- Receives from the admin the **registration message** that the agent leaves ready: company name, domains, Claude organization id, hashes of the accepted individuals and the key **verifier** (64 hex the prompt computes on the admin's computer; it is not the key and opens nothing: with it the database checks that whoever registers holds the key). Never receives the key or emails.
- Registers the company in `x100_masters.empresas` (an agent with the Supabase MCP does it in 1 minute) and loads the accepted hashes in `x100_masters.aceptados`:

```sql
insert into x100_masters.empresas (nombre, organizacion, dominios)
values ('<Name>', '<organization uuid>', array['<domain1.com>', '<domain2.com>'])
returning id;

insert into x100_masters.aceptados (empresa, persona)
values ('<company id>', '<hash1>'), ('<company id>', '<hash2>');
```

- To add a domain later: `update x100_masters.empresas set dominios = dominios || array['new.com'] where nombre = '<Name>';`
- A person joins the ranking if their email is on a company domain or their hash is in `aceptados` (for example, a consultant with another email). Even if they use a personal plan outside the Team.

## Recovering the key

The key is `X100_SCORE_KEY`, in the format `k1.` plus 43 characters. 100x **cannot recover it**: it never receives it.

**Where it lives.**

- **Managed settings in claude.ai** (Organization settings › Claude Code › Managed settings), field `env.X100_SCORE_KEY`. Any Owner of the Claude organization can read it, current or future. [?: not verified whether the Admin role, without being Owner, can see Managed settings.]
- **On each computer**, `/masters-llave` with no argument says where it reads it from (Managed settings or this computer) and its id, without showing the value.
- **The admin's password manager**, where the agent asked them to save it at install.

**If the admin changed.** The new Owner copies it from Managed settings; nothing is needed from whoever installed.

**Individual installation without Managed settings.** Copy it from a computer that still has it: in `~/.claude/x100-score-keys.json` (Windows: `%USERPROFILE%\.claude\x100-score-keys.json`), the entry of its organization, field `X100_SCORE_KEY`. On computers installed before 0.7.1 it may be in `~/.claude/settings.json` → `env.X100_SCORE_KEY`. It is handed out with the `/masters-llave <key>` line, over a private channel.

**Total loss** (it is nowhere any more). Generate a new key `k2` (paste the prompt again, pick Organization and tell the agent it is replacing a lost key: it uses `k2` and never reuses an id), hand it out as usual and each computer resends its last 60 days with it. **The server's previous history is lost**: what was encrypted with `k1` cannot be opened. Computers keep their own 45-day local history, which is what gets resent.

## What to know about the deployment

- The JSON of `deploy/managed-settings.ism-mods.json` (marketplace and plugin) holds no version nor hash and **never changes**: it points to this repo's `release` branch with automatic updates. The key goes apart, in `env.X100_SCORE_KEY`, and the agent builds it.
- Requirement: the computer has `git` (the marketplace is downloaded over HTTPS from GitHub; the repo is public, no account). The agent installs it if missing. With Managed settings, a computer without git does not get the mod until it has it.
- claude.ai keeps and distributes the `env` of Managed settings (Team plan), but delivery to each computer **can take a while**: it is checked when Claude Code starts and every hour ([official documentation](https://code.claude.com/docs/en/server-managed-settings)). On a computer that only uses the desktop app it did not arrive after two restarts (about 15 min); it arrived when a `claude` terminal session was opened with `/login` of the organization's account, with no approval dialog. It has not been seen arriving by itself in the app [?]: it can take a while; if the ranking says the key is missing, paste the `/masters-llave …` line.
- The mod reads the keys of the active account in this order: `~/.claude/remote-settings.json` (what claude.ai delivers), `~/.claude/x100-score-keys.json` (what `/masters-llave` saves) and `~/.claude/settings.json` (only as the fallback of the first organization that used it). Without a key the mod sends nothing; the local panel keeps working and the team tab says the key is missing.
- Owners and admins see the team Spiderweb and bell after their first send, the one that declares their role. That send arrives when the history sweep ends or when the session closes.

## Updates (for 100x)

1. Bump `version` in `plugins/x100-masters/.claude-plugin/plugin.json` and commit to `main`.
2. `.\scripts\0A_PUBLICAR.ps1 -Mod x100-masters` (moves the `release` branch).
3. Each computer gets it on its next session (up to ~10 min after the first message) or with `/reload-plugins`.

Without a new version in `plugin.json` nobody updates. Managed settings and the prompt are not touched.

## What protects the database

- End-to-end encryption: the database stores envelopes encrypted with the company key. Without the key nothing is read.
- No emails: the database stores the email hash and the domain.
- Install key: the mod asks for it on its first registration; the database stores only its hash. Without it there is no sending nor reading. It registers only once per person and key.
- Closed tables, only reviewed functions, with limits per company. A company never receives another's envelopes.
- The mod's token consumption and the summary and recommendations travel in a separate envelope that the server hands only to whoever declares the owner or admin role.

## Known limits

- Whoever knows an email can compute its hash. The hash keeps anyone from extracting the email list; it does not hide whether a specific person takes part.
- The domain and the role (owner or admin) are declared by the mod: the database cannot verify them against Anthropic. Even so, whoever registers without the company key receives envelopes they cannot open.
- Whoever holds the company key reads everything of that company. That is why it is handed out only over a private channel and kept in the password manager.
- 100x receives the anonymous copy described above; it is 100x's only read of a company's data. For the people 100x links in a combined profile (several accounts of one person), 100x also sees their activity counters, never prompts.
- The 0.6.x functions stay alive while any computer has not moved to 0.7.0. Until the plain-text history is deleted, data from before 0.7.0 stays readable in the database.

## Open registration (since 0.9.0)

Anyone can join the score without going through 100x:

- **A person on their own.** Install the plugin and it works, with no key. Their score is only theirs (there is no team ranking). 100x receives only the usual anonymous copy (no name, email, summary or recommendations) and an envelope nobody else can open, sealed with a personal key made on their computer. At 100x they show up as «Comunidad».
- **A company, by self-service.** The Owner or Admin of the Claude organization makes the key as usual (the prompt above) and pastes `/masters-llave <key>` in their account. If their email domain (not a free-mail one) is not registered, the mod asks 100x to register it with the domain, the organization id and the verifier (never the key), and it stays **pending**. Until 100x approves it everyone uses the personal score; once approved, the ranking turns on by itself with the key already handed out.
- **Someone with the email of a registered company but without its key** uses the personal score until they paste their admin's `/masters-llave …` line.
- 100x approves or rejects each request by hand (query and commands at the end of `deploy/sql/0013_x100_masters_abierta.sql`) after checking that the requester belongs to that company. Nothing hangs from a pending company: rejecting it is deleting the row.
