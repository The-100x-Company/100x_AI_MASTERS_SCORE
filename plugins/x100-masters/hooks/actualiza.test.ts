import { expect, test } from 'claude-code/testing'
import { aAnunciar, actualizaMod, esMasNueva, porLinea, revisaVersion, seActualizaSola, VERSION_CADA } from './actualiza'
import type { VersionNueva } from './actualiza'
import { VERSION } from './version'

// 0.10.1: the notice of a new version for zip installs (claude.ai), owners and admins only.
const SYNCED = String.raw`C:\Users\ana\.claude\plugins\cache\synced\x100-masters\x`
const MARKET = String.raw`C:\Users\ana\.claude\plugins\cache\ism-mods\x100-masters\0.10.1`
const mayor = (v: string) => v.split('.').map((n, i) => (i === 2 ? Number(n) + 1 : n)).join('.')

test('esMasNueva compares x.y.z numerically and refuses anything else', () => {
  expect(esMasNueva('0.10.1', '0.10.0')).toBe(true)
  expect(esMasNueva('0.10.0', '0.9.9')).toBe(true)
  expect(esMasNueva('0.9.10', '0.10.0')).toBe(false)
  expect(esMasNueva('0.10.0', '0.10.0')).toBe(false)
  expect(esMasNueva('1.0', '0.10.0')).toBe(false)
  expect(esMasNueva('<script>', '0.10.0')).toBe(false)
})

test('only a zip install announces, only to owners and admins, only a newer version', () => {
  const estado: VersionNueva = { at: 1, ultima: mayor(VERSION) }
  expect(seActualizaSola(MARKET)).toBe(true)
  expect(seActualizaSola(SYNCED)).toBe(false)
  expect(aAnunciar(estado, SYNCED, true)).toBe(mayor(VERSION))
  expect(aAnunciar(estado, SYNCED, false)).toBe(null)
  expect(aAnunciar(estado, MARKET, true)).toBe(null)
  expect(aAnunciar({ at: 1, ultima: VERSION }, SYNCED, true)).toBe(null)
  expect(aAnunciar(undefined, SYNCED, true)).toBe(null)
})

const fake = (respuesta: { ok: boolean; text: string } | 'falla', root = SYNCED) => {
  const store = new Map<string, unknown>()
  let llamadas = 0
  const $ = {
    plugin: { root },
    store: { get: async (k: string) => store.get(k), set: async (k: string, v: unknown) => void store.set(k, v) },
    http: {
      fetch: async () => {
        llamadas++
        if (respuesta === 'falla') throw new Error('sin red')
        return respuesta
      },
    },
  }

  return { $: $ as never, store, llamadas: () => llamadas }
}

test('revisaVersion asks at most once a day and keeps what it knew when the answer is bad', async () => {
  const f = fake({ ok: true, text: JSON.stringify({ version: '9.9.9' }) })
  expect((await revisaVersion(f.$, 10 * VERSION_CADA)).ultima).toBe('9.9.9')
  await revisaVersion(f.$, 10 * VERSION_CADA + 1000)
  expect(f.llamadas()).toBe(1)
  const g = fake('falla')
  g.store.set('versionNueva', { at: 0, ultima: '9.9.8' })
  expect((await revisaVersion(g.$, 10 * VERSION_CADA)).ultima).toBe('9.9.8')
  const h = fake({ ok: true, text: '{"version":"no"}' })
  expect((await revisaVersion(h.$, 10 * VERSION_CADA)).ultima).toBe(null)
  const m = fake({ ok: true, text: JSON.stringify({ version: '9.9.9' }) }, MARKET)
  await revisaVersion(m.$, 10 * VERSION_CADA)
  expect(m.llamadas()).toBe(0)
})

// 0.11: an install made with the one line does not update itself: everyone hears of it and one press updates.
const LINEA = String.raw`C:\Users\ana\.claude\plugins\cache\ai-score\x100-masters\0.11.0`
test('a one-line install announces to everyone and updates with the Claude Code of the session', async () => {
  expect([porLinea(LINEA), porLinea(MARKET), porLinea(SYNCED)]).toEqual([true, false, false])
  expect(aAnunciar({ at: 1, ultima: mayor(VERSION) }, LINEA, false)).toBe(mayor(VERSION))
  const corridas: string[][] = []
  const con = (codigos: number[], exe?: string) => ({ env: { get: async () => exe }, process: { run: async (argv: string[]) => { corridas.push(argv); return { exitCode: codigos.shift() ?? 0, stdout: '', stderr: '' } } } }) as never
  expect(await actualizaMod(con([0, 0], 'C:/x/claude.exe'))).toBe(true)
  expect(corridas).toEqual([['C:/x/claude.exe', 'plugin', 'marketplace', 'update', 'ai-score'], ['C:/x/claude.exe', 'plugin', 'update', 'x100-masters@ai-score']])
  expect(await actualizaMod(con([1]))).toBe(false)
  expect(corridas.at(-1)?.[0]).toBe('claude')
  expect(corridas.length).toBe(3)
})
