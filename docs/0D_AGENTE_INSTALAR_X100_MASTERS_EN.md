# Agent instructions: install «AI Score» (0.7.1)

Español: [0D_AGENTE_INSTALAR_X100_MASTERS.md](0D_AGENTE_INSTALAR_X100_MASTERS.md)

Claude Code follows these instructions when a person pastes the single prompt of the guide [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md). It is **the same prompt for everyone**: what changes is decided by the agent, with questions, according to the account of whoever pastes it. There are two kinds of installation:

- **Organization**: done by the Owner of the Claude organization. It creates the company key and deploys plugin and key to everyone through Managed settings.
- **Individual**: done by a personal account, a member without an owner role or a loose computer. It installs on that computer only and receives the key through the `/masters-llave …` line its admin gave it.

The plugin is called `x100-masters`; the visible product is called «AI Score».

## Question protocol (mandatory, before touching anything)

1. **Read first, without asking.** From `~/.claude.json` → `oauthAccount`: `emailAddress`, `organizationName`, `organizationUuid`, `organizationRole` and `seatTier`; for account type and plan, whatever fields exist (`organizationType`, `billingType`, `userRateLimitTier`) [?: exact names vary between versions; with no organization the account is personal]. Do not write, install or run anything yet.
2. **Ask with the question module** (`AskUserQuestion`). If the surface does not have it, ask the same questions in text, with the same numbered options. The recommended option always first, with «(Recommended)» in its label, according to what you read. One short question per topic; never ask for the key, nor for an email that is not on the individuals list, in chat.
3. **Then run without further questions.** Permission prompts from Claude Code itself (run a command, write a file) are not your questions: the person approves them.

### Question 1 · Installation type

| Option | When it is the recommended one | Description shown |
|---|---|---|
| **Organization** | The account is Team or Enterprise and `organizationRole` is `owner` or `primary_owner` | Deploys the plugin and the key to everyone in the company through Managed settings: nobody else installs anything. |
| **Individual** | The account is Pro, Max or personal, or a member without an owner role | Installs the plugin on this computer only. It needs the `/masters-llave …` line your admin gave you. |
| **I already have my company's key** | The person knows their company already deployed the key (through Managed settings or with the line) | Installs the plugin if missing and checks where this computer reads the key from. |

If they pick **Organization** and `organizationRole` is neither `owner` nor `primary_owner`, say so in one line («Managed settings can only be changed by an Owner») and ask again with Individual recommended. If they pick **Individual** or **I already have the key**, skip to «Individual» below.

### Question 2 · Company domains (Organization only)

Multi-select. First option: the domain of the account email (what follows `@`), marked as recommended. If the person mentioned more domains, offer them; the «Other» field lets them add the rest, comma-separated. A person joins the ranking if their email is on one of these domains.

### Question 3 · Accepted individuals (Organization only)

People **outside** those domains who must join the ranking: personal accounts (gmail, outlook) and consultants with another email. Multi-select; the first option is **«None for now»**; «Other» takes the emails, comma-separated. Suggest asking their team who uses Claude with a personal email, and tell them they can add them later (the registration message is regenerated). The emails are turned into hashes on this computer (step 4); they are never sent.

Questions 2 and 3 go in a single call of the question module; 1 goes before, because whether 2 and 3 exist depends on it.

### Final confirmation

One last question with the summary of what it will do (type, domains, number of individuals, files it will back up and write, that the new key is generated here and not shown). Options: «Install» (recommended) and «Change something». Only with «Install» do you continue.

## Rules (apply to both kinds)

- **A key is a secret.** Never show it in the final report and never copy it anywhere other than where the step says. The only exception is the local file of Organization, which exists for that.
- **The agent never asks for nor writes the key of an existing company.** That key is pasted by the person, themselves, in the message box (`/masters-llave …`). Do not ask for it in chat, do not write it to any file, do not repeat it.
- Never show the person's email and do not send messages on their behalf.
- Always merge: do not delete any key that already exists in a JSON. Before writing a configuration file, back it up with the date in the name (`<file>.backup-YYYY-MM-DD`).
- Hidden PowerShell windows on Windows (`-WindowStyle Hidden`), except when the person must see something.
- The mod needs `git` (it downloads the marketplace over HTTPS from GitHub; the repo is public). Run `git --version`. If it does not answer, say so in one line and install it without asking:
  - Windows: `winget install --id Git.Git -e --silent --accept-package-agreements --accept-source-agreements`, then open a new terminal or reload `PATH`.
  - macOS: `brew install git` if Homebrew exists; if not, `xcode-select --install` (that system window does need the person to click «Install»).
  - Linux: `sudo apt-get install -y git`, or the distribution's package manager.
  - If it fails, say so with the exact error and continue: the mod turns on once git exists.

---

## Organization

Inputs: the **domains** and the **accepted individuals** that came out of questions 2 and 3 (nothing else; they no longer come in the prompt). You only get here if the confirmation was «Install».

### Step 1 · Generate the company key

32 bytes from the system's random source, format `k1.<base64url>` (`k1` is the key id). If `~/.claude/remote-settings.json` already carries `env.X100_SCORE_KEY` (the company already had one), this is a **rotation**: the id is the next one (`k2`, `k3`…) and the previous key goes to `env.X100_SCORE_KEY_PREV` in step 3. If the admin says they are replacing a lost key, use `k2` (or the next one) even if `remote-settings.json` carries none: never reuse an id. Say so in the report.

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

Result (the real key appears only in the file of step 5):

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

### Step 4 · Hashes of the accepted individuals

Each email is converted on this very computer: lowercase it, strip the spaces, prepend `x100-masters:` and compute SHA-256 in lowercase hexadecimal. It is the same person code the mod uses; there is no other way to compute it. The emails neither leave this computer nor go into any file.

Windows PowerShell 5.1:

```powershell
$sha = [System.Security.Cryptography.SHA256]::Create()
$correo = 'persona@otro.com'   # one at a time
$bytes = [Text.Encoding]::UTF8.GetBytes('x100-masters:' + $correo.Trim().ToLower().Replace(' ',''))
($sha.ComputeHash($bytes) | ForEach-Object { $_.ToString('x2') }) -join ''
```

macOS and Linux:

```bash
correo='persona@otro.com'   # one at a time
printf '%s' "x100-masters:$(printf '%s' "$correo" | tr '[:upper:]' '[:lower:]' | tr -d '[:space:]')" | openssl dgst -sha256 | awk '{print $NF}'
```

If there are no accepted individuals, skip this step and leave the list empty.

### Step 4b · Key verifier (0.8)

The database hands a token only to whoever proves they hold the company key. For that, 100x keeps a **verifier**, computed on
this computer and sent in the registration message. **It is not the key** and opens nothing: it is
`hex(HKDF-SHA256(key, empty salt, info "x100-score/reg", 32 bytes))`. On a rotation, compute the one of the new key (100x keeps
both during the rotation).

Windows PowerShell 5.1:

```powershell
$llave = '<KEY>'   # k1.…
$b64 = $llave.Substring($llave.IndexOf('.') + 1).Replace('-', '+').Replace('_', '/')
while ($b64.Length % 4) { $b64 += '=' }
$k = [Convert]::FromBase64String($b64)
$prk = (New-Object System.Security.Cryptography.HMACSHA256 (,[byte[]]::new(32))).ComputeHash($k)
$info = [byte[]]([Text.Encoding]::ASCII.GetBytes('x100-score/reg') + [byte]1)
$ver = (New-Object System.Security.Cryptography.HMACSHA256 (,$prk)).ComputeHash($info)
($ver | ForEach-Object { $_.ToString('x2') }) -join ''
```

macOS and Linux:

```bash
llave='<KEY>'   # k1.…
b64=$(printf '%s' "${llave#*.}" | tr '_-' '/+'); while [ $(( ${#b64} % 4 )) -ne 0 ]; do b64="$b64="; done
prk=$(printf '%s' "$b64" | openssl base64 -d -A | openssl dgst -sha256 -mac HMAC -macopt hexkey:$(printf '0%.0s' $(seq 64)) | awk '{print $NF}')
printf 'x100-score/reg\001' | openssl dgst -sha256 -mac HMAC -macopt hexkey:"$prk" | awk '{print $NF}'
```

It is 64 hexadecimal characters. Avoid leaving the key in the shell history when you can (paste it into the variable and remove
the variable when done).

### Step 5 · Leave three texts ready in a local file

Write `~/.claude/ai-score-alta-<YYYY-MM-DD>.txt` with these three sections. It is the only file that holds the key: it is not in any synced folder or repo.

**Section 1 · JSON to paste into claude.ai.** The one from step 3, with the real key.

**Section 2 · Registration message for 100x.** It never carries the key or emails; it does carry the verifier of step 4b (not the key):

```text
Alta AI Score · Company: <organizationName> · Organization: <organizationUuid> ·
Domains: <Domains> · Accepted individuals (hash): <hash1, hash2 | none> ·
Verifier <key id, k1>: <64 hex from step 4b>
```

**Section 3 · The line for the team**, for whoever did not receive the key through Managed settings (personal account, another computer, a ranking that says the key is missing). A single line, with the real key:

```text
/masters-llave <KEY>
```

with this sentence under it: «Paste it as is in Claude Code's message box, only if the AI Score ranking says the key is missing; everything else is automatic». Do not send any of the three texts: the person decides to whom and over which channel. The line is the company's secret: private channel only.

### Step 6 · Ask the admin for three things

1. Save the key in their password manager **now**, before pasting the JSON. If it is lost, the data already sent stays unreadable forever (see «Recovering the key» in 0C).
2. Paste the JSON of section 1 in claude.ai › Organization settings › Claude Code › Managed settings › Manage › Update settings, and save. Do it yourself in the browser if one is connected; if not, hand over the JSON ready to paste.
3. Send the registration message (section 2) to 100x and keep the line (section 3) for whoever needs it. Then delete the file of step 5.

### Step 7 · Verify

claude.ai keeps and distributes the `env` of Managed settings (Team plan), but **delivery to each computer can take a while**: Claude Code asks for it at startup and every hour (https://code.claude.com/docs/en/server-managed-settings). Verified example: on a computer that only uses the desktop app it did not arrive after two restarts (about 15 min); it arrived when a `claude` terminal session was opened with `/login` of the organization's account, with no approval dialog. It has not been seen arriving by itself in the desktop app [?]. So:

- Ask them to restart Claude Code and read `~/.claude/remote-settings.json`. If it carries `env.X100_SCORE_KEY` (only check it exists and is 46 characters long; do not show it): done on this computer.
- If it does not, **it is not a failure**: say it that way: «it can take a while; if the ranking says the key is missing, paste the line». For this computer the person can open a `claude` terminal session with the organization's account, or paste the line of section 3 themselves. Do not write the key to `settings.json` or to any other file.
- `/masters-llave` with no argument says where that computer reads the key from (Managed settings, this computer, `settings.json` or none).

### Final report for Organization (at most 6 lines)

Domains, accepted individuals (count), whether it is a new key or a rotation and its id, backups made, whether `remote-settings.json` carried the key or it still has to arrive, git (it was there, installed or failed), and what is left for the admin: save the key, paste the JSON, send the registration message to 100x and hand out the line. No key.

---

## Individual

You get here with «Individual» or «I already have my company's key», after the confirmation. **There is no key to write: the person pastes it.**

1. **Git.** See «Rules».
2. **Marketplace and plugin with the app's CLI.** Run:

   ```text
   claude plugin marketplace add The-100x-Company/100x_AI_MASTERS_SCORE#release
   claude plugin install x100-masters@ism-mods
   ```

   If the `claude` command does not exist or fails, merge into `~/.claude/settings.json` (with backup) the `extraKnownMarketplaces` and `enabledPlugins` keys of https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/main/deploy/managed-settings.ism-mods.json (without `env`) and say so.
3. **Reload.** Run `/reload-plugins` if you can; if not, ask them to restart Claude Code.
4. **The person puts the key in.** Tell them, in a few lines: «Now paste in the message box the `/masters-llave …` line your admin gave you. Do it in a new session and type `/clear` afterwards: what you type in a session can stay in its history». **Do not ask for it in chat, do not type it yourself, do not save it in files.** If the person chose «I already have my company's key» and believes it is already deployed, ask them to type `/masters-llave` with nothing else: it answers where this computer reads the key from; if it says «Sin llave», they must paste the line.
5. **Verify.** Ask them to type `/masters`: it must open the AI Score panel and show «Mi nivel». After pasting the line, `/masters-llave` answers «Llave k1 guardada para <company>»; with «Esta cuenta no pertenece a una empresa registrada» they must tell their admin. Without the key the panel works but sends nothing; the team panel says so. A computer with accounts of two companies keeps one key per organization: each account uses its own company's.

### Final report for Individual (at most 4 lines)

Whether the CLI installed the plugin or the settings fallback was used, git, file changed and its backup (if any), and that the person still has to paste the `/masters-llave …` line (or that it is already there). No key.

---

## Privacy (tell the person in one line)

The mod never sends prompts. Everything it sends leaves encrypted with the company key: neither the database nor 100x can read names, scores or texts. Separately, 100x receives an anonymous copy (organization, pseudonym, score, categories, level per metric, real level, DNA and expertise level per business area); no name, email, summary, recommendations or consumption.

## Since 0.9.0: the key is no longer required to use AI Score

- **An Individual with no company or no key:** install the plugin and that is it. Do not ask for any key or paste `/masters-llave`. Tell them their score is only theirs, that 100x receives the anonymous copy and that, if their company has a ranking, they can paste their admin's `/masters-llave …` line later.
- **Organization:** the flow does not change (you make the key, build the JSON and the registration message). Also, if the admin pastes `/masters-llave <key>` in their account and their domain is not registered yet, the mod itself asks 100x to register it (pending until 100x approves it). Tell them everyone uses the personal score meanwhile.
