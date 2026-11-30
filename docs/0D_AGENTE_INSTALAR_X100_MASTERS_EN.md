# Agent instructions: install «AI Score» (0.7.0)

Español: [0D_AGENTE_INSTALAR_X100_MASTERS.md](0D_AGENTE_INSTALAR_X100_MASTERS.md)

Claude Code follows these instructions when a person pastes one of the two short prompts of the guide [0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md](0C_INSTALAR_X100_MASTERS_OTRA_EMPRESA_EN.md). There are two paths:

- **Prompt B**: pasted by the admin of the Claude organization. Creates the company key and deploys through Managed settings.
- **Prompt A**: pasted by a personal account or a loose team that received the key. Installs on that computer only.

The plugin is called `x100-masters`; the visible product is called «AI Score».

## Rules (apply to A and B)

- **Zero questions.** Do not show menus or ask for decisions. Run the steps in order. At the end, report in a few lines what you did.
- **A key is a secret.** Never show it in the final report and never copy it anywhere other than where the step says. The only exception is the local file of B, which exists for that.
- Never show the person's email and do not send messages on their behalf.
- Always merge: do not delete any key that already exists in a JSON. Before writing a configuration file, back it up with the date in the name (`<file>.backup-YYYY-MM-DD`).
- Permission prompts from Claude Code itself (run a command, write a file) are not your decisions: if they appear, the person approves them.
- The mod needs `git` (it downloads the marketplace over HTTPS from GitHub; the repo is public). Run `git --version`. If it does not answer, say so in one line and install it without asking:
  - Windows: `winget install --id Git.Git -e --silent --accept-package-agreements --accept-source-agreements`, then open a new terminal or reload `PATH`.
  - macOS: `brew install git` if Homebrew exists; if not, `xcode-select --install` (that system window does need the person to click «Install»).
  - Linux: `sudo apt-get install -y git`, or the distribution's package manager.
  - If it fails, say so with the exact error and continue: the mod turns on once git exists.

---

## Prompt B · organization admin

Optional input in the prompt: **Accepted individuals** (emails of people outside the company domain who must join the ranking). If none, the list stays empty. **Domains** is optional too: if missing, use the domain of the account email (`oauthAccount.emailAddress` in `~/.claude.json`, the part after `@`).

If `organizationRole` in `~/.claude.json` is neither `owner` nor `primary_owner`, do none of what follows: tell the person B is for admins only and to ask their admin for Prompt A with the key.

### Step 1 · Generate the company key

32 bytes from the system random generator, format `k1.<base64url>` (`k1` is the key id; a rotation uses `k2`).

Windows PowerShell 5.1:

```powershell
$b = New-Object byte[] 32
$r = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$r.GetBytes($b); $r.Dispose()
$llave = 'k1.' + [Convert]::ToBase64String($b).TrimEnd('=').Replace('+','-').Replace('/','_')
```

macOS and Linux:

```bash
LLAVE="k1.$(openssl rand 32 | openssl base64 -A | tr '+/' '-_' | tr -d '=')"
```

Keep it in a variable of the command session. Do not print it on screen or in your answer. It must be 46 characters long (`k1.` plus 43).

### Step 2 · Back up

Copy, with the date in the name and in the same folder:

- `~/.claude/settings.json`;
- `~/.claude/remote-settings.json` (what claude.ai delivers today as Managed settings);
- the local managed settings if present: Windows `C:\Program Files\ClaudeCode\managed-settings.json`; macOS `/Library/Application Support/ClaudeCode/managed-settings.json`; Linux `/etc/claude-code/managed-settings.json`.

### Step 3 · Build the Managed settings JSON

Start from the content claude.ai already delivers (`~/.claude/remote-settings.json`) and merge these three things without deleting anything:

1. `extraKnownMarketplaces["ism-mods"]` = source `github`, repo `The-100x-Company/ISM_APP_CLAUDEMODS`, `ref` `release`, `autoUpdate: true`. Download https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/deploy/managed-settings.ism-mods.json and take those two keys from it; that file has no version and never changes.
2. `enabledPlugins["x100-masters@ism-mods"]` = `true`.
3. `env.X100_SCORE_KEY` = the key from step 1. If `env` already exists, keep its other variables.

Result (the real key appears only in the file of step 5):

```json
{
  "extraKnownMarketplaces": {
    "ism-mods": {
      "source": { "source": "github", "repo": "The-100x-Company/ISM_APP_CLAUDEMODS", "ref": "release" },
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

### Step 5 · Leave two texts ready in a local file

Write `~/.claude/ai-score-alta-<YYYY-MM-DD>.txt` with these two sections. It is the only file that holds the key: it is not in any synced folder or repo.

**Section 1 · Registration message for 100x.** It never carries the key or emails:

```text
Alta AI Score · Company: <organizationName> · Organization: <organizationUuid> ·
Domains: <Domains> · Accepted individuals (hash): <hash1, hash2 | none>
```

**Section 2 · Prompt A already filled in**, to forward over a private channel to personal accounts or loose teams:

```text
Install the mod «AI Score by The 100x Co». Follow the section «Prompt A» of:
https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/docs/0D_AGENTE_INSTALAR_X100_MASTERS_EN.md

Company key: <LLAVE>
```

(with the real key from step 1 instead of `<LLAVE>`). Do not send either text: the person decides to whom and over which channel.

### Step 6 · Ask the admin for two things

1. Save the key in their password manager **now**, before pasting the JSON. If it is lost, the data already sent stays unreadable forever (see 0C).
2. Paste the JSON of step 3 in claude.ai › Organization settings › Claude Code › Managed settings › Manage › Update settings, and save. Do it yourself in the browser if one is connected; if not, hand over the JSON ready to paste.

Then tell them to delete the file of step 5 once they have sent the registration message and Prompt A.

### Step 7 · Verify

Ask them to restart Claude Code. After the restart, read `~/.claude/remote-settings.json`:

- If it has `env.X100_SCORE_KEY` (only check that it exists and is 46 characters; do not show it): done, the mod sends encrypted.
- If it does not, claude.ai dropped the `env` key. On this computer fall back to mode A: write the key to `~/.claude/settings.json` → `env.X100_SCORE_KEY` as in Prompt A (steps 2 and 3), with a backup. Say it in the report: **the team deployment did not deliver the key and every computer needs Prompt A** (the file of step 5 already has it).

### Final report of B (6 lines max)

Domains, accepted individuals (count), backups made, whether `remote-settings.json` carried the key or it fell back to mode A, git (already there, installed or failed), and what is left for the admin: save the key, paste the JSON, send the registration message to 100x and forward Prompt A. No key.

---

## Prompt A · personal account or loose team

Required input in the prompt: **Company key** (format `k<n>.<43 characters>`). If missing or malformed, say so in one line and do nothing else.

1. **Git.** See «Rules».
2. **Key.** Back up `~/.claude/settings.json` with the date in the name (if it does not exist, create it with `{}`). Merge `env.X100_SCORE_KEY` with the received key, without touching the rest of `env` or the other keys. If a different key was already there, move it to `env.X100_SCORE_KEY_PREV` and say so.
3. **Marketplace and plugin with the app's CLI.** Run:

   ```text
   claude plugin marketplace add The-100x-Company/ISM_APP_CLAUDEMODS#release
   claude plugin install x100-masters@ism-mods
   ```

   If the `claude` command does not exist or fails, merge into `~/.claude/settings.json` the keys `extraKnownMarketplaces` and `enabledPlugins` of the file https://raw.githubusercontent.com/The-100x-Company/ISM_APP_CLAUDEMODS/main/deploy/managed-settings.ism-mods.json (without `env`; you already wrote that one) and say so.
4. **Verify.** Run `/reload-plugins` if you can; if not, ask them to restart Claude Code. Then ask them to type `/masters`: it must open the AI Score panel and show «Mi nivel». Without the key the panel works but sends nothing; the team pane says so.

### Final report of A (4 lines max)

File changed and its backup, whether the CLI installed the plugin or the settings fallback was used, git, and that they must restart. No key.

---

## Privacy (tell the person in one line)

The mod never sends prompts. Everything it sends leaves encrypted with the company key: neither the database nor 100x can read names, scores or texts. Separately, 100x receives an anonymous copy (organization, pseudonym, score, categories and level per metric); no name, summary, recommendations or consumption.
