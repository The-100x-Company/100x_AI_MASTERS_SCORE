import { expect, test } from 'claude-code/testing'
import { b64u } from './cripto'
import { llaves, olvidaBitwarden } from './llaves'
import { personaOf } from './hash'

// Made-up keys. `/masters-llave` with no argument says the source; `100x` account and a client account.
const K = `k1.${b64u(new Uint8Array(32).fill(5))}`
const P = b64u(new Uint8Array(32).fill(9))
// A plain stand-in for the engine: only what `llaves` touches.
const monta = (email: string, bws: boolean, settings = false) => {
  const runs: string[][] = []
  const writes: string[] = []
  const marcas: Record<string, unknown>[] = []
  const no = async () => { throw new Error('no') }
  const $ = {
    plugin: { root: 'C:\\Users\\x\\.claude\\plugins\\x100-masters' },
    fs: {
      read: async (path: string) => { if (settings && /settings\.json$/.test(path) && !/remote/.test(path)) return JSON.stringify({ env: { X100_SCORE_KEY: K, X100_SCORE_PRIVATE: P } }); throw new Error('no file') },
      write: async (_path: string, content: string) => { writes.push(content) },
      exists: async () => false,
    },
    store: { set: async (_key: string, value: Record<string, unknown>) => { marcas.push(value) }, get: async (key: string) => key === 'llaveOrigen' ? marcas.at(-1) : ({ interna: /the100xco/.test(email), persona: personaOf(email) }) },
    session: { identity: async () => ({ email, organizationId: 'org-1' }) },
    settings: { read: async () => ({}) },
    env: { get: async () => undefined },
    process: { run: async (argv: string[]) => { runs.push([...argv]); if (!bws) return no(); return { exitCode: 0, stdout: JSON.stringify({ value: argv[3] === '273b9844-bebd-4f05-9447-b51200481ce2' ? P : K }), stderr: '' } } },
  }
  return { $: $ as never, runs, writes, marcas }
}
test('a 100x account reads both keys from Bitwarden once and writes neither', async () => {
  olvidaBitwarden()
  const h = monta('ana@the100xco.com', true)
  const k = await llaves(h.$)
  expect(k.origen).toBe('bitwarden')
  expect(k.privada100x).toEqual(new Uint8Array(32).fill(9))
  await llaves(h.$)
  expect(h.runs.length).toBe(2)
  // One mark, with the source and no value.
  expect(h.marcas.length).toBe(1)
  expect(h.marcas[0]).toMatchObject({ origen: 'bitwarden', empresa: true, privada: true })
  expect(JSON.stringify(h.marcas).includes(P)).toBe(false)
  expect(h.writes.length).toBe(0)
})
test('without bws the older sources answer', async () => {
  olvidaBitwarden()
  const h = monta('ana@the100xco.com', false, true)
  const k = await llaves(h.$)
  expect(k.origen).toBe('settings')
  expect(k.privada100x).toEqual(new Uint8Array(32).fill(9))
  // The claim of the settings fallback is written; the private key never is.
  expect(h.writes.some(text => text.includes(P))).toBe(false)
})
test('with the same keys still in settings.json, Bitwarden answers and the private key is not copied to disk', async () => {
  olvidaBitwarden()
  const h = monta('ana@the100xco.com', true, true)
  const k = await llaves(h.$)
  expect(k.origen).toBe('bitwarden')
  expect(k.privada100x).toEqual(new Uint8Array(32).fill(9))
  expect(h.writes.length).toBe(0)
})
test('a client account never runs bws', async () => {
  olvidaBitwarden()
  const h = monta('ana@cliente.com', true)
  expect((await llaves(h.$)).origen).toBe('ninguna')
  expect(h.runs.length).toBe(0)
  expect(h.marcas.length).toBe(0)
})
