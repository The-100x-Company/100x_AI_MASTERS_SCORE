// Trabajo 5 (0.8.0): the local trace of phone (Remote Control) and cloud/scheduled work. Synthetic transcript lines only.
import { expect, test } from 'claude-code/testing'
import { finishSweep, isCloudLaunch, isScheduledRun, newSweep, scanLine } from './backfill'

const at = new Date().toISOString()
const prompt = (session: string, text = 'Hola') => JSON.stringify({ type: 'user', timestamp: at, sessionId: session, origin: { kind: 'human' }, message: { content: [{ type: 'text', text }] } })
const bridge = (session: string, seq: number) => JSON.stringify({ type: 'bridge-session', sessionId: session, bridgeSessionId: 'b-1', lastSequenceNum: seq })
const call = (name: string, input: Record<string, unknown>, session = 's') =>
  JSON.stringify({ type: 'assistant', timestamp: at, sessionId: session, message: { id: `m-${name}-${JSON.stringify(input)}`, content: [{ type: 'tool_use', name, input }] } })
const run = (...lines: string[]) => {
  const sweep = newSweep(Date.now())
  for (const line of lines) scanLine(sweep, line)
  const usage = finishSweep(sweep)
  return Object.values(usage)[0]
}

test('a session Remote Control drove (sequence above 0) makes its days phone days, in either line order', () => {
  expect(run(prompt('a'), prompt('a'), bridge('a', 12))?.mobile).toBe(2)
  expect(run(bridge('a', 3), prompt('a'))?.mobile).toBe(1)
  expect(run(bridge('a', 1), bridge('a', 40), prompt('a'))?.mobile).toBe(1)
})

test('negatives: a bridge record with no traffic, another session\'s bridge, or none do not count', () => {
  expect(run(prompt('a'), bridge('a', 0))?.mobile).toBeUndefined()
  expect(run(prompt('a'), bridge('other', 50))?.mobile).toBeUndefined()
  expect(run(prompt('a'))?.mobile).toBeUndefined()
  expect(run(prompt('a'), '{"type":"bridge-session", broken')?.mobile).toBeUndefined()
})

test('cloud launches seen in the transcript count once each', () => {
  expect(run(prompt('s'), call('RemoteTrigger', { action: 'create' }))?.cloud).toBe(1)
  expect(run(prompt('s'), call('RemoteTrigger', { action: 'run', trigger_id: 't' }))?.cloud).toBe(1)
  expect(run(prompt('s'), call('mcp__ccd_session__move_to_cloud', {}))?.cloud).toBe(1)
  expect(run(prompt('s'), call('mcp__ccd_session__start_session', { target: 'cloud', title: 't' }))?.cloud).toBe(1)
  expect(run(prompt('s'), call('Skill', { skill: 'schedule' }))?.cloud).toBe(1)
  for (const name of ['create_scheduled_task', 'update_scheduled_task', 'run_scheduled_task'])
    expect(run(prompt('s'), call(`mcp__scheduled-tasks__${name}`, { taskId: 'x' }))?.cloud).toBe(1)
  expect(run(prompt('s'), call('RemoteTrigger', { action: 'create' }), call('mcp__scheduled-tasks__run_scheduled_task', { taskId: 'x' }))?.cloud).toBe(2)
})

test('negatives: listing or reading, local sessions and in-session timers are not cloud work', () => {
  expect(run(prompt('s'), call('RemoteTrigger', { action: 'list' }))?.cloud).toBeUndefined()
  expect(run(prompt('s'), call('RemoteTrigger', { action: 'get', trigger_id: 't' }))?.cloud).toBeUndefined()
  expect(run(prompt('s'), call('mcp__scheduled-tasks__list_scheduled_tasks', {}))?.cloud).toBeUndefined()
  expect(run(prompt('s'), call('mcp__scheduled-tasks__list_task_runs', {}))?.cloud).toBeUndefined()
  expect(run(prompt('s'), call('mcp__scheduled-tasks__delete_scheduled_task', {}))?.cloud).toBeUndefined()
  expect(run(prompt('s'), call('mcp__ccd_session__start_session', { title: 't', initiation: 'offer' }))?.cloud).toBeUndefined()
  expect(run(prompt('s'), call('mcp__ccd_session__start_session', { target: 'local' }))?.cloud).toBeUndefined()
  expect(run(prompt('s'), call('CronCreate', { cron: '* * * * *' }))?.cloud).toBeUndefined()
  expect(run(prompt('s'), call('ScheduleWakeup', { delaySeconds: 60 }))?.cloud).toBeUndefined()
  expect(run(prompt('s'), call('Skill', { skill: 'loop' }))?.cloud).toBeUndefined()
})

test('a session born from a scheduled task counts once per session and day, even with several prompts', () => {
  const born = '<scheduled-task name="informe" file="x/SKILL.md">\nHaz el informe.'
  expect(isScheduledRun(born)).toBe(true)
  expect(isScheduledRun('  <scheduled-task name="a">')).toBe(true)
  expect(run(prompt('s', born))?.cloud).toBe(1)
  expect(run(prompt('s', born), prompt('s', 'Sigue'), prompt('s', born))?.cloud).toBe(1)
  expect(run(prompt('s', born), prompt('t', born))?.cloud).toBe(2)
})

test('negatives: a prompt that merely mentions a scheduled task is not a scheduled run', () => {
  expect(isScheduledRun('Crea un <scheduled-task> para el lunes')).toBe(false)
  expect(isScheduledRun('Dime qué tareas programadas tengo')).toBe(false)
  expect(run(prompt('s', 'Corre la tarea programada de hoy'))?.cloud).toBeUndefined()
})

test('the same cloud action seen live and in the sweep is one count: the sweep replaces the day', () => {
  // The caller (register.tsx) keeps the sweep\'s counters for the days it read and only the live phone count by max.
  const fromSweep = run(prompt('s'), call('RemoteTrigger', { action: 'create' }))
  const live = { cloud: 1, mobile: 0 }
  const merged = { ...fromSweep, mobile: Math.max(fromSweep?.mobile ?? 0, live.mobile) }
  expect(merged.cloud).toBe(1)
  expect(isCloudLaunch('RemoteTrigger', { action: 'create' })).toBe(true)
})
