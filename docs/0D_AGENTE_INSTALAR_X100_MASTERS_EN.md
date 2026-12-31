# Agent instructions: install «Tu AI Score by The 100x Co»

Español: [0D_AGENTE_INSTALAR_X100_MASTERS.md](0D_AGENTE_INSTALAR_X100_MASTERS.md)

Claude Code follows these instructions when a person wants to install the mod from the public repository `The-100x-Company/100x_AI_MASTERS_SCORE` (branch `release`). There are two entry points:

- **With the page.** The person answers in `docs/site/score/index.html` and pastes the prompt. That prompt carries «Already answered».
- **Without the page.** The person asks «install Tu AI Score from The-100x-Company/100x_AI_MASTERS_SCORE». You ask the questions.

The install is one line. Do not generate keys or files. No `git` is needed. Making a key by hand is only for rotating it (section «Rotate the key»).

**Before installing:** if `~/.claude/remote-settings.json` already enables `x100-masters`, do not install. The person already has the mod through Managed settings.

## Question protocol (mandatory, before touching anything)

1. **Read first, without asking.** From `~/.claude.json` → `oauthAccount`: `organizationName`, `organizationRole` and `seatTier`; for account type and plan, whatever fields exist (`organizationType`, `billingType`, `userRateLimitTier`) [?: exact names vary between versions; with no organization the account is personal]. Do not write, install or run anything yet.
2. **Read the answers already given.** If the person pasted a prompt from the page, its «Already answered» lines answer questions 1 to 3. **Do not ask them again.** Ask only what is missing.
3. **Ask one by one** with the question module (`AskUserQuestion`): one call, one question. If the surface does not have it, ask the same question in text, with the same numbered options. The recommended option always first, with «(Recommended)» in its label. Never ask for a key in chat.
4. **Then run without further questions.** Permission prompts from Claude Code itself (run a command, write a file) are not your questions: the person approves them.

### Question 1 · Who is it for?

| Option | When it is offered | Description shown |
|---|---|---|
| **My whole organization** (Recommended) | The account is Team or Enterprise and `organizationRole` is `owner`, `primary_owner` or `admin` | Creates the company. Each person joins with one line, or nobody pastes anything if the Owner uses Managed settings. |
| **Only my account** | Always | Installs the plugin on this computer only. It needs no key. |

- **Member account** (no owner, primary_owner or admin role) or **personal account** (Pro, Max, no organization): **do not ask question 1.** Go straight to «Only my account» and say so in one line.
- If the answer already given is «My whole organization» and the account lacks that role: say so in one line («Managed settings can only be changed by an Owner») and continue with «Only my account».
- If the role is `admin` and not `owner`: warn that pasting the JSON in claude.ai may need an Owner [?: not verified].

### Question 2 · What does 100x see?

| Option | What leaves toward 100x |
|---|---|
| **Everything (organization, names and scores)** (Recommended) | The organization, the name and the scores, with no summary or recommendations. |
| **Organization and scores** | The organization and the scores under a pseudonym (Usuario NN), no name. |
| **Scores only, anonymous** | Scores only: neither the organization nor the people. |

- **My whole organization:** the owner decides for everyone. The server keeps the decision with the organization. Say so in the description.
- **Only my account:** the person decides for themselves and can change it any time with `/masters-datos 100x <todo|anonimo>`. «Organization and scores» does not apply to a person on their own (it equals «Scores only, anonymous»): offer only the other two options.
- **Member whose organization already has a key** (`~/.claude/remote-settings.json` carries `env.X100_SCORE_KEY`): their owner already decided. Do not ask question 2 [?: confirm with 0.10 that the server applies the organization's decision to members].

### Question 2b · Does anyone else see the whole organization without being an owner? (optional, only «My whole organization»)

Options: **No** (Recommended) and **Yes: type the emails**.

With «Yes», tell the owner to run `/masters-visores email1 email2 …` themselves when the installation ends (at most 200; an empty list clears the viewers). The mod turns each email into an identifier bound to the organization key on that computer, and the emails never leave. **Do not ask for the emails in chat, do not save them in any file and do not run the command yourself.**

### Question 3 · Do you have another Claude account?

Options: **No** (Recommended) and **Yes, I want to add it**.

With «Yes», explain in a few lines, running nothing: in one account type `/masters-enlazar` and it shows a code; in the other account paste `/masters-enlazar <code>`. At most 2 accounts. The combined score shows by default; `/masters-enlazar oculto` hides it in that organization and `/masters-enlazar salir` unlinks. The person does this once the installation ends. **The code never goes to chat or to any file.**

### Question 4 · Confirm

One last question with a 3-line summary:

- **Writes:** installs the plugin on this computer.
- **Sends:** what reaches whom, according to answers 1 and 2. Prompts are never sent.
- **Afterwards:** the notice every person sees once, and the commands `/masters-datos` and `/masters-pausa`.

Options: **Install** (Recommended) and **Cancel**. With «Cancel», write nothing and stop. Only with «Install» do you continue.

## Rules

- **A key is a secret.** Never show it and never ask for it in chat. Never write it to a file, except as «Rotate the key» says.
- Never show the person's email and do not send messages on their behalf.
- Always merge: do not delete settings that already exist. Before writing a configuration file, back it up with the date in the name.
- **Do not install `git` nor any other program, and do not offer to.**

## Install (both routes)

Needs Claude Code 2.1.275 or later. Run:

```text
claude plugin install x100-masters --marketplace https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/release/instala/marketplace.json
```

Instead of `claude` use the executable in `CLAUDE_CODE_EXECPATH`, if it is set. Then ask the person to open a new session and type `/masters`. The notice «1 userConfig option not yet set» can be ignored.

## Route «My whole organization»

1. **Create the company with the «What does 100x see?» answer.** The Owner or Admin types `/masters-empresa <todo|organizacion|anonimo>` (or chooses in the `/masters` panel). With a free email, add the company name. The mod makes the key on their computer and copies the team's line.
2. **Keep the key.** Ask the Owner to save the line in their password manager. The line carries the company key.
3. **Hand it out.** Each person pastes the line. Send it over a private channel only. It stays in the history of the conversation where it is pasted: each person deletes that conversation afterwards.
4. **With nobody pasting anything** (optional, Team or Enterprise). `/masters-empresa managed` copies the JSON. The Owner adds it in Organization settings › Claude Code › Managed settings. It does not delete what is there. Whoever already has the mod this way does not paste the line.
5. **Viewers and another account.** With «Yes» in 2b or 3, explain `/masters-visores` or `/masters-enlazar`.

Final report (at most 4 lines): what was installed, the «What does 100x see?» answer and what is left for the Owner. No key.

## Route «Only my account»

1. **What 100x sees.** With «Everything» there is nothing to do. With «Scores only, anonymous», ask them to type `/masters-datos 100x anonimo` after installing.
2. **A company line.** If their admin gave them a team line or `/masters-llave …`, the person pastes it in a new session. Then they delete that conversation. Do not ask for it and do not type it. Without that line the score is only theirs.
3. **Verify.** `/masters` opens the panel and shows «Mi nivel».
4. **Another account.** With «Yes» in question 3, explain `/masters-enlazar`.

Final report (at most 3 lines): what was installed and the «What does 100x see?» decision. No key.

## Rotate the key (only organizations with Managed settings)

> Not verified with a real company on 0.11 or later: the server must know the fingerprint of the new key. Try one computer before you share it.

1. Make the new key: 32 random bytes, format `k2.<base64url>` (the next id; never reuse one). It is 46 characters long. Do not print it.

   Windows PowerShell 5.1:

   ```powershell
   $b = New-Object byte[] 32
   $r = [System.Security.Cryptography.RandomNumberGenerator]::Create()
   $r.GetBytes($b); $r.Dispose()
   $llave = 'k2.' + [Convert]::ToBase64String($b).TrimEnd('=').Replace('+','-').Replace('/','_')
   ```

   macOS and Linux:

   ```bash
   LLAVE="k2.$(openssl rand 32 | openssl base64 -A | tr '+/' '-_' | tr -d '=')"
   ```

2. Back up `~/.claude/settings.json` and `~/.claude/remote-settings.json`.
3. Start from the JSON claude.ai already delivers. Put the new key in `env.X100_SCORE_KEY` and the previous one in `env.X100_SCORE_KEY_PREV`. Delete nothing else.
4. The Owner saves the new key in their password manager and pastes the JSON in Managed settings.
5. Verify with `/masters-llave` with no argument: it says where it reads the key from and its id. Delivery to each computer can take a while ([documentation](https://code.claude.com/docs/en/server-managed-settings)).

## What leaves and what the person controls (tell the person in one line)

Prompts are never sent. The summary and the advice do not go to the server. The mod reads Claude Code and Cowork on the computer, and the chat only with `/masters chat`. What goes to the server is encrypted. 100x gets its copy according to question 2. Once a day the person's own page is published as a private artifact on claude.ai (`/masters artefacto no` turns it off). `/masters-datos` shows the last send; `/masters-pausa` stops the sends.
