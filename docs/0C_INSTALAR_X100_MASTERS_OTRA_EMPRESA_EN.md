# Install «AI Score» in another company

Español: [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md)

One mod serves every company (the plugin is called `x100-masters`; what people see is «AI Score»). From 0.7.0 everything that leaves the computer is encrypted with a **company key** the admin creates: without the key nobody can read it, not even 100x. Each company sees only its own ranking. The interface of the mod is in Spanish.

## Install INFO (read before installing)

**What is measured.** How each person uses Claude: 41 dimensions in 4 categories (tool, structure, system, value), real level and current level, talent X-ray and business areas. It is computed on each person's computer.

**What leaves the computer, all encrypted with the company key.** Name, score, level, categories, metrics, summary, recommendations, talent, areas, the mod's own consumption, role and license. Nobody with access to the database, 100x included, can read names, scores or texts. Only whoever holds the company key opens them.

**What stays in the clear.** Company id, email hash, tool (`claude-code`), dates, mod version and key id. The hash is a code of the email; the email itself never leaves.

**Anonymous copy for 100x, always on.** Besides the company's send, the mod sends 100x a copy encrypted with 100x's public key, which only 100x opens. It carries: organization name, a stable pseudonym per person (not reversible without the key), score, categories, level per metric and date. It carries no name, summary, recommendations or consumption. It serves to compare organizations, not people. It cannot be turned off.

**Prompts never leave.** Neither their text nor loose phrases. The X-ray phrases and the area evidence stay on the computer.

**Rotating the key.** Create a new key with id `k2`, put it in `X100_SCORE_KEY` and move the previous one to `X100_SCORE_KEY_PREV`. Teams open old data with the previous key and send new data with `k2`. Once every team has sent with `k2`, remove `X100_SCORE_KEY_PREV`.

**If the key is lost.** The data already sent stays unreadable forever, for the company and for 100x: there is no copy and no recovery. Create a new key, and each team resends its last 45 days with it. That is why Prompt B asks to save it in the password manager before deploying.

## What 100x does (once per company)

- Receives from the admin the **registration message** that Prompt B leaves ready: company name, domains, Claude organization id and hashes of the accepted individuals. It never receives the key or emails.
- Adds the company to `x100_masters.empresas` (an agent with the Supabase MCP does it in 1 minute) and loads the accepted hashes into `x100_masters.aceptados`:

```sql
insert into x100_masters.empresas (nombre, organizacion, dominios)
values ('<Name>', '<organization uuid>', array['<domain1.com>', '<domain2.com>'])
returning id;

insert into x100_masters.aceptados (empresa, persona)
values ('<company id>', '<hash1>'), ('<company id>', '<hash2>');
```

- To add a domain later: `update x100_masters.empresas set dominios = dominios || array['new.com'] where nombre = '<Name>';`
- A person joins the ranking if their email is at a company domain or their hash is in `aceptados` (for example, a consultant with an outside email). Even on a personal plan outside the Team.

## Two prompts

### Prompt B · organization admin (Managed settings deployment)

Only an Owner or Primary owner pastes it. The agent asks nothing. On that computer it generates the key, backs up the configuration, builds the Managed settings JSON, computes the hashes of the accepted individuals and leaves in a file the registration message and Prompt A already filled in. Then it asks for two things: save the key in the password manager and paste the JSON in claude.ai › Organization settings › Claude Code › Managed settings. At the end it checks that the key arrived. The full steps live in [0D_AGENTE_INSTALAR_X100_MASTERS_EN.md](0D_AGENTE_INSTALAR_X100_MASTERS_EN.md).

The two facts between `< >` are optional: without domains it uses the one of its email; without individuals, the list stays empty.

```text
Install the mod «AI Score by The 100x Co» as admin of my organization. Follow the section «Prompt B» of:
https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md

Company email domains (optional): <company.com, subsidiary.com>
Accepted individuals, people outside those domains (optional): <consultant@other.com, someone@gmail.com>
```

The emails of the accepted individuals are converted to hashes on that same computer; they do not leave it.

### Prompt A · personal account or loose team

Each person not covered by the admin's deployment pastes it (personal account, another organization, a computer without Managed settings). The admin forwards it **already filled in with the key**, over a private channel, from the file Prompt B left. The agent writes the key to `~/.claude/settings.json` (`env.X100_SCORE_KEY`), adds the marketplace, installs the plugin and checks with `/masters`. No questions asked.

```text
Install the mod «AI Score by The 100x Co». Follow the section «Prompt A» of:
https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md

Company key: <LLAVE>
```

The key is a company secret: whoever holds it reads the data of all its teams. Forward it only over a private channel, never in a public channel or open email.

## What to know about the deployment

- The JSON of `deploy/managed-settings.ism-mods.json` (marketplace and plugin) holds no version nor hash and **never changes**: it points at the `release` branch of this repo with auto-update on. The key goes apart, in `env.X100_SCORE_KEY`, and Prompt B builds it.
- Requirement: the computer has `git` (the marketplace is fetched over HTTPS from GitHub; the repo is public, no account needed). The agent installs it if missing. With Managed settings, a computer without git does not get the mod until it has git.
- If claude.ai drops the `env` key of the Managed settings, Prompt B detects it when verifying and that computer ends up installed through the Prompt A path; the other computers need Prompt A with the key.
- The mod reads the keys from `~/.claude/remote-settings.json` (what claude.ai delivers) and, if they are not there, from `~/.claude/settings.json`, under `env`. Without `X100_SCORE_KEY` the mod sends nothing; the local panel keeps working and the team tab says the key is missing.
- Owners and admins see the team Spiderweb and bell curve after their first send, which is the one that declares their role. That send arrives when the history sweep ends or when the session closes.

## Updates (for 100x)

1. Raise `version` in `plugins/x100-masters/.claude-plugin/plugin.json` and commit on `main`.
2. `.\scripts\0A_PUBLICAR.ps1 -Mod x100-masters` (moves the `release` branch).
3. Each computer gets it in its next session (up to ~10 min after the first message) or with `/reload-plugins`.

Without a new version in `plugin.json` nobody updates. Managed settings and the prompts stay untouched.

## What the database protects

- End-to-end encryption: the database keeps envelopes encrypted with the company key. Without the key nothing can be read.
- No emails: the database keeps the email hash and the domain.
- Install key: the mod asks for it on its first registration; the database keeps only its hash. Without it there is no send and no read.
- Closed tables, reviewed functions only, with per-company limits. A company never receives another's envelopes.
- The mod's token consumption, the summary and the recommendations go in a separate envelope that the server hands only to whoever declares an owner or admin role.

## Known limits

- Whoever knows an email can compute its hash. The hash keeps anyone from pulling the email list; it does not hide whether a given person takes part.
- The mod declares the domain and the role (owner or admin): the database cannot check them against Anthropic. Even so, whoever registers without the company key receives envelopes they cannot open.
- Whoever holds the company key reads everything of that company. That is why it is shared only over a private channel and kept in the password manager.
- 100x receives the anonymous copy described above; it is 100x's only read on a company's data. For people 100x links in a combined profile (several accounts of the same person), 100x also sees their activity counters, never prompts.
- The 0.6.x functions stay alive while any team has not moved to 0.7.0. Until the clear-text history is deleted, data from before 0.7.0 stays readable in the database.
