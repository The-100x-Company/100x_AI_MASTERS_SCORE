// The first-run sweep: reads the person's local Claude transcripts of the last 60 days and rebuilds the
// daily counters the live hooks would have kept. Pure: the caller feeds it lines, file by file.
import { dayKey, emptyDay, isMemoryWrite, isSystemFile, mentionsFile, mentionsPlan, SPEC_TOOLS, isSpecFile, isAutomationCall } from './score'
import type { Usage } from './score'
import { cleanPromptText, clipPrompt } from './prompt-text'

export const SWEEP_DAYS = 60
const SAMPLE = 40

// One prompt and its moment: the talent X-ray weighs prompts outside working hours more.
export type Sample = { at: number; text: string }

// An artifact published or pinned as an app.
export const isArtifactPublish = (name: string, input: Record<string, unknown>) =>
  name === 'Artifact' && (input.action === undefined || input.action === 'publish' || input.action === 'pin') && (input.asset !== true)
// Work sent to run in the cloud or on a schedule, launched or managed from this computer: cloud sessions, routines, remote
// triggers and scheduled tasks (create, update, run). Listing or reading launches nothing. CronCreate and ScheduleWakeup are
// timers inside the session, not cloud work: they count under Automatización, not here.
const SCHEDULED_WRITES = new Set(['create_scheduled_task', 'update_scheduled_task', 'run_scheduled_task'])
export const isCloudLaunch = (name: string, input: Record<string, unknown>) =>
  (name === 'RemoteTrigger' && input.action !== 'list' && input.action !== 'get') ||
  name === 'mcp__ccd_session__move_to_cloud' ||
  (name === 'mcp__ccd_session__start_session' && input.target === 'cloud') ||
  (name.startsWith('mcp__scheduled-tasks__') && SCHEDULED_WRITES.has(name.slice('mcp__scheduled-tasks__'.length))) ||
  (name === 'Skill' && input.skill === 'schedule')
// A session born from a scheduled task opens with a «<scheduled-task name=… file=…>» block in its first prompt.
export const isScheduledRun = (text: string) => /^\s*<scheduled-task[\s>]/.test(text)

export type Sweep = {
  since: number
  usage: Usage
  times: Record<string, number[]>
  sessions: Set<string>
  messages: Set<string>
  samples: Record<string, Sample[]>
  // Remote Control: sessions with a «bridge-session» record (the highest sequence number seen) and the prompts each
  // session had per day. A session the phone or the web really drove has a sequence above 0.
  bridge: Record<string, number>
  prompted: Record<string, Record<string, number>>
}

export const newSweep = (now: number): Sweep => ({ since: now - SWEEP_DAYS * 86_400_000, usage: {}, times: {}, sessions: new Set(), messages: new Set(), samples: {}, bridge: {}, prompted: {} })

const day = (sweep: Sweep, ms: number) => {
  const key = dayKey(ms)
  sweep.usage[key] ??= emptyDay(ms)
  return sweep.usage[key]
}

const textOf = (content: unknown): string | undefined => {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return undefined
  if (content.some(block => (block as { type?: string }).type === 'tool_result')) return undefined
  return content
    .filter(block => (block as { type?: string }).type === 'text')
    .map(block => String((block as { text?: unknown }).text ?? ''))
    .join('\n')
}

// One transcript line. Cheap string checks first: most lines are tool output or request blobs.
export const scanLine = (sweep: Sweep, line: string) => {
  if (line.length > 3_000_000) return
  if (line.includes('"type":"bridge-session"')) {
    try {
      const record = JSON.parse(line) as { type?: string; sessionId?: unknown; lastSequenceNum?: unknown }
      if (record.type === 'bridge-session' && typeof record.sessionId === 'string') {
        const seq = typeof record.lastSequenceNum === 'number' ? record.lastSequenceNum : 0
        sweep.bridge[record.sessionId] = Math.max(sweep.bridge[record.sessionId] ?? 0, seq)
      }
    } catch {
      // A damaged line says nothing.
    }
    return
  }
  const isUser = line.includes('"type":"user"')
  const isAssistant = line.includes('"type":"assistant"')
  if (!isUser && !isAssistant) return
  let entry: Record<string, unknown>
  try {
    entry = JSON.parse(line) as Record<string, unknown>
  } catch {
    return
  }
  if (entry.isSidechain === true) return
  const ms = Date.parse(String(entry.timestamp ?? ''))
  if (!Number.isFinite(ms) || ms < sweep.since) return
  const message = (entry.message ?? {}) as Record<string, unknown>

  if (entry.type === 'user') {
    const text = textOf(message.content)
    if (text === undefined) return
    if (text.startsWith('[Request interrupted by user')) {
      day(sweep, ms).steer += 1
      return
    }
    const clean = cleanPromptText(text) // the person's words, without the app's system notices
    if (isScheduledRun(text)) {
      // A scheduled task started this session: once per session and day.
      const born = `${dayKey(ms)}|${String(entry.sessionId ?? '')}|scheduled`
      if (!sweep.sessions.has(born)) {
        sweep.sessions.add(born)
        day(sweep, ms).cloud = (day(sweep, ms).cloud ?? 0) + 1
      }
    }
    const origin = entry.origin as { kind?: string } | null | undefined
    if (origin?.kind !== 'human' || entry.isMeta === true) return
    const counters = day(sweep, ms)
    const key = dayKey(ms)
    counters.prompts += 1
    ;(sweep.times[key] ??= []).push(ms)
    const days = (sweep.prompted[String(entry.sessionId ?? '')] ??= {})
    days[key] = (days[key] ?? 0) + 1
    const session = `${key}|${String(entry.sessionId ?? '')}`
    if (!sweep.sessions.has(session)) {
      sweep.sessions.add(session)
      counters.sessions += 1
    }
    if (mentionsFile(clean)) counters.files += 1
    if (mentionsPlan(clean)) counters.plans += 1
    if (entry.entrypoint === 'claude-desktop') counters.desktop += 1
    if (clean.startsWith('/') || text.includes('<command-name>')) counters.commands = (counters.commands ?? 0) + 1
    const sample = (sweep.samples[key] ??= [])
    if (clean !== '' && sample.length < SAMPLE) sample.push({ at: ms, text: clipPrompt(clean) })
    return
  }

  const counters = day(sweep, ms)
  const id = String(message.id ?? '')
  const usage = message.usage as Record<string, number> | undefined
  if (usage !== undefined && id !== '' && !sweep.messages.has(id)) {
    sweep.messages.add(id)
    counters.tokens += (usage.input_tokens ?? 0) + (usage.output_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0)
  }
  if (!Array.isArray(message.content)) return
  for (const block of message.content as Record<string, unknown>[]) {
    if (block.type !== 'tool_use') continue
    const name = String(block.name ?? '')
    const input = (block.input ?? {}) as Record<string, unknown>
    const key = name.startsWith('mcp__') ? `mcp:${name.split('__')[1] ?? ''}` : name
    counters.tools[key] = (counters.tools[key] ?? 0) + 1
    if (SPEC_TOOLS.has(name) || (['Write', 'Edit'].includes(name) && isSpecFile(String(input.file_path ?? '')))) counters.plans += 1
    if (isAutomationCall(key, name, input)) counters.auto = (counters.auto ?? 0) + 1
    if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(name) && isSystemFile(String(input.file_path ?? input.notebook_path ?? ''))) counters.build = (counters.build ?? 0) + 1
    if (isArtifactPublish(name, input)) counters.artifacts = (counters.artifacts ?? 0) + 1
    if (isCloudLaunch(name, input)) counters.cloud = (counters.cloud ?? 0) + 1
    if (isMemoryWrite(name, input)) counters.memory = (counters.memory ?? 0) + 1
  }
}

// Turns the prompt times into first, last, gaps and quick replies, the way the live hook counts them.
export const finishSweep = (sweep: Sweep): Usage => {
  // Days with prompts in a session that Remote Control drove count as phone/web days.
  for (const [id, seq] of Object.entries(sweep.bridge)) {
    if (seq <= 0) continue
    for (const [key, prompts] of Object.entries(sweep.prompted[id] ?? {})) {
      const counters = sweep.usage[key]
      if (counters !== undefined) counters.mobile = (counters.mobile ?? 0) + prompts
    }
  }
  for (const [key, list] of Object.entries(sweep.times)) {
    const counters = sweep.usage[key]
    if (counters === undefined) continue
    const sorted = [...list].sort((a, b) => a - b)
    counters.first = sorted[0] ?? counters.first
    counters.last = sorted[sorted.length - 1] ?? counters.last
    counters.gaps = Math.max(0, sorted.length - 1)
    counters.quick = sorted.slice(1).filter((ms, i) => ms - (sorted[i] ?? ms) < 10 * 60_000).length
  }
  return Object.fromEntries(Object.entries(sweep.usage).filter(([, counters]) => counters.prompts > 0))
}

// Up to 10 prompts of a day, spread across it, for the day's reading.
export const pickPrompts = (sample: readonly Sample[], count = 10): Sample[] => {
  if (sample.length <= count) return [...sample]
  return Array.from({ length: count }, (_, i) => sample[Math.floor((i * sample.length) / count)] ?? { at: 0, text: '' })
}
