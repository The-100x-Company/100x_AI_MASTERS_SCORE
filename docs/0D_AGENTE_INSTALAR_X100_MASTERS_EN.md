# Agent instructions: install «Tu Claude Score» (0.10)

> **Since 0.11, do only this:** run `claude plugin install x100-masters --marketplace https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/release/instala/marketplace.json`. Instead of `claude` use the executable in `CLAUDE_CODE_EXECPATH`, if it is set. Then ask the person to open a new session and type `/masters`: there an Owner creates the company and copies the team's line. Do not generate keys or files. What follows is for rotating a key.

Español: [0D_AGENTE_INSTALAR_X100_MASTERS.md](0D_AGENTE_INSTALAR_X100_MASTERS.md)

Claude Code follows these instructions when a person wants to install the mod from the public repository `The-100x-Company/100x_AI_MASTERS_SCORE` (branch `release`). There are two entry points, and both end here:

- **With the page.** The person answers the questions in `docs/site/score/index.html`, copies the prompt the page builds and pastes it. That prompt carries an «Already answered» section.
- **Without the page.** The person asks «install Tu Claude Score from The-100x-Company/100x_AI_MASTERS_SCORE». It carries no answers: you ask the same questions, one by one.

The plugin is called `x100-masters`; the visible product is called «Tu Claude Score» (formerly «AI Score»; the panel may still say «AI Score»).

## Question protocol (mandatory, before touching anything)

1. **Read first, without asking.** From `~/.claude.json` → `oauthAccount`: `organizationName`, `organizationRole` and `seatTier`; for account type and plan, whatever fields exist (`organizationType`, `billingType`, `userRateLimitTier`) [?: exact names vary between versions; with no organization the account is personal]. Do not write, install or run anything yet.
2. **Read the answers already given.** If the person pasted a prompt from the page, its «Already answered» lines answer questions 1 to 3. **Do not ask them again.** Ask only what is missing.
3. **Ask one by one** with the question module (`AskUserQuestion`): one call, one question. If the surface does not have it, ask the same question in text, with the same numbered options. The recommended option always first, with «(Recommended)» in its label. Never ask for a key in chat.
4. **Then run without further questions.** Permission prompts from Claude Code itself (run a command, write a file) are not your questions: the person approves them.

### Question 1 · Who is it for?

| Option | When it is offered | Description shown |
|---|---|---|
| **My whole organization** (Recommended) | The account is Team or Enterprise and `organizationRole` is `owner`, `primary_owner` or `admin` | Creates the organization key and deploys plugin and key to everyone through Managed settings. Nobody else installs anything. |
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

- **Writes:** which files it backs up and writes (per route) and that the new key is generated here and not shown.
- **Sends:** what reaches whom, according to answers 1 and 2 (everything, organization and scores, or scores only; prompts never leave).
- **Afterwards:** the notice every person sees once, and the commands `/masters-datos` and `/masters-pausa`.

Options: **Install** (Recommended) and **Cancel**. With «Cancel», write nothing and stop. Only with «Install» do you continue.

## Rules (apply to both routes)

- **A key is a secret.** Never show it in the final report and never copy it anywhere other than where the step says. The only exception is the local file of the Organization route, which exists for that.
- **The agent never asks for nor writes the key of an existing organization.** That key is pasted by the person, themselves, in the message box (`/masters-llave …`). Do not ask for it in chat, do not write it to any file, do not repeat it.
- Never show the person's email and do not send messages on their behalf.
- Always merge: do not delete any key that already exists in a JSON. Before writing a configuration file, back it up with the date in the name (`<file>.backup-YYYY-MM-DD`).
- Hidden PowerShell windows on Windows (`-WindowStyle Hidden`), except when the person must see something.
- **Do not install `git` nor any other program, and do not offer to.** Claude Code already needs it to run, so it exists. This installation only writes the configuration the steps describe.

---

## Route «My whole organization»

Inputs: the answer to question 2 (`<mode>` = `todo`, `organizacion` or `anonimo`). There are no domains and no list of people: **the organization is its key**. There is no approval from 100x: the organization is created at once.

### Step 1 · Generate the organization key

32 bytes from the system's random source, format `k1.<base64url>` (`k1` is the key id). If `~/.claude/remote-settings.json` already carries `env.X100_SCORE_KEY` (the organization already had one), this is a **rotation**: the id is the next one (`k2`, `k3`…) and the previous key goes to `env.X100_SCORE_KEY_PREV` in step 3. If the admin says they are replacing a lost key, use `k2` (or the next one) even if `remote-settings.json` carries none: never reuse an id. Say so in the report.

Windows PowerShell 5.1 (hidden window):

```powershell
$b = New-Object byte[] 32
$r = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$r.GetBytes($b); $r.Dispose()
$id = 'k1'   # k2, k3… in a rotation
$llave = "$id." + [Convert]::ToBase64String($b).TrimEnd('=').Replace('+','-').Replace('/','_')
```

macOS and Linux:

```bash
ID=k1   # k2, k3… in a rotation
LLAVE="$ID.$(openssl rand 32 | openssl base64 -A | tr '+/' '-_' | tr -d '=')"
```

Keep it in a variable of the command session. Do not print it on screen or in your reply. It must be 46 characters long (the id `k1.` plus 43).

### Step 2 · Back up

Copy, with the date in the name and in the same folder:

- `~/.claude/settings.json`;
- `~/.claude/remote-settings.json` (what claude.ai delivers today as Managed settings);
- the local managed settings if present: Windows `C:\Program Files\ClaudeCode\managed-settings.json`; macOS `/Library/Application Support/ClaudeCode/managed-settings.json`; Linux `/etc/claude-code/managed-settings.json`.

### Step 3 · Build the Managed settings JSON

Start from the content claude.ai already delivers (`~/.claude/remote-settings.json`) and merge these three things without deleting anything:

1. `extraKnownMarketplaces["ism-mods"]` = source `github`, repo `The-100x-Company/100x_AI_MASTERS_SCORE`, `ref` `release`, `autoUpdate: true`. Download https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/deploy/managed-settings.ism-mods.json and take those two keys from it; that file has no version and never changes.
2. `enabledPlugins["x100-masters@ism-mods"]` = `true`.
3. `env.X100_SCORE_KEY` = the key from step 1. In a rotation, `env.X100_SCORE_KEY_PREV` = the one that was there. If `env` already exists, keep its other variables.

Result (the real key appears only in the file of step 4):

```json
{
  "extraKnownMarketplaces": {
    "ism-mods": {
      "source": { "source": "github", "repo": "The-100x-Company/100x_AI_MASTERS_SCORE", "ref": "release" },
      "autoUpdate": true
    }
  },
  "enabledPlugins": { "x100-masters@ism-mods": true },
  "env": { "X100_SCORE_KEY": "<LLAVE>" }
}
```

Check it is valid JSON before continuing.

### Step 4 · Leave two texts ready in a local file

Write `~/.claude/ai-score-alta-<YYYY-MM-DD>.txt` with these two sections. It is the only file that holds the key: it is not in any synced folder or repo.

**Section 1 · JSON to paste into claude.ai.** The one from step 3, with the real key.

**Section 2 · The `/masters-llave` lines**, with the real key:

```text
/masters-llave <KEY> <mode>     (for the admin: creates the organization)
/masters-llave <KEY>            (for whoever did not receive the key through Managed settings)
```

With this sentence under it: «Paste the second line as is in Claude Code's message box, only if the ranking says the key is missing; everything else is automatic». The person decides to whom and over which channel they send it. The line is the organization's secret: private channel only.

### Step 5 · Create the organization

Run `/masters-llave <KEY> <mode>` in this account. The mod calls `x100_masters_alta_org` (only with owner, primary_owner or admin role): it creates the organization **active**, named after `organizationName` from `~/.claude.json`, with the `<mode>` decision from question 2. If the environment does not let you run the command, leave the line in the file of step 4 and ask the admin to paste it themselves. It answers «Llave k1 guardada para <organization>»; with «Llave no válida» say so and stop. Nobody at 100x approves anything.

### Step 6 · Ask the admin for two things

1. Save the key in their password manager **now**, before pasting the JSON. If it is lost, the data already sent stays unreadable forever (see «Recovering the key» in 0C).
2. Paste the JSON of section 1 in claude.ai › Organization settings › Claude Code › Managed settings › Manage › Update settings, and save. Do it yourself in the browser if one is connected; if not, hand over the JSON ready to paste. Then delete the file of step 4.

### Step 7 · Verify

claude.ai keeps and distributes the `env` of Managed settings (Team plan), but **delivery to each computer can take a while**: Claude Code asks for it at startup and every hour (https://code.claude.com/docs/en/server-managed-settings). Verified example: on a computer that only uses the desktop app it did not arrive after two restarts (about 15 min); it arrived when a `claude` terminal session was opened with `/login` of the organization's account, with no approval dialog. It has not been seen arriving by itself in the desktop app [?]. So:

- Ask them to restart Claude Code and read `~/.claude/remote-settings.json`. If it carries `env.X100_SCORE_KEY` (only check it exists and is 46 characters long; do not show it): done on this computer.
- If it does not, **it is not a failure**: say it that way: «it can take a while; if the ranking says the key is missing, paste the line». Do not write the key to `settings.json` or to any other file.
- `/masters-llave` with no argument says where that computer reads the key from (Managed settings, this computer, `settings.json` or none).

Close with question 3 if the answer was «Yes» (explanation of `/masters-enlazar`).

### Final report for «My whole organization» (at most 5 lines)

Answer to «What does 100x see?», whether the key is new or a rotation and its id, backups made, whether `remote-settings.json` carried the key or it still has to arrive, and what is left for the admin: save the key, paste the JSON and hand out the line. No key.

---

## Route «Only my account»

You get here through question 1, or directly if the account is a member or personal one. **There is no key to write.**

1. **Marketplace and plugin with the app's CLI.** Run:

   ```text
   claude plugin marketplace add The-100x-Company/100x_AI_MASTERS_SCORE#release
   claude plugin install x100-masters@ism-mods
   ```

   If the `claude` command does not exist or fails, merge into `~/.claude/settings.json` (with backup) the `extraKnownMarketplaces` and `enabledPlugins` keys of https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/deploy/managed-settings.ism-mods.json (without `env`) and say so.
2. **Reload.** Run `/reload-plugins` if you can; if not, ask them to restart Claude Code.
3. **What 100x sees.** With «Everything (organization, names and scores)» there is nothing to do (it is the default). With «Scores only, anonymous», ask them to type `/masters-datos 100x anonimo` (values from design §11), or run it yourself if the environment allows.
4. **An organization's key.** If their admin gave them a `/masters-llave …` line, the person pastes it, themselves, in a new session, and types `/clear` afterwards. **Do not ask for it in chat, do not type it yourself, do not save it in files.** Without that line the score is only theirs.
5. **Verify.** Ask them to type `/masters`: it must open the panel and show «Mi nivel».
6. **Another account.** With «Yes» in question 3, explain `/masters-enlazar` (question 3).

### Final report for «Only my account» (at most 4 lines)

Whether the CLI installed the plugin or the settings fallback was used, file changed and its backup (if any), and the «What does 100x see?» decision. No key.

---

## What leaves and what the person controls (tell the person in one line)

Prompts never leave. The summary and recommendations do not either. The mod reads up to 60 days of local Claude Code and Cowork conversations with the person's own Claude account, and the chat only if the person uses `/masters chat`. What leaves is sealed with the organization key; 100x sees everything (organization, names and scores), the organization and the scores, or scores only, according to question 2. Every person sees a notice once. `/masters-datos` shows the last send exactly as it left; `/masters-pausa` stops the sends.
