import { expect, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'
import { b64u, huellaOrg, parDeInstalacion, parseLlave } from './cripto'

// A company key made for the test: without one the mod registers nothing (0.7.0).
const KEY_TEXT = `k1.${b64u(new Uint8Array(32).fill(5))}`
const KEY = parseLlave(KEY_TEXT)!

// A personal plan outside the Team (other organization, no role, other license) still registers by its email domain.
type Body = { p_persona?: string; p_dominio?: string; p_organizacion?: string; p_clave_publica?: string }
const registration = async ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], account: Record<string, string>, identity: 'deny' | 'answer') => {
  let seen: (body: Body) => void = () => undefined
  const registered = new Promise<Body>(resolve => {
    seen = resolve
  })
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('fs.read', (_$, e) => (/\.claude\.json$/.test(e.path) ? { value: JSON.stringify({ oauthAccount: account }) } : /remote-settings\.json$/.test(e.path) ? { value: JSON.stringify({ env: { X100_SCORE_KEY: KEY_TEXT } }) } : { deny: 'no file' }))
  if (identity === 'deny') on('session.identity', () => ({ deny: 'guard' }))
  else on('session.identity', () => ({ value: { kind: 'claude.ai', email: account.emailAddress, organizationId: account.organizationUuid ?? '', isVerified: true } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('http.fetch', (_$, e) => {
    if (/x100_masters_registro2/.test(e.url)) seen(JSON.parse(String(e.init?.body ?? '{}')) as Body)

    return { deny: 'offline' }
  })
  await $.command.run({ command: 'masters', args: '' } as Parameters<typeof $.command.run>[0])

  // The registration is the call under test: the test ends (and fails by its time limit) if it never comes.
  return registered
}

test('a personal account in another organization registers with the domain of its email', async ($, on) => {
  const body = await registration($, on, { emailAddress: 'Ana.Ruiz@IsmoMotors.com', organizationUuid: 'personal-org', seatTier: 'pro' }, 'deny')
  expect(body?.p_dominio).toBe('ismomotors.com')
  expect(body?.p_organizacion).toBe('personal-org')
  expect(body?.p_persona).toMatch(/^[0-9a-f]{64}$/)
  // The install's public key derives from the company key and the person; the private half never leaves.
  expect(body?.p_clave_publica).toBe(b64u(parDeInstalacion(KEY, body?.p_persona ?? '').publica))
})

test('an account with no organization and no role registers too', async ($, on) => {
  const body = await registration($, on, { emailAddress: 'ana@ismomotors.com' }, 'deny')
  expect(body?.p_dominio).toBe('ismomotors.com')
  expect(body?.p_organizacion ?? '').toBe('')
})

test('the engine identity of a personal plan registers the same way', async ($, on) => {
  const body = await registration($, on, { emailAddress: 'ana@ismomotors.com', organizationUuid: 'personal-org' }, 'answer')
  expect(body?.p_dominio).toBe('ismomotors.com')
  expect(body?.p_organizacion).toBe('personal-org')
})

// 0.10 (D1): the registration goes first by the fingerprint of the key: no domain, no organization id, no email.
test('0.10: the first registration is by the fingerprint of the key and carries no domain nor organization', async ($, on) => {
  let first: Record<string, string> | null = null
  const done = new Promise<void>(resolve => {
    on('store.get', () => ({ value: undefined }))
    on('store.set', () => ({ value: undefined }))
    on('fs.read', (_$, e) => (/\.claude\.json$/.test(e.path) ? { value: JSON.stringify({ oauthAccount: { emailAddress: 'ana@ismomotors.com' } }) } : /remote-settings\.json$/.test(e.path) ? { value: JSON.stringify({ env: { X100_SCORE_KEY: KEY_TEXT } }) } : { deny: 'no file' }))
    on('session.identity', () => ({ deny: 'guard' }))
    on('ui.open', () => ({ value: { isPlaced: true } }))
    on('http.fetch', (_$, e) => {
      if (/x100_masters_registro3/.test(e.url) && first === null) {
        first = JSON.parse(String(e.init?.body ?? '{}')) as Record<string, string>
        resolve()
      }

      return { deny: 'offline' }
    })
  })
  await $.command.run({ command: 'masters', args: '' } as Parameters<typeof $.command.run>[0])
  await done
  const body = first as unknown as Record<string, string>
  expect(Object.keys(body).sort()).toEqual(['p_clave_publica', 'p_huella', 'p_persona', 'p_prueba'])
  expect(body.p_huella).toBe(huellaOrg(KEY))
  expect(body.p_huella).toMatch(/^[0-9a-f]{64}$/)
})
