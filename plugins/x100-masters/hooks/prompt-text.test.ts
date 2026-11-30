import { expect, test } from 'claude-code/testing'
import { newSweep, finishSweep, scanLine } from './backfill'
import { CUT_MARK, EXCERPTS_BUDGET, PROMPT_HEAD, PROMPT_MAX, PROMPT_TAIL, cleanPromptText, clipPrompt, fitBudget, promptExcerpt, sanitizeEntries } from './prompt-text'

const reminder = (n: number) => `<system-reminder>\n${'aviso del sistema '.repeat(n)}\n</system-reminder>`

test('system notices are dropped and what the person wrote stays', () => {
  const raw = `${reminder(400)}\n${reminder(5)}\nArma el informe de ventas con criterio de terminado claro.`
  expect(cleanPromptText(raw)).toBe('Arma el informe de ventas con criterio de terminado claro.')
  expect(cleanPromptText(`Hola\n${reminder(3)}\nmundo`)).toBe('Hola\n\nmundo')
})

test('an unclosed system notice at the end is dropped too', () => {
  expect(cleanPromptText('Revisa esto <system-reminder>\nse corto aqui y no cierra')).toBe('Revisa esto')
  expect(cleanPromptText('<system-reminder>solo aviso')).toBe('')
})

test('command wrappers are dropped; pasted_content loses its tags and keeps its content', () => {
  const raw = '<local-command-caveat>Caveat: ...</local-command-caveat><command-name>/clear</command-name><command-message>clear</command-message><command-args></command-args><local-command-stdout>ok</local-command-stdout>'
  expect(cleanPromptText(raw)).toBe('')
  expect(cleanPromptText('mira <pasted_content id="1" lines="3">linea uno\nlinea dos</pasted_content> gracias')).toBe('mira linea uno\nlinea dos gracias')
})

test('extra spaces and blank lines collapse', () => {
  expect(cleanPromptText('  uno   dos \t tres  \n\n\n\n cuatro  ')).toBe('uno dos tres\n\ncuatro')
  expect(cleanPromptText('')).toBe('')
})

test('a text up to 4.000 characters is kept whole', () => {
  const text = 'x'.repeat(PROMPT_MAX)
  expect(clipPrompt(text)).toBe(text)
})

test('a longer text keeps its first 3.000 and last 1.000 characters around the mark', () => {
  const text = `${'a'.repeat(3_500)}${'b'.repeat(3_000)}${'z'.repeat(1_000)}`
  const out = clipPrompt(text)
  expect(out).toBe(`${text.slice(0, PROMPT_HEAD)}${CUT_MARK}${'z'.repeat(PROMPT_TAIL)}`)
  expect(out.startsWith('a'.repeat(PROMPT_HEAD))).toBe(true)
  expect(out.endsWith('z'.repeat(PROMPT_TAIL))).toBe(true)
  expect(out.includes(' […] ')).toBe(true)
  expect(clipPrompt(out)).toBe(out) // idempotent
})

test('promptExcerpt cleans before it clips: a huge notice does not push the words out', () => {
  const out = promptExcerpt(`${reminder(2_000)}\nDefinicion de terminado: todo en verde.`)
  expect(out).toBe('Definicion de terminado: todo en verde.')
  expect(promptExcerpt(reminder(50))).toBe('')
})

test('stored entries are cleaned again and the empty ones are dropped', () => {
  const stored = [
    { at: 1, text: '<system-reminder>\nse corto en 500 car' },
    { at: 2, text: `${reminder(3)} Hazlo en Bitrix24` },
    { at: 3, text: 'Texto limpio' },
  ]
  expect(sanitizeEntries(stored)).toEqual([{ at: 2, text: 'Hazlo en Bitrix24' }, { at: 3, text: 'Texto limpio' }])
})

test('the budget keeps the most recent excerpts and leaves out the oldest', () => {
  const entries = Array.from({ length: 30 }, (_, i) => ({ at: i, text: String(i % 10).repeat(PROMPT_MAX) }))
  const kept = fitBudget(entries)
  expect(kept.reduce((sum, entry) => sum + entry.text.length, 0)).toBeLessThanOrEqual(EXCERPTS_BUDGET)
  expect(kept.length).toBe(Math.floor(EXCERPTS_BUDGET / PROMPT_MAX))
  expect(kept[kept.length - 1]?.at).toBe(29)
  expect(kept[0]?.at).toBe(30 - kept.length)
  expect(fitBudget([{ at: 1, text: 'corto' }])).toEqual([{ at: 1, text: 'corto' }])
})

test('the sweep samples the person\'s words, not the system notices, and counts a prompt with nothing else', () => {
  const sweep = newSweep(Date.now())
  const at = new Date().toISOString()
  const line = (text: string) => JSON.stringify({ type: 'user', timestamp: at, sessionId: 's', origin: { kind: 'human' }, message: { content: [{ type: 'text', text }] } })
  scanLine(sweep, line(`${reminder(1_000)}\nRevisa el archivo datos/ventas.xlsx y dame el criterio de terminado.`))
  scanLine(sweep, line(reminder(10)))
  const usage = finishSweep(sweep)
  const key = Object.keys(usage)[0] as string
  expect(usage[key]?.prompts).toBe(2)
  expect(sweep.samples[key]).toEqual([{ at: expect.any(Number), text: 'Revisa el archivo datos/ventas.xlsx y dame el criterio de terminado.' }])
})
