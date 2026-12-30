import { expect, test } from 'claude-code/testing'
import { PRODUCTO, REFERENTES, RUBRICA_REVISADA, TECHO, VENCE_DIAS } from './vigencia'
import { HAIKU_SYSTEM, SONNET_SYSTEM } from './rubric'

test('both evaluators read what level 5 is today; the advice reads the current product', () => {
  for (const system of [HAIKU_SYSTEM, SONNET_SYSTEM]) expect(system).toContain(TECHO)
  expect(SONNET_SYSTEM).toContain(PRODUCTO)
})

test('no name of a reference person and no date enters a prompt: names bias the reading and a date breaks the cached prefix', () => {
  for (const system of [HAIKU_SYSTEM, SONNET_SYSTEM]) {
    for (const { quien } of REFERENTES.slice(0, 5)) expect(system.includes(quien.split(' ').pop() as string)).toBe(false)
    expect(/\b20\d\d-\d\d-\d\d\b/.test(system)).toBe(false)
  }
})

test('the review carries a real date and every reference its source', () => {
  expect(new Date(`${RUBRICA_REVISADA}T00:00:00Z`).toISOString().slice(0, 10)).toBe(RUBRICA_REVISADA)
  expect(VENCE_DIAS).toBeLessThanOrEqual(45)
  for (const item of REFERENTES) expect([item.quien, /^https:\/\//.test(item.fuente), /^\d{4}-\d{2}/.test(item.fecha)]).toEqual([item.quien, true, true])
})
