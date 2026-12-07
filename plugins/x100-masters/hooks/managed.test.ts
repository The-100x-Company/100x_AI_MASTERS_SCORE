import { expect, test } from 'claude-code/testing'
import { b64u } from './cripto'
import { llavesDe, managedDe } from './llaves'

// 0.9.3: the organization key reaches the mod from the managed policy even when ~/.claude/remote-settings.json has no `env`.
const KEY = `k1.${b64u(new Uint8Array(32).fill(7))}`
const OTHER = `k1.${b64u(new Uint8Array(32).fill(9))}`
const env = (vars: Record<string, string>) => ({ env: vars })
const ORG = { org: 'org-a', interna: false }

test('the key from the managed policy is used when the file has no env', () => {
  const remote = managedDe(env({ X100_SCORE_KEY: KEY }), JSON.stringify({ enabledPlugins: {} }), {}, '')
  const ll = llavesDe(remote, '', {}, ORG)
  expect(ll.origen).toBe('managed')
  expect(ll.actual).not.toBe(null)
})

test('the policy wins over the file', () => {
  const remote = managedDe(env({ X100_SCORE_KEY: KEY }), env({ X100_SCORE_KEY: OTHER }), {}, '')
  expect(remote.env.X100_SCORE_KEY).toBe(KEY)
})

test('the process env counts as managed only when settings.json does not hold that value', () => {
  expect(managedDe({}, '', { X100_SCORE_KEY: KEY }, '').env.X100_SCORE_KEY).toBe(KEY)
  expect(managedDe({}, '', { X100_SCORE_KEY: KEY }, env({ X100_SCORE_KEY: KEY })).env.X100_SCORE_KEY).toBe(undefined)
})

test('nothing anywhere: no managed key', () => {
  const ll = llavesDe(managedDe({}, '', {}, ''), '', {}, ORG)
  expect(ll.origen).toBe('ninguna')
})
