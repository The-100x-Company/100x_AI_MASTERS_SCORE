import { expect, test } from 'claude-code/testing'
import type { EngineInterface } from 'claude-code'
import { celebrations, instruccionConsejos, instruccionDiaria, ruleTips } from './nudge'
import { conIdioma, fijaIdioma, idiomaActual, t } from './i18n'
import { leeIdioma } from './i18n/deteccion'
import { nivelEtiqueta } from './i18n/nivel'
import { SCALE_VERSION, buildProfile, dayKey, emptyDay } from './score'
import { PANE_TABS } from './register'

// 0.8.0 (trabajo 2): the band, the nudges, the commands and the model's closing line speak the person's language.
const BAND = {
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 120, scroll: { offset: 0, bodyRows: 9 }, view: {} },
} as const

// Anything that is plainly Spanish: accents, inverted marks and the words the nudges start with.
const SPANISH = /[áéíóúñ¿¡]|Subiste|Racha|Estrenaste|Eres crack|Antes de pedir|Pide evidencia|Guarda en memoria|Programa una|Manda una|Prueba manejar|Lista los|Sé preciso|Nunca has/

const DAY = 86_400_000

const fixture = () => {
  const now = Date.now()
  const usage: Record<string, ReturnType<typeof emptyDay>> = {}
  for (let back = 0; back < 3; back++) usage[dayKey(now - back * DAY)] = { ...emptyDay(now), prompts: 3, tools: back === 0 ? { Skill: 1 } : {} }
  const profile = buildProfile('', {}, {}, {}, [], '', now, {})
  const log = { [dayKey(now - DAY)]: { real: -3, actual: -3, escala: SCALE_VERSION } }

  return { now, usage, profile, log }
}

test('the nudges come out in English, with no Spanish left, and in Spanish as before', () => {
  const { now, usage, profile, log } = fixture()
  const list = () => [...celebrations(profile, usage, log, null, null, now), ...ruleTips(profile)].map(item => item.text)
  const english = conIdioma('en', list)
  expect(english.length).toBeGreaterThan(5)
  for (const text of english) expect(text).not.toMatch(SPANISH)
  expect(english).toContain('You gained 3 points on your AI Score')
  expect(english).toContain('3-day streak with Claude')
  expect(english).toContain('You tried a skill for the first time')
  const spanish = conIdioma('es', list)
  expect(spanish).toContain('Subiste 3 puntos en tu AI Score')
  expect(spanish).toContain('Racha de 3 días seguidos con Claude')
  expect(spanish).toContain('Estrenaste una skill')
  expect(spanish).toContain('Antes de pedir, di cómo se ve «terminado»: 3 criterios que Claude pueda probar')
})

test('the level label, the tabs and the closing line for the model follow the language', () => {
  expect(conIdioma('en', () => nivelEtiqueta(75))).toMatch(/^Level 8 · \S/)
  expect(conIdioma('es', () => nivelEtiqueta(75))).toMatch(/^Nivel 8 · \S/)
  expect(conIdioma('en', () => nivelEtiqueta(null))).toBe('–')
  expect(conIdioma('en', () => PANE_TABS.map(tab => tab.label))).toEqual(['My level', '100x'])
  expect(conIdioma('es', () => PANE_TABS.map(tab => tab.label))).toEqual(['Mi nivel', '100x'])
  // The prompts stay in Spanish; only the closing line names the language of what the person reads.
  expect(conIdioma('en', instruccionDiaria)).toBe('Escribe el resumen, las recomendaciones y los empujones en English.')
  expect(conIdioma('en', instruccionConsejos)).toBe('Escribe los consejos en English.')
  expect(conIdioma('es', instruccionDiaria)).toBe('Escribe el resumen, las recomendaciones y los empujones en español.')
})

test('with Claude Code set to English, the band and /masters-llave answer in English', async ($, on) => {
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('fs.read', (_$, e) => (/[\\/]settings\.json$/.test(e.path) ? { value: JSON.stringify({ language: 'english' }) } : { deny: 'no file' }))
  on('session.identity', () => ({ value: { kind: 'claude.ai', email: 'ana@ismomotors.com', organizationId: 'org', isVerified: true } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  try {
    const band = await $.ui.mount({ plugin: 'x100-masters', surface: 'desktop', ...BAND })
    expect(await band.find({ type: 'Text', text: 'My AI Score ↗' })).toBeDefined()
    expect(await band.find({ type: 'Text', text: 'Mi AI Score ↗' })).toBeUndefined()
    await band.unmount()
    const key = await $.command.run({ command: 'masters-llave', args: '' } as Parameters<typeof $.command.run>[0])
    expect(key.text).toBe(t('en').panel.llave.origenNinguna)
    expect(key.text ?? '').not.toMatch(SPANISH)
    const bad = await $.command.run({ command: 'masters-llave', args: 'hola' } as Parameters<typeof $.command.run>[0])
    expect(bad.text).toBe('Invalid key')
    const ran = await $.command.run({ command: 'masters', args: '' } as Parameters<typeof $.command.run>[0])
    expect(ran.text).toBe('Your AI Score opened.')
  } finally {
    fijaIdioma('es')
  }
})

test('leeIdioma picks the language from the `language` setting of ~/.claude/settings.json', async () => {
  const fake = (settings: string | null, env: Record<string, string> = {}) =>
    ({
      plugin: { root: 'C:\\Users\\ana\\.claude\\plugins\\x100-masters' },
      fs: { read: async () => (settings === null ? Promise.reject(new Error('no file')) : settings) },
      env: { get: async (name: string) => env[name] },
    }) as unknown as EngineInterface
  try {
    expect(await leeIdioma(fake(JSON.stringify({ language: 'english' })))).toBe('en')
    expect(idiomaActual()).toBe('en')
    expect(await leeIdioma(fake(JSON.stringify({ language: 'Spanish' }), { LANG: 'en_US.UTF-8' }))).toBe('es')
    expect(await leeIdioma(fake(JSON.stringify({ language: 'en-GB' }), { LANG: 'es_MX.UTF-8' }))).toBe('en')
    // A language the mod does not carry falls to Spanish; with no setting the system's variables decide.
    expect(await leeIdioma(fake(JSON.stringify({ language: 'japanese' }), { LANG: 'en_US.UTF-8' }))).toBe('es')
    expect(await leeIdioma(fake(null, { LANG: 'en_US.UTF-8' }))).toBe('en')
    expect(await leeIdioma(fake('{', { LC_ALL: 'es_CO.UTF-8', LANG: 'en_US.UTF-8' }))).toBe('es')
  } finally {
    fijaIdioma('es')
  }
})
