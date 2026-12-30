import { expect, test } from 'claude-code/testing'
import { CONSEJOS_DIA, TURNO_MS, faltaTurno, mezcla, parseNudges, pickNudge } from './nudge'

// 0.12 (Tomás): the band's message changes about every 20 minutes, from the messages the daily evaluation left written.
const list = (n: number, icon = '💡') => Array.from({ length: n }, (_, k) => ({ icon, text: `${icon}${k}` }))
const T0 = Math.floor(Date.parse('2026-12-30T15:00:00Z') / TURNO_MS) * TURNO_MS

test('the same message for 20 minutes, then the next one, and all of them before any repeats', () => {
  expect(TURNO_MS).toBe(20 * 60_000)
  const todos = list(CONSEJOS_DIA)
  expect(pickNudge(todos, T0)).toEqual(pickNudge(todos, T0 + TURNO_MS - 1))
  expect(pickNudge(todos, T0)).not.toEqual(pickNudge(todos, T0 + TURNO_MS))
  expect(new Set(Array.from({ length: CONSEJOS_DIA }, (_, k) => pickNudge(todos, T0 + k * TURNO_MS)?.text)).size).toBe(CONSEJOS_DIA)
  expect(pickNudge([], T0)).toBeNull()
  expect([faltaTurno(T0), faltaTurno(T0 + TURNO_MS - 1)]).toEqual([TURNO_MS, 1])
})

test('a celebration takes turns with the tips and hides none', () => {
  expect(mezcla(list(2, '🔥'), list(3)).map(n => n.text)).toEqual(['🔥0', '💡0', '🔥1', '💡1', '💡2'])
  expect(mezcla(list(2, '🔥'), []).length).toBe(2)
  expect(mezcla([], list(3)).length).toBe(3)
  expect(mezcla(list(4, '🔥'), list(1)).length).toBe(5)
})

test('the evaluation\'s messages are kept up to twelve', () => {
  expect(parseNudges(Array.from({ length: 20 }, (_, k) => ({ icono: '✅', texto: `m${k}` }))).length).toBe(12)
})
