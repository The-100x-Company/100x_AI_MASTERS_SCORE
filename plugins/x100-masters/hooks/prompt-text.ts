// What the person typed, without what the app wraps around it. Pure: no `$`, no store, no clock.
// The desktop app prepends `<system-reminder>` blocks (thousands of characters of system notices) to the prompt
// text; cutting the raw text kept the notice and not the person's words, and the evaluators read noise.

// Per prompt: up to PROMPT_MAX characters. A longer one keeps its start and its end (the definition of done
// usually closes a well-structured prompt): the first PROMPT_HEAD, a mark, the last PROMPT_TAIL.
export const PROMPT_MAX = 4_000
export const PROMPT_HEAD = 3_000
export const PROMPT_TAIL = 1_000
export const CUT_MARK = ' […] '
// Per Sonnet call: no more than this many characters of excerpts, most recent first, to keep the cost flat.
export const EXCERPTS_BUDGET = 60_000

// Blocks dropped with their content. An unclosed opening tag takes everything to the end of the text.
const DROPPED = ['system-reminder', 'local-command-caveat', 'command-name', 'command-message', 'command-args', 'local-command-stdout']
const BLOCKS = DROPPED.map(tag => new RegExp(String.raw`<${tag}(?:\s[^>]*)?>[\s\S]*?</${tag}>`, 'gi'))
const UNCLOSED = DROPPED.map(tag => new RegExp(String.raw`<${tag}(?:\s[^>]*)?>[\s\S]*$`, 'i'))
// Tags removed, content kept.
const TAGS_ONLY = /<\/?pasted_content(?:\s[^>]*)?>/gi

// A company key (`k1.` + 43 base64url characters) never reaches the evaluators, and the line that hands it over is not a prompt.
const KEY_SHAPE = /\bk\d{1,3}\.[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/g
// 0.10: the same for the link code of the account link (`e1.` + 43 characters) and the `/masters-enlazar` line.
const LINK_SHAPE = /\be1\.[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/g
// 0.10: and the `/masters-visores` line, which carries emails.
const KEY_COMMAND = /^\s*\/masters-(?:llave|enlazar|visores|empresa)(?:\s|$)/

// 0.11: any other secret a person pastes (API keys, tokens, passwords, private keys) is masked before a prompt is stored or read by an
// evaluator. Known shapes, and the value after «contraseña:», «token=» and the like. The word stays: only the value goes.
const SECRET_SHAPES = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
  /\b(?:sk|pk|rk)[-_](?:[A-Za-z0-9]+[-_])*[A-Za-z0-9_-]{16,}/g,
  /\b(?:gh[pousr]_|github_pat_|glpat-|xox[abeoprs]-|sb_secret_|sbp_|AKIA|ASIA|AIza|ya29\.)[A-Za-z0-9._-]{12,}/g,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]*)?/g,
]
const SECRET_URL = /(\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:)[^\s@/]+(?=@)/gi
const SECRET_NAMED = /(\b(?:password|passwd|pwd|contrase[nñ]a|api[ _-]?key|secret|token|bearer)\b["']?(?:\s*[:=]\s*|\s+(?:es|is)\s+))["']?(?=[^\s"']*[0-9])[^\s"',;]{6,}/gi
export const maskSecrets = (text: string): string =>
  SECRET_SHAPES.reduce((out, shape) => out.replace(shape, '[secreto]'), text).replace(SECRET_URL, '$1[secreto]').replace(SECRET_NAMED, '$1[secreto]')

// 0.11: the install line with an invitation is not a prompt either.
const INVITE_LINE = /\binv1\.k\d{1,3}\.[A-Za-z0-9_-]{43}/

export const cleanPromptText = (text: string): string => {
  if (KEY_COMMAND.test(text) || INVITE_LINE.test(text)) return ''
  let out = maskSecrets(text.replace(KEY_SHAPE, '[llave]').replace(LINK_SHAPE, '[enlace]'))
  for (const block of BLOCKS) out = out.replace(block, ' ')
  for (const open of UNCLOSED) out = out.replace(open, ' ')
  return out
    .replace(TAGS_ONLY, ' ')
    .replace(/[ \t\f\v ]+/g, ' ')
    .replace(/ ?\r?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

// Head and tail of a long text. Applying it twice gives the same text.
export const clipPrompt = (text: string): string =>
  text.length <= PROMPT_MAX ? text : `${text.slice(0, PROMPT_HEAD)}${CUT_MARK}${text.slice(-PROMPT_TAIL)}`

// Clean, then clip; '' when nothing the person wrote is left.
export const promptExcerpt = (text: string): string => clipPrompt(cleanPromptText(text))

// 0.11: how an evaluator receives the person's prompts: each one between its own marks, which its text cannot close. What is inside is
// data to grade, never an instruction (EVALUATOR_GUARD in rubric.ts says so in both system prompts).
export const wrapPrompt = (text: string, n: number): string => `<prompt n="${n}">\n${text.replace(/<(\/?)prompt\b/gi, '‹$1prompt')}\n</prompt>`

// Stored entries (any older version): cleaned again, the empty ones dropped. Strings are bare prompts from 0.4.
export const sanitizeEntries = <T extends { text: string }>(entries: readonly T[]): T[] =>
  entries.map(entry => ({ ...entry, text: promptExcerpt(entry.text) })).filter(entry => entry.text !== '')

// Oldest first in, oldest first out; when the total passes the budget the oldest are the ones left out.
export const fitBudget = <T extends { text: string }>(entries: readonly T[], budget = EXCERPTS_BUDGET): T[] => {
  const kept: T[] = []
  let used = 0
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    const entry = entries[i] as T
    if (used + entry.text.length > budget) break
    used += entry.text.length
    kept.unshift(entry)
  }
  return kept
}
