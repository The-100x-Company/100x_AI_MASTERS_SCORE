import { expect, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

// A personal plan outside the Team (other organization, no role, other license) still registers by its email domain.
type Body = { p_persona?: string; p_dominio?: string; p_organizacion?: string }
const registration = async ($: Parameters<TestBody>[0], on: Parameters<TestBody>[1], account: Record<string, string>, identity: 'deny' | 'answer') => {
  let seen: (body: Body) => void = () => undefined
  const registered = new Promise<Body>(resolve => {
    seen = resolve
  })
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('fs.read', (_$, e) => (/\.claude\.json$/.test(e.path) ? { value: JSON.stringify({ oauthAccount: account }) } : { deny: 'no file' }))
  if (identity === 'deny') on('session.identity', () => ({ deny: 'guard' }))
  else on('session.identity', () => ({ value: { kind: 'claude.ai', email: account.emailAddress, organizationId: account.organizationUuid ?? '', isVerified: true } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('http.fetch', (_$, e) => {
    if (/x100_masters_registro/.test(e.url)) seen(JSON.parse(String(e.init?.body ?? '{}')) as Body)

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
