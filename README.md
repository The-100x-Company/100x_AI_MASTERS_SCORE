# AI Score by The 100x Company

> **Este repositorio es público. No subas datos de ISMO, clientes ni llaves.**

**English** · [Español](README.es.md) · [Português](README.pt.md) · [Français](README.fr.md)

AI Score is a Claude Code mod that measures how well each person uses Claude and shows it as a score, a level and a map of strengths. Everything is calculated on the person's computer and sent encrypted with a key that belongs to their company; the prompts never leave.

It runs inside Claude Code (terminal and the **Code** tab of the desktop app). It does not touch the Chat tab, Cowork or claude.ai.

![My level: score, real level versus current level, talent DNA and Spiderweb charts](docs/img/ai-score-my-level.png)

![Team ranking with level filter, real level, current level, DNA and profile columns](docs/img/ai-score-ranking.png)

![The 100x view: organizations compared with anonymous data](docs/img/ai-score-100x-organizations.png)

## Open to anyone (since 0.9.0)

No key and no code needed to start: install the plugin and you get your own score. A company turns its ranking on by pasting one key (`/masters-llave`); 100x confirms each new company before its ranking opens. A person on their own sends only the anonymous copy for 100x. Details: [install guide](docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md).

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
- **Daily nudges** written by Sonnet about yesterday's work, aimed at the habits that move the score most.

## Privacy and encryption

- **Prompts never leave the computer.** Not their text, not single phrases. A Claude model through your own session reads excerpts to grade them, the same as any message you send to Claude. Nothing else receives them.
- **Everything that is sent is encrypted on the computer** with your company's key (XChaCha20-Poly1305). The server stores only ciphertext. Anyone with access to the database, 100x included, cannot read names, scores or texts. Only someone who holds the company key can open them.
- **Emails never leave.** The person is identified in the database by an HMAC computed with the company key: it cannot be reversed or recomputed from an email without that key. The domain is stored in the clear.
- **What stays in the clear:** company id, the person's HMAC identifier, tool (`claude-code`), dates, mod version and key id.
- **Key check at registration.** The database hands out an access token only to an install that proves it holds the company key (a proof computed from the key; the key itself is never sent). 100x loads a verifier of each company's key (not the key, it opens nothing). Until a company's verifier is loaded, nobody from that company can register.
- **One key per organization.** A computer with accounts from two companies encrypts each account with the key of its own organization, never the other one.
- **Anonymous copy for 100x, always on, declared at install time.** It is encrypted with 100x's public key, so only 100x opens it. It contains: organization name, a stable pseudonym per person, score, level, real level, talent DNA, expertise per area, and the date. It does not contain name, email, summary, recommendations or consumption. It exists to compare organizations, not people. It cannot be turned off.
- **The summary, the recommendations and the mod's own token consumption** travel in a separate envelope that the server hands only to people who declare an owner or admin role.

The full contract: [docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md](docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md) (Spanish).

## Install

One prompt, the same for everyone. Paste it into Claude Code; the agent reads the account and asks what it needs.

```text
Install the mod "AI Score by The 100x Co". Follow the instructions at:
https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md
```

**Organization** (an Owner of the Claude organization, once). Paste the prompt in Claude, answer a few questions (company domains, people outside those domains who should join). The agent creates the company key on that computer and prepares a JSON. The admin saves the key in a password manager, pastes the JSON in claude.ai under **Organization settings > Claude Code > Managed settings**, and sends 100x a registration message with the key's verifier (it is not the key) and no emails. After that every person in the company receives the mod by itself.

**Individual** (a personal account, a member without owner role). One line: paste the same prompt. The agent installs the plugin and you paste, yourself, the `/masters-llave …` line your admin gave you, in a new session, then type `/clear`. The agent never asks for the key in the chat and never writes it to a file.

Requirements: Claude Code 2.1.286 or later, and `git` (the agent installs it if missing).

Guides: [docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md](docs/0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md) (what each person does, key rotation, key recovery) and [docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md](docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md) (the agent's steps).

## Languages

In this version the mod speaks Spanish and English. It picks the language from the Claude language setting and the system, with Spanish as fallback. The panel, the portal, the band above the prompt and the nudges follow it. Portuguese and French: coming soon, no date. A person whose system is in another language sees the mod in Spanish.

## Known limits

- It measures Claude Code only: terminal and the Code tab of the desktop app.
- Mobile and cloud are seen only through local traces: days with sessions driven by Remote Control, and cloud sessions, routines and scheduled tasks launched or managed from this computer. What happens entirely outside the computer is not seen. When there is no trace the metric shows "not measured" and stays out of the average.
- The domain and the owner or admin role are declared by the mod; the database cannot check them against Anthropic. Someone who registers without the company key receives envelopes they cannot open.
- Whoever holds the company key reads everything of that company. Share it only through a private channel.
- The lists that 100x loads (accepted individuals, admins, linked profiles) use the plain SHA-256 of each email, so whoever knows an email can check whether it is on those lists. At each registration the server receives that plain hash only to look it up and does not store it. Everywhere else the person is the HMAC identifier.
- `claude --safe-mode` turns off every mod.

## FAQ

**Can my boss see my prompts?** No. Prompts never leave your computer. Your boss sees what everyone in the company ranking sees: score, levels, DNA and profile. Owners and admins also see the team charts and the detail of each person (including summary and recommendations).

**What if we lose the key?** The data already sent becomes unreadable for good, for the company and for 100x: there is no copy and no recovery at 100x. An Owner can read the key again in Managed settings. If it is gone everywhere, the admin creates a new key (`k2`), it is distributed as usual and each computer re-sends its local history. The history held on the server is lost. Details in the 0C guide, section "Recover the key".

**Does 100x see my company?** 100x sees the anonymous copy: organization name, a pseudonym per person, scores and levels. It cannot read names, emails, summaries, recommendations or consumption, and it cannot tell who is behind a pseudonym.

**Does it work with several accounts or organizations on one computer?** Yes. Each account uses the key of its own organization; they are never mixed. If one person has accounts in several companies, 100x can link them into a combined profile (more below). The ranking of each company then shows the combined result with a small icon.

**What does linking accounts involve?** Usage counters of those accounts are summed and the best text level is kept. For linked people, 100x also sees their activity counters, never prompts.

**How do I uninstall it?** Individual: `claude plugin uninstall x100-masters@ism-mods`, and delete `~/.claude/x100-score-keys.json` if you want to remove the saved key. Organization: an Owner removes the `x100-masters@ism-mods` entry (and `X100_SCORE_KEY`) from Managed settings; a plugin enabled by Managed settings cannot be disabled from the computer.

## Development

Use the CLI that ships with the desktop app (the terminal `claude` must be 2.1.286 or later):

```powershell
claude plugin validate .
claude plugin test plugins/x100-masters
python -I scripts/build.py --check
```

Publish a version: raise `version` in `plugins/<mod>/.claude-plugin/plugin.json`, commit on `main`, then run `.\scripts\0A_PUBLICAR.ps1 -Mod <mod>`. It checks, pushes `main`, moves `release` and tags `<mod>-v<version>`. Computers receive it in their next session or with `/reload-plugins`. Without a new version nobody updates. `release` is production: protect it in GitHub.

The Managed settings JSON carries no version and never changes: [deploy/managed-settings.ism-mods.json](deploy/managed-settings.ism-mods.json) is the generic one, and [100x](deploy/managed-settings.100x.json) and [ISMO](deploy/managed-settings.ismo.json) are ready to paste once the key is copied from Bitwarden.

<sub>Other mods in this repository</sub>

| <sub>Mod</sub> | <sub>What it does</sub> |
|---|---|
| <sub>`x100-org-badge`</sub> | <sub>Shows the ISMO label above the prompt and among the mode labels.</sub> |
| <sub>`x100-solo-resultado`</sub> | <sub>Four-part replies (steps, results, alerts, next actions) and the thread without steps. `/solo-resultado` turns it off per session.</sub> |
