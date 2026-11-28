# Install «Tu Claude Score» in another company

Español: [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA.md)

One mod serves every company. The database tells companies apart by their email domains (the Claude organization is kept as data). Anyone with an email at a company domain joins the ranking, even on a personal plan outside the Team. Each company sees only its own ranking. The interface of the mod is in Spanish.

## What 100x does (once per company)

- Receives three facts: company name, Claude organization id, email domains.
- Adds the row to `x100_masters.empresas` (an agent with the Supabase MCP does it in 1 minute):

```sql
insert into x100_masters.empresas (nombre, organizacion, dominios)
values ('<Name>', '<organization uuid>', array['<domain1.com>', '<domain2.com>']);
```

- To add a domain later: `update x100_masters.empresas set dominios = dominios || array['new.com'] where nombre = '<Name>';`

## Two ways to install

- **Only on my computer:** anyone. Merge the JSON of `deploy/managed-settings.ism-mods.json` into `~/.claude/settings.json` (keys `extraKnownMarketplaces` and `enabledPlugins`) and restart Claude Code.
- **For the whole team:** only an Owner or Primary owner of a Team or Enterprise plan. Paste the same JSON in claude.ai › Admin settings › Claude Code › Managed settings › Manage › Update settings, merging keys if there is content already. Each person restarts Claude Code.
- The JSON holds no version nor hash and **never changes**: it points at the `release` branch of this repo with auto-update on. Paste it once. Each new version arrives by itself (see «Updates»).
- Requirement: the computer has `git` (the marketplace is fetched over HTTPS from GitHub; the repo is public, no account needed). The installer agent installs it if missing. With Managed settings, a computer without git does not get the mod until it has git.
- In both cases the score, the Spiderweb Charts and the talent X-ray work from day one. The team ranking appears when 100x registers the company.
- Owners and admins see the team Spiderweb and bell curve after their first send from 0.5.0, which is the one that declares their role. That send arrives when the history sweep ends or when the session closes.

## Updates (for 100x)

1. Raise `version` in `plugins/x100-masters/.claude-plugin/plugin.json` and commit on `main`.
2. `.\scripts\0A_PUBLICAR.ps1 -Mod x100-masters` (moves the `release` branch).
3. Each computer gets it in its next session (up to ~10 min after the first message) or with `/reload-plugins`.

Without a new version in `plugin.json` nobody updates. Managed settings and the short prompt stay untouched.

## Prompt to share (the person pastes it in Claude Code)

Paste it in Claude Code. The two facts between `< >` are optional: if removed, the agent applies the recommendation (owner → whole team; otherwise only their computer; their email domain). The agent installs without asking questions and installs git if it is missing. The full agent instructions live in [0D_AGENTE_INSTALAR_X100_MASTERS_EN.md](0D_AGENTE_INSTALAR_X100_MASTERS_EN.md).

```text
Install the mod «Tu Claude Score by The 100x Co». Follow the instructions at:
https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md

Mode (optional): <A = only my computer | B = my whole team, owners only>
Company email domains (optional): <company.com, subsidiary.com>
```

## What the database protects

- No emails: the database keeps the sha256 hash of the email, the name and the domain.
- Only owners and admins receive the mod's token consumption (hidden column of the ranking).
- One key per install: the mod asks for it on its first send. No key, no send and no ranking. The database keeps only the hash of the key.
- Closed tables: the only way in is 3 reviewed functions (`registro`, `ingest`, `equipo`), limited to 30 sends per 10 min, 120 reads per hour and 60 registrations per hour per company.
- A company never sees another.

## Known limits

- Whoever knows an email can compute its hash. The hash keeps anyone from pulling the email list; it does not hide whether a given person takes part.
- The mod declares the domain: the database cannot check that the person controls that email. Whoever knows a registered domain can register a fake install and read that company's names and scores. The organization id used to be the barrier; now only the domain is.
- Mitigation: every send stores `origen` (`team` if the Claude organization is the company's, `personal` if it is another). Owners and admins list who joined with a personal origin through `x100_masters_origenes(key)`; review that list and revoke the key of anyone who does not belong. Personal-origin registrations have their own cap of 20 per hour per company.
- One domain in two companies: the company that also matches the organization wins; if none matches, there is no registration.
- The mod declares the role (owner or admin). The database has no way to check it against Anthropic.
