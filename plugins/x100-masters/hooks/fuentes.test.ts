import { expect, test } from 'claude-code/testing'
import { finishSweep, newSweep } from './backfill'
import { archivosCowork, comoCode, correosDe, exportacionDe, leeConversacion, leeCowork, listaFuentes, separador } from './fuentes'
import { buildProfile, dayKey, emptyDay } from './score'
import type { Usage } from './score'
import { CATEGORIES } from './rubric'

// 0.12: Cowork and the chat add to the score; they never lower it.
const NOW = Date.parse('2026-12-30T18:00:00Z')
const DAY = 86_400_000
const iso = (back: number, min = 0) => new Date(NOW - back * DAY + min * 60_000).toISOString()

test('Cowork: a record of the person counts, whoever dates it; a tool, a subagent and a system notice do not', () => {
  const s = newSweep(NOW)
  leeCowork(s, JSON.stringify({ type: 'user', timestamp: iso(1), sessionId: 'a', uuid: 'u1', message: { content: 'arma el reporte de ventas con estos criterios' } }))
  // The audit log dates its records with its own field and names the session its own way.
  leeCowork(s, JSON.stringify({ type: 'user', _audit_timestamp: iso(1, 5), session_id: 'a', uuid: 'u2', message: { content: 'ahora en Excel' } }))
  leeCowork(s, JSON.stringify({ type: 'user', timestamp: iso(1), sessionId: 'a', uuid: 'u3', parent_tool_use_id: 't1', message: { content: 'busca esto' } }))
  leeCowork(s, JSON.stringify({ type: 'user', timestamp: iso(1), sessionId: 'a', uuid: 'u4', isSynthetic: true, message: { content: 'aviso del sistema' } }))
  leeCowork(s, JSON.stringify({ type: 'user', timestamp: iso(1), sessionId: 'a', uuid: 'u5', message: { content: [{ type: 'tool_result', tool_use_id: 't', content: 'ok' }] } }))
  leeCowork(s, 'no es json "type":"user"')
  const day = finishSweep(s)[dayKey(NOW - DAY)]
  expect([day?.prompts, day?.sessions]).toEqual([2, 1])
  expect(comoCode('{"type":"system"}')).toBeNull()
})

test('Cowork: the transcript wins over the audit log, and what the person left inside a session is not read', async () => {
  const tree: Record<string, [string, 'dir' | 'file', number][]> = {
    '/r': [['s1', 'dir', 0], ['s2', 'dir', 0]],
    '/r/s1': [['audit.jsonl', 'file', NOW], ['projects', 'dir', 0], ['outputs', 'dir', 0]],
    '/r/s1/projects': [['a.jsonl', 'file', NOW]],
    '/r/s1/outputs': [['datos.jsonl', 'file', NOW]],
    '/r/s2': [['audit.jsonl', 'file', NOW], ['viejo.txt', 'file', NOW]],
  }
  const $ = { fs: { list: async (p: string) => { if (tree[p] === undefined) throw new Error('no'); return tree[p]!.map(([name, kind, mtimeMs]) => ({ name, kind, size: 5, mtimeMs })) } } }
  const found = await archivosCowork($ as never, ['/r', '/no-existe'], '/', NOW - DAY)
  expect(found.map(f => f.path)).toEqual(['/r/s1/projects/a.jsonl', '/r/s2/audit.jsonl'])
  expect(await archivosCowork($ as never, ['/r'], '/', NOW + 1)).toEqual([])
})

const conversacion = (n: number, texto: string) => ({ uuid: `c${n}`, name: 'x', chat_messages: [
  { uuid: 'm1', sender: 'human', created_at: iso(2), text: texto, content: [{ type: 'text', text: texto }], attachments: [], files: [{ file_name: 'a.pdf' }] },
  { uuid: 'm2', sender: 'assistant', created_at: iso(2, 1), text: '', content: [{ type: 'text', text: 'x'.repeat(400) }, { type: 'tool_use', name: 'artifacts', input: { command: 'create' } }] },
] })

test('chat: a conversation comes out whole wherever the file is cut, with braces and quotes inside the words', () => {
  const list = [conversacion(1, 'usa { y } y "comillas" \\ y } más'), conversacion(2, 'otra')]
  const raw = JSON.stringify(list, null, 1)
  for (const size of [1, 7, 64, raw.length]) {
    const separa = separador()
    const out: string[] = []
    for (let i = 0; i < raw.length; i += size) out.push(...separa(raw.slice(i, i + size)))
    expect(out.map(item => JSON.parse(item) as unknown)).toEqual(list)
  }
})

test('chat: prompts, sessions, files and artifacts are counted; what is older than 60 days or of another shape is not', () => {
  const s = newSweep(NOW)
  expect(leeConversacion(s, JSON.stringify(conversacion(1, 'resume el contrato adjunto')), NOW)).toBe(true)
  expect(leeConversacion(s, JSON.stringify({ uuid: 'c9', chat_messages: [{ sender: 'human', created_at: iso(61), text: 'viejo' }, { sender: 'human', created_at: 'nunca', text: 'sin fecha' }] }), NOW)).toBe(true)
  for (const raw of ['{"uuid":"p1","name":"proyecto"}', '{roto', '[]']) expect(leeConversacion(s, raw, NOW)).toBe(false)
  const usage = finishSweep(s)
  expect(Object.keys(usage)).toEqual([dayKey(NOW - 2 * DAY)])
  expect(usage[dayKey(NOW - 2 * DAY)]).toMatchObject({ prompts: 1, sessions: 1, files: 1, artifacts: 1 })
})

test('the export says whose it is, and the newest download wins with all its batches', () => {
  expect(correosDe('[{"uuid":"u","email_address":" Ana.Ruiz@Acme.com "}]')).toEqual(['ana.ruiz@acme.com'])
  expect(correosDe('roto')).toEqual([])
  const f = (name: string, back: number) => ({ name, kind: 'file', mtimeMs: NOW - back * DAY })
  expect(exportacionDe([f('data-2026-11-20.zip', 9), f('data-2026-12-29.zip', 1), f('fotos.zip', 0)], NOW)).toEqual(['data-2026-12-29.zip'])
  expect(exportacionDe([f('data-x-batch-0001.zip', 1), f('data-x-batch-0000.zip', 1), f('data-y-batch-0000.zip', 5)], NOW)).toEqual(['data-x-batch-0000.zip', 'data-x-batch-0001.zip'])
  expect(exportacionDe([f('data-vieja.zip', 31)], NOW)).toEqual([])
})

test('adding Cowork or chat never lowers the score, a category nor a dimension, and it can raise them', () => {
  const uso = (n: number, prompts: number, tools: Record<string, number>): Usage => Object.fromEntries(Array.from({ length: n }, (_, d) => [dayKey(NOW - d * DAY), { ...emptyDay(NOW), prompts, sessions: 2, tokens: 90_000, files: 6, plans: 2, first: NOW - 6 * 3_600_000, last: NOW, tools }]))
  const code = uso(12, 30, { Read: 5, Agent: 2, Skill: 1 })
  const suma = (a: Usage, b: Usage): Usage => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => { const x = a[k], y = b[k]; return [k, x === undefined ? y! : y === undefined ? x : { ...x, prompts: x.prompts + y.prompts, sessions: x.sessions + y.sessions, tokens: x.tokens + y.tokens, files: x.files + y.files }] }))
  const solo = buildProfile('', code, {}, {}, [], '', NOW)
  // Thirty days of one-line chats: diluted, they would lower depth, files and plans.
  const chat = uso(30, 1, {})
  const con = buildProfile('', code, {}, {}, [], '', NOW, {}, suma(code, chat))
  expect(con.score).toBeGreaterThan(solo.score)
  for (const c of CATEGORIES) expect(con.categories[c] ?? 0).toBeGreaterThanOrEqual(solo.categories[c] ?? 0)
  for (const m of solo.metrics) expect(con.metrics.find(x => x.id === m.id)?.level ?? 0).toBeGreaterThanOrEqual(m.level ?? 0)
})

test('the portal lists the three parts; one with nothing read says so', () => {
  const day = { [dayKey(NOW - DAY)]: { ...emptyDay(NOW), prompts: 3 } }
  expect(listaFuentes(day, {}, NOW)).toEqual([{ id: 'code', dias: 1, ultimo: '2026-12-29' }, { id: 'cowork', dias: null, ultimo: null }, { id: 'chat', dias: null, ultimo: null }])
  expect(listaFuentes({}, { chat: { usage: day, al: '2026-12-30' }, cowork: { usage: {}, dia: '2026-12-30' } }, NOW).map(f => f.dias)).toEqual([0, null, 1])
})
