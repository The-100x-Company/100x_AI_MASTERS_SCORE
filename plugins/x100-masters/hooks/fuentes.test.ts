import { expect, test } from 'claude-code/testing'
import { finishSweep, newSweep } from './backfill'
import { archivosCowork, comoCode, cuentasDe, duenoDe, exportacionDe, leeConversacion, leeCowork, listaFuentes, separador } from './fuentes'
import { SCALE_VERSION, addReading, buildProfile, dayKey, emptyDay } from './score'
import type { DayText, Usage } from './score'
import { CATEGORIES, TEXT_METRICS } from './rubric'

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

const YO = { id: 'yo', sola: true }
test('chat: prompts, sessions, files and artifacts are counted; what is older than 60 days or of another shape is not', () => {
  const s = newSweep(NOW)
  expect(leeConversacion(s, JSON.stringify(conversacion(1, 'resume el contrato adjunto')), NOW, YO)).toBe('suya')
  expect(leeConversacion(s, JSON.stringify({ uuid: 'c9', chat_messages: [{ sender: 'human', created_at: iso(61), text: 'viejo' }, { sender: 'human', created_at: 'nunca', text: 'sin fecha' }] }), NOW, YO)).toBe('suya')
  for (const raw of ['{"uuid":"p1","name":"proyecto"}', '{roto', '[]']) expect(leeConversacion(s, raw, NOW, YO)).toBe('rota')
  const usage = finishSweep(s)
  expect(Object.keys(usage)).toEqual([dayKey(NOW - 2 * DAY)])
  expect(usage[dayKey(NOW - 2 * DAY)]).toMatchObject({ prompts: 1, sessions: 1, files: 1, artifacts: 1 })
})

test('the export says whose it is, and the newest download wins with all its batches', () => {
  const una = cuentasDe('[{"uuid":"u","email_address":" Ana.Ruiz@Acme.com "}]')
  expect(una).toEqual([{ id: 'u', correo: 'ana.ruiz@acme.com' }])
  expect(cuentasDe('roto')).toEqual([])
  expect(duenoDe(una, 'ana.ruiz@acme.com')).toEqual({ id: 'u', sola: true })
  for (const correo of ['beto@acme.com', '']) expect(duenoDe(una, correo)).toBeNull()
  const f = (name: string, back: number) => ({ name, kind: 'file', mtimeMs: NOW - back * DAY })
  expect(exportacionDe([f('data-2026-11-20.zip', 9), f('data-2026-12-29.zip', 1), f('fotos.zip', 0)], NOW)).toEqual(['data-2026-12-29.zip'])
  expect(exportacionDe([f('data-x-batch-0001.zip', 1), f('data-x-batch-0000.zip', 1), f('data-y-batch-0000.zip', 5)], NOW)).toEqual(['data-x-batch-0000.zip', 'data-x-batch-0001.zip'])
  expect(exportacionDe([f('data-vieja.zip', 31)], NOW)).toEqual([])
})

test('the export of a whole organization: only the person\'s own conversations count', () => {
  const dueno = duenoDe(cuentasDe('[{"uuid":"yo","email_address":"ana@acme.com"},{"uuid":"otro","email_address":"beto@acme.com"}]'), 'ana@acme.com')
  const s = newSweep(NOW)
  const de = (account?: { uuid: string }) => leeConversacion(s, JSON.stringify({ ...conversacion(1, 'hola'), ...(account === undefined ? {} : { account }) }), NOW, dueno)
  expect([de({ uuid: 'otro' }), de(), de({ uuid: 'yo' })]).toEqual(['ajena', 'ajena', 'suya'])
  expect(Object.values(finishSweep(s)).reduce((n, d) => n + d.prompts, 0)).toBe(1)
  // An export of one account that names nobody is still the person's.
  expect(leeConversacion(newSweep(NOW), JSON.stringify(conversacion(1, 'x')), NOW, { id: 'yo', sola: true })).toBe('suya')
  expect(leeConversacion(newSweep(NOW), JSON.stringify(conversacion(1, 'x')), NOW, null)).toBe('ajena')
})

const uso = (from: number, n: number, prompts: number, tools: Record<string, number>): Usage => Object.fromEntries(Array.from({ length: n }, (_, d) => [dayKey(NOW - (from + d) * DAY), { ...emptyDay(NOW), prompts, sessions: 2, tokens: 90_000, files: 6, plans: 2, first: NOW - 6 * 3_600_000, last: NOW, tools }]))
const lee = (keys: string[], level: number): DayText => { const out: DayText = {}; for (const key of keys) addReading(out, key, Object.fromEntries(TEXT_METRICS.map(m => [m.id, level])), false); return out }
const suma = (a: Usage, b: Usage): Usage => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => { const x = a[k], y = b[k]; return [k, x === undefined ? y! : y === undefined ? x : { ...x, prompts: x.prompts + y.prompts, sessions: x.sessions + y.sessions, tokens: x.tokens + y.tokens, files: x.files + y.files }] }))
const nivel = (p: { metrics: { id: string; level: number | null }[] }, id: string) => p.metrics.find(x => x.id === id)?.level ?? 0

test('adding Cowork or chat never lowers a figure: not with thin use, not with worse prompts, not on days without Claude Code', () => {
  const code = uso(12, 12, 30, { Read: 5, Agent: 2, Skill: 1 })
  const texto = lee(Object.keys(code), 4)
  const solo = buildProfile('', code, texto, {}, [], '', NOW)
  // One-line chats read as level 1: on the same days, and on newer days that push Claude Code's out of the last ten.
  for (const chat of [uso(12, 12, 1, {}), uso(0, 11, 1, {}), uso(0, 30, 1, {})]) {
    const malos = lee(Object.keys(chat), 1)
    const juntos: DayText = { ...malos }
    for (const [k, v] of Object.entries(texto)) juntos[k] = juntos[k] === undefined ? v : Object.fromEntries(Object.entries(v).map(([id, r]) => [id, { sum: r.sum + (malos[k]?.[id]?.sum ?? 0), n: r.n + (malos[k]?.[id]?.n ?? 0), v: SCALE_VERSION }]))
    const con = buildProfile('', code, texto, {}, [], '', NOW, {}, { uso: suma(code, chat), texto: juntos })
    expect(con.score).toBeGreaterThanOrEqual(solo.score)
    expect(con.potential?.score ?? 0).toBeGreaterThanOrEqual(solo.potential?.score ?? 0)
    for (const c of CATEGORIES) {
      expect(con.categories[c] ?? 0).toBeGreaterThanOrEqual(solo.categories[c] ?? 0)
      expect(con.potential?.categories[c] ?? 0).toBeGreaterThanOrEqual(solo.potential?.categories[c] ?? 0)
    }
    for (const m of solo.metrics) expect(nivel(con, m.id)).toBeGreaterThanOrEqual(m.level ?? 0)
  }
})

test('good use of the chat raises the score, also of who has never opened Claude Code; with no other source nothing changes', () => {
  const chat = uso(0, 15, 20, {})
  const texto = lee(Object.keys(chat), 4)
  const poco = uso(0, 3, 5, { Read: 1 })
  const solo = buildProfile('', poco, {}, {}, [], '', NOW)
  expect(buildProfile('', poco, {}, {}, [], '', NOW, {}, { uso: suma(poco, chat), texto }).score).toBeGreaterThan(solo.score)
  expect(buildProfile('', {}, {}, {}, [], '', NOW, {}, { uso: chat, texto }).score).toBeGreaterThan(20)
  expect(buildProfile('', poco, {}, {}, [], '', NOW, {}, null)).toEqual(solo)
})

test('the portal lists the three parts; one with nothing read says so', () => {
  const day = { [dayKey(NOW - DAY)]: { ...emptyDay(NOW), prompts: 3 } }
  expect(listaFuentes(day, {}, NOW)).toEqual([{ id: 'code', dias: 1, ultimo: '2026-12-29' }, { id: 'cowork', dias: null, ultimo: null }, { id: 'chat', dias: null, ultimo: null }])
  expect(listaFuentes({}, { chat: { usage: day, al: '2026-12-30' }, cowork: { usage: {}, dia: '2026-12-30' } }, NOW).map(f => f.dias)).toEqual([0, null, 1])
})
