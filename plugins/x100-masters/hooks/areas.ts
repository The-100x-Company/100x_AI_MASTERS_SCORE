// Áreas de negocio (hilo D): in which business areas a person works with Claude, and in which they think like
// someone of that area. Pure experience: the first calculation reads the whole local history once; after that,
// every 50 prompts. The model only classifies short anonymized phrases against fixed anchors (areas-rubric.ts);
// this file turns the anchors into 0-100 scores. The evidence stays on the machine; only the scores leave it.
import type { EngineInterface } from 'claude-code'
import type { AreaPerfil, AreasPayload } from '../types'
import { AREAS_RUBRIC_VERSION, areasPrompt } from './areas-rubric'
import { dayKey } from './score'

export type AreaId = 'growth' | 'ventas' | 'producto' | 'ingenieria' | 'operaciones' | 'talento' | 'finanzas' | 'rd'
export type Area = { id: AreaId; name: string; short: string; color: string }
export type Subarea = { id: string; area: AreaId; name: string }

// Matte family of the 100x design system: one color per area, never neon.
export const AREAS: readonly Area[] = [
  { id: 'growth', name: 'Growth & Marketing', short: 'Growth', color: '#C98F6B' },
  { id: 'ventas', name: 'Ventas y Revenue', short: 'Ventas', color: '#94B27E' },
  { id: 'producto', name: 'Producto y Diseño', short: 'Producto', color: '#B48CC4' },
  { id: 'ingenieria', name: 'Ingeniería, Tecnología y Data', short: 'Ingeniería', color: '#7E9ED6' },
  { id: 'operaciones', name: 'Operaciones y Logística', short: 'Operaciones', color: '#C7B26A' },
  { id: 'talento', name: 'Talento y Cultura', short: 'Talento', color: '#D58C9A' },
  { id: 'finanzas', name: 'Finanzas, Legal y Estrategia', short: 'Finanzas', color: '#6FB3AE' },
  { id: 'rd', name: 'R&D', short: 'R&D', color: '#9FA6B8' },
]

// docs/0A_CHECKLIST_X100_MASTERS.md, D3: 8 areas, 41 subareas, in this order.
export const SUBAREAS: readonly Subarea[] = [
  { id: 'growth_exp', area: 'growth', name: 'Growth Hacking & Experimentación' },
  { id: 'demanda', area: 'growth', name: 'Generación de Demanda' },
  { id: 'brand', area: 'growth', name: 'Brand & Comms' },
  { id: 'contenido', area: 'growth', name: 'Content & Community' },
  { id: 'performance', area: 'growth', name: 'Performance Marketing' },
  { id: 'revops', area: 'ventas', name: 'RevOps' },
  { id: 'prospeccion', area: 'ventas', name: 'Prospección' },
  { id: 'cierre', area: 'ventas', name: 'Closing / Cierre de Ventas' },
  { id: 'alianzas', area: 'ventas', name: 'Desarrollo de Negocios y Alianzas' },
  { id: 'cs', area: 'ventas', name: 'Customer Success' },
  { id: 'cx', area: 'ventas', name: 'CX Experiencia del Cliente' },
  { id: 'gestion_producto', area: 'producto', name: 'Gestión de Producto' },
  { id: 'product_ops', area: 'producto', name: 'Product Ops' },
  { id: 'ux_ui', area: 'producto', name: 'UX/UI Design' },
  { id: 'software', area: 'ingenieria', name: 'Desarrollo de Software' },
  { id: 'cloud_devops', area: 'ingenieria', name: 'Infra Cloud & DevOps' },
  { id: 'infra_fisica', area: 'ingenieria', name: 'Infra Física y Redes' },
  { id: 'ciber', area: 'ingenieria', name: 'Cyber & InfoSec' },
  { id: 'datos_ia', area: 'ingenieria', name: 'Ciencia de Datos e IA' },
  { id: 'bi', area: 'ingenieria', name: 'Business Intelligence & Analytics' },
  { id: 'bizops', area: 'operaciones', name: 'BizOps' },
  { id: 'logistica', area: 'operaciones', name: 'Suministro y Logística' },
  { id: 'fulfillment', area: 'operaciones', name: 'Fulfillment' },
  { id: 'compras', area: 'operaciones', name: 'Compras y Abastecimiento' },
  { id: 'people_ops', area: 'talento', name: 'People Ops' },
  { id: 'reclutamiento', area: 'talento', name: 'Adquisición de Talento' },
  { id: 'endomarketing', area: 'talento', name: 'Branding y Endomarketing' },
  { id: 'aprendizaje', area: 'talento', name: 'Aprendizaje y Desarrollo' },
  { id: 'exp_empleado', area: 'talento', name: 'Experiencia del Empleado' },
  { id: 'fpa', area: 'finanzas', name: 'FP&A' },
  { id: 'contabilidad', area: 'finanzas', name: 'Contabilidad e Impuestos' },
  { id: 'estrategia', area: 'finanzas', name: 'Estrategia Corporativa' },
  { id: 'legal', area: 'finanzas', name: 'Legal, Riesgo y Cumplimiento' },
  { id: 'inversionistas', area: 'finanzas', name: 'Relación con Inversionistas' },
  { id: 'uxr', area: 'rd', name: 'UXR Consumidor y Usuario' },
  { id: 'mercado', area: 'rd', name: 'Mercado y Competencia' },
  { id: 'prototipado', area: 'rd', name: 'Tecnológica y Prototipado' },
  { id: 'ia_aplicada', area: 'rd', name: 'IA y Ciencia Aplicada' },
  { id: 'innovacion', area: 'rd', name: 'Producto e Innovación' },
  { id: 'modelos_negocio', area: 'rd', name: 'Nuevos Modelos de Negocio' },
  { id: 'nuevos_ingresos', area: 'rd', name: 'Nuevas Fuentes de Ingresos' },
]

export const SUB_IDS = new Set(SUBAREAS.map(sub => sub.id))
export const areaOf = (id: string) => AREAS.find(area => area.id === id)
export const subOf = (id: string) => SUBAREAS.find(sub => sub.id === id)

// ── Scoring: the model gives anchors, the code gives scores ─────────────────────────────────────────────
// The single seniority scale (checklist E1): 0 Sin evidencia · 1 Junior · 2 Semi-senior · 3 Senior · 4 Referente.
export type Anchor = 0 | 1 | 2 | 3 | 4
// Per subarea and reading, how many phrases landed on anchors 1 to 4 (anchor 0 is not kept). Fractional: a sampled
// deep calculation weighs each phrase by how many it stands for.
export type Tally = [number, number, number, number]
export type SubTally = { h: Tally; p: Tally }

// The cuts that turn anchors into 0-100. One exported, replaceable object: hilo E (docs/0B_LINEA_BASE_X100_MASTERS.md,
// hooks/baseline-areas-fixtures.ts) owns the final numbers and the integration plugs them in with applyAreaBaseline,
// globally or per subarea, without touching the calculation. Changing them needs no new reading by the model: the
// next send recomputes from the local tallies, and `id` travels in the package (areas.v = «rubric.baseline»).
export type AreaCuts = {
  // Evidence points per phrase on anchors 1 to 4.
  points: readonly [number, number, number, number]
  // Phrases (weighted) on an anchor or above before that level counts as reached: a few phrases do not inflate.
  repeat: readonly [number, number, number, number]
  // Points where the volume reaches 1: volume = log(1 + E) / log(1 + saturation).
  saturation: number
  // 0-100 band of each level, 0 to 4; the score moves inside the band of the level reached with the volume.
  bands: readonly [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]]
}
export type AreaBaseline = AreaCuts & {
  id: string
  // Strong area: at least this score (the start of Semi-senior) and half of the person's top area.
  strong: number
  // Per-subarea overrides of the cuts (by subarea id).
  subareas: Record<string, Partial<AreaCuts>>
}

// Bands of hilo E's scale (baseline.ts SENIORITY): the middle of each is its anchor, Junior ≈ 25, Semi-senior ≈ 45,
// Senior ≈ 70, Referente ≈ 90.
export const AREA_BASELINE: AreaBaseline = {
  id: 'b1',
  points: [1, 3, 6, 10],
  repeat: [2, 2, 3, 3],
  saturation: 600,
  bands: [[0, 12.5], [12.5, 35], [35, 57.5], [57.5, 80], [80, 100]],
  strong: 35,
  subareas: {},
}

// Replaces the cuts (all or some, globally or per subarea). Returns the baseline now in force.
export const applyAreaBaseline = (next: Partial<AreaBaseline>): AreaBaseline => {
  Object.assign(AREA_BASELINE, next)
  return AREA_BASELINE
}

export const cutsFor = (sub?: string): AreaCuts => ({ ...AREA_BASELINE, ...(sub === undefined ? {} : AREA_BASELINE.subareas[sub] ?? {}) })

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

// The highest level reached with enough repetition; a phrase on a higher anchor also counts for the lower ones.
export const reachedAnchor = (tally: Tally, cuts: AreaCuts = cutsFor()): Anchor => {
  let above = 0
  for (let level = 4; level >= 1; level--) {
    above += tally[level - 1] ?? 0
    if (above >= (cuts.repeat[level - 1] ?? Infinity)) return level as Anchor
  }
  return 0
}

export const evidencePoints = (tally: Tally, cuts: AreaCuts = cutsFor()) => tally.reduce((sum, n, i) => sum + n * (cuts.points[i] ?? 0), 0)

// 0-100: inside the band of the level reached, as far as the logarithmic volume of all the evidence goes.
export const scoreOf = (tally: Tally, sub?: string) => {
  const cuts = cutsFor(sub)
  const level = reachedAnchor(tally, cuts)
  if (level === 0) return 0
  const [lo, hi] = cuts.bands[level]
  const volume = clamp(Math.log1p(evidencePoints(tally, cuts)) / Math.log1p(cuts.saturation), 0, 1)
  return Math.round(lo + (hi - lo) * volume)
}

// The seniority name of a 0-100 score, by the bands in force (the subarea's own when it has them).
export const levelOf = (score: number, sub?: string): Anchor => {
  const at = cutsFor(sub).bands.findIndex(([lo, hi], i) => score >= lo && (score < hi || i === 4))
  return (at < 0 ? 0 : at) as Anchor
}

// [hace, apto] per subarea and per area; the area is its best subarea plus half of the second's share of the headroom (breadth inside it never passes 100).
export type AreaScores = { subs: Record<string, [number, number]>; areas: Record<AreaId, [number, number]> }
export type Perfil = AreaPerfil

export const areaScores = (tallies: Record<string, SubTally>): AreaScores => {
  const subs: Record<string, [number, number]> = {}
  for (const sub of SUBAREAS) {
    const tally = tallies[sub.id]
    subs[sub.id] = tally === undefined ? [0, 0] : [scoreOf(tally.h, sub.id), scoreOf(tally.p, sub.id)]
  }
  const areas = {} as Record<AreaId, [number, number]>
  for (const area of AREAS) {
    const own = SUBAREAS.filter(sub => sub.area === area.id)
    const blend = (k: 0 | 1) => {
      const sorted = own.map(sub => subs[sub.id]?.[k] ?? 0).sort((a, b) => b - a)
      const [first = 0, second = 0] = sorted
      return Math.round(first + ((100 - first) * second) / 200)
    }
    areas[area.id] = [blend(0), blend(1)]
  }
  return { subs, areas }
}

// Strong in one or two areas: specialist; in three or more: generalist. «Hace» decides, «apto» breaks no tie.
export const perfilOf = (scores: AreaScores): { perfil: Perfil; fuertes: AreaId[] } => {
  const ranked = AREAS.map(area => ({ id: area.id, v: scores.areas[area.id][0] })).sort((a, b) => b.v - a.v)
  const top = ranked[0]?.v ?? 0
  if (top < AREA_BASELINE.strong) return { perfil: 'en formación', fuertes: [] }
  const fuertes = ranked.filter(item => item.v >= AREA_BASELINE.strong && item.v >= top / 2).map(item => item.id)
  return { perfil: fuertes.length <= 2 ? 'especialista' : 'generalista', fuertes }
}

// ── Anonymized phrases ─────────────────────────────────────────────────────────────────────────────────
// What reaches the model: one short line per prompt, without code, paths, links, emails, numbers or names.
export const PHRASE_MAX = 220

export const phraseOf = (text: string): string | null => {
  if (text.includes('<command-name>') || text.includes('<system-reminder>') || text.includes('<local-command')) return null
  let s = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]{0,200}`/g, ' [código] ')
    .replace(/<[^>\n]{1,80}>/g, ' ')
    .replace(/https?:\/\/\S+/gi, ' [enlace] ')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, ' [correo] ')
    .replace(/(?:[A-Za-z]:)?(?:[\\/][\w .@~$-]+){2,}[\\/]?/g, ' [ruta] ')
    .replace(/@\S+/g, ' [archivo] ')
    .replace(/\b[0-9a-f]{12,}\b/gi, ' [id] ')
    .replace(/\+?\d[\d\s().-]{6,}\d/g, ' [n] ')
    .replace(/\b\d{4,}\b/g, ' [n] ')
    .replace(/\s+/g, ' ')
    .trim()
  // Two capitalized words in a row, not starting a sentence, read as a person's name.
  s = s.replace(/([^.!?¿¡:\s]\s)([A-ZÁÉÍÓÚÑ][a-záéíóúñü]+)\s([A-ZÁÉÍÓÚÑ][a-záéíóúñü]+)\b/g, '$1[persona]')
  if (s.replace(/\[[a-zó]+\]/g, '').replace(/[^\p{L}]/gu, '').length < 12) return null
  return s.length > PHRASE_MAX ? `${s.slice(0, PHRASE_MAX - 1)}…` : s
}

// ── Local store ────────────────────────────────────────────────────────────────────────────────────────
export type AreasStore = {
  // Rubric version the tallies were built with: a new one starts a new deep calculation.
  v: string
  // The deep calculation is done for `v`; `cursor` is how many of its batches are already in (it resumes).
  deep: boolean
  cursor: number
  tallies: Record<string, SubTally>
  // Up to three short evidence lines per subarea. Local only: never sent.
  evidence: Record<string, string[]>
  // Phrases waiting for the next update (every 50 prompts).
  pending: string[]
  // Phrases classified so far (weighted) and when.
  phrases: number
  at: string
}

export const emptyAreas = (): AreasStore => ({ v: AREAS_RUBRIC_VERSION, deep: false, cursor: 0, tallies: {}, evidence: {}, pending: [], phrases: 0, at: '' })

export const AREAS_EVERY = 50
export const DEEP_CAP = 1_500
export const BATCH = 30

// One classified phrase: per subarea, the anchor for «hace» and for «piensa», and a short evidence.
export type Reading = { s: string; h: Anchor; p: Anchor; e?: string }

const anchorOf = (x: unknown): Anchor => {
  const n = Math.round(Number(x))
  return n === 1 || n === 2 || n === 3 || n === 4 ? n : 0
}

// Accepts {"r":[{"i":1,"x":[["software",2,1,"…"], …]}, …]}; anything malformed is dropped.
export const parseReadings = (raw: unknown, count: number): Reading[][] => {
  const out: Reading[][] = Array.from({ length: count }, () => [])
  const rows = Array.isArray((raw as { r?: unknown } | null)?.r) ? ((raw as { r: unknown[] }).r) : []
  for (const row of rows) {
    const i = Math.round(Number((row as { i?: unknown }).i)) - 1
    const list = (row as { x?: unknown }).x
    if (!Number.isInteger(i) || i < 0 || i >= count || !Array.isArray(list)) continue
    for (const item of list.slice(0, 6)) {
      if (!Array.isArray(item)) continue
      const s = String(item[0] ?? '')
      if (!SUB_IDS.has(s)) continue
      const h = anchorOf(item[1])
      const p = anchorOf(item[2])
      if (h === 0 && p === 0) continue
      const e = typeof item[3] === 'string' && item[3].trim() !== '' ? item[3].trim().slice(0, 90) : undefined
      out[i]?.push(e === undefined ? { s, h, p } : { s, h, p, e })
    }
  }
  return out
}

export const addReadings = (store: AreasStore, readings: readonly Reading[][], weight: number, now: number): AreasStore => {
  const next: AreasStore = { ...store, tallies: { ...store.tallies }, evidence: { ...store.evidence } }
  for (const phrase of readings) {
    for (const reading of phrase) {
      const old = next.tallies[reading.s] ?? { h: [0, 0, 0, 0], p: [0, 0, 0, 0] }
      const tally: SubTally = { h: [old.h[0] ?? 0, old.h[1] ?? 0, old.h[2] ?? 0, old.h[3] ?? 0], p: [old.p[0] ?? 0, old.p[1] ?? 0, old.p[2] ?? 0, old.p[3] ?? 0] }
      if (reading.h > 0) tally.h[(reading.h - 1) as 0 | 1 | 2 | 3] += weight
      if (reading.p > 0) tally.p[(reading.p - 1) as 0 | 1 | 2 | 3] += weight
      next.tallies[reading.s] = tally
      if (reading.e !== undefined && Math.max(reading.h, reading.p) >= 2) next.evidence[reading.s] = [reading.e, ...(next.evidence[reading.s] ?? [])].slice(0, 3)
    }
  }
  next.phrases = Math.round((store.phrases + readings.length * weight) * 10) / 10
  next.at = new Date(now).toISOString()
  return next
}

// Even sample of `cap` items across the whole history (oldest to newest); the weight is what each one stands for.
export const sampleEven = <T,>(items: readonly T[], cap = DEEP_CAP): { picked: T[]; weight: number } => {
  if (items.length <= cap) return { picked: [...items], weight: 1 }
  const picked = Array.from({ length: cap }, (_, i) => items[Math.floor((i * items.length) / cap)] as T)
  return { picked, weight: Math.round((items.length / cap) * 1000) / 1000 }
}

// ── What leaves the machine ────────────────────────────────────────────────────────────────────────────
// Scores only: [hace, apto] per area and subarea, the profile and the rubric version. Never phrases or evidence.
export type { AreasPayload }

export const areasPayload = (store: AreasStore): AreasPayload => {
  const scores = areaScores(store.tallies)
  const { perfil, fuertes } = perfilOf(scores)
  const s = Object.fromEntries(Object.entries(scores.subs).filter(([, pair]) => pair[0] > 0 || pair[1] > 0))
  return { v: `${store.v}.${AREA_BASELINE.id}`, listo: store.deep, perfil, fuertes, a: scores.areas, s, frases: Math.round(store.phrases) }
}

// ── Transcript scan for the deep calculation ───────────────────────────────────────────────────────────
// Same reading as the 45-day sweep (backfill.ts), without the date limit: every human prompt ever typed.
const textOf = (content: unknown): string | undefined => {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return undefined
  if (content.some(block => (block as { type?: string }).type === 'tool_result')) return undefined
  return content
    .filter(block => (block as { type?: string }).type === 'text')
    .map(block => String((block as { text?: unknown }).text ?? ''))
    .join('\n')
}

export type Seen = { at: number; text: string }

export const scanPromptLine = (line: string): Seen | null => {
  if (line.length > 3_000_000 || !line.includes('"type":"user"')) return null
  let entry: Record<string, unknown>
  try {
    entry = JSON.parse(line) as Record<string, unknown>
  } catch {
    return null
  }
  if (entry.type !== 'user' || entry.isSidechain === true || entry.isMeta === true) return null
  if ((entry.origin as { kind?: string } | null | undefined)?.kind !== 'human') return null
  const text = textOf((entry.message as Record<string, unknown> | undefined)?.content)
  if (text === undefined || text.startsWith('[Request interrupted by user')) return null
  const at = Date.parse(String(entry.timestamp ?? ''))
  const phrase = phraseOf(text)
  return phrase === null || !Number.isFinite(at) ? null : { at, text: phrase }
}

// Oldest first, each phrase once.
export const uniquePhrases = (seen: readonly Seen[]) => {
  const keep = new Set<string>()
  return [...seen].sort((a, b) => a.at - b.at).filter(item => {
    const key = item.text.toLowerCase()
    if (keep.has(key)) return false
    keep.add(key)
    return true
  }).map(item => item.text)
}

// ── Calendar: deep once per rubric version, then every 50 prompts ──────────────────────────────────────
type Paths = { projects: string; sep: string }
const CHUNK = 4 * 1024 * 1024
let busy = false

export async function readAreas($: EngineInterface): Promise<AreasStore> {
  const store = ((await $.store.get('areas')) as AreasStore | undefined) ?? emptyAreas()
  // A new rubric: the tallies are not comparable any more, so they start over with a deep calculation.
  return store.v === AREAS_RUBRIC_VERSION ? store : { ...emptyAreas(), pending: store.pending ?? [] }
}

// The whole answer when it parses; when it was cut (token cap) or has a stray character, every complete phrase row
// {"i":n,"x":[…]} is still kept. Nothing parseable: undefined (the batch is retried).
export const parseAnswer = (text: string, count: number): Reading[][] | undefined => {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start >= 0 && end > start) {
    try {
      return parseReadings(JSON.parse(text.slice(start, end + 1)), count)
    } catch {
      // Falls through to the row by row rescue.
    }
  }
  const rows: unknown[] = []
  for (const match of text.matchAll(/\{\s*"i"\s*:\s*\d+\s*,\s*"x"\s*:\s*\[(?:\s*\]|[\s\S]*?\]\s*\])\s*\}/g)) {
    try {
      rows.push(JSON.parse(match[0]))
    } catch {
      // A broken row is dropped alone.
    }
  }
  return rows.length === 0 ? undefined : parseReadings({ r: rows }, count)
}

// What the mod spends on the model, per day: the same «consumo» bucket that register.tsx's ask() fills (the engine
// does not let a hook pass $ to a function handed over from another file, so the count is kept here too).
type Bucket = { entrada: number; salida: number; cache_leida: number; cache_escrita: number; llamadas: number }
export const addSpend = (spend: Record<string, Bucket>, usage: Partial<Record<'input_tokens' | 'output_tokens' | 'cache_read_input_tokens' | 'cache_creation_input_tokens', number>> | undefined, now: number) => {
  const key = dayKey(now)
  const bucket = spend[key] ?? { entrada: 0, salida: 0, cache_leida: 0, cache_escrita: 0, llamadas: 0 }
  bucket.entrada += usage?.input_tokens ?? 0
  bucket.salida += usage?.output_tokens ?? 0
  bucket.cache_leida += usage?.cache_read_input_tokens ?? 0
  bucket.cache_escrita += usage?.cache_creation_input_tokens ?? 0
  bucket.llamadas += 1
  spend[key] = bucket
  for (const old of Object.keys(spend).sort().slice(0, -30)) delete spend[old]
  return spend
}

// Haiku 5.5 thinks even on low effort (~55 tokens per phrase on the reference set): the cap leaves room for it.
export async function classify($: EngineInterface, phrases: readonly string[]): Promise<Reading[][] | undefined> {
  const result = await $.model.complete({ model: 'haiku', prompt: areasPrompt(phrases), maxTokens: 1_800 + phrases.length * 90, effort: 'low', timeoutMs: 120_000 }).catch(() => undefined)
  try {
    const spend = ((await $.store.get('consumo')) as Record<string, Bucket> | undefined) ?? {}
    await $.store.set('consumo', addSpend(spend, result?.usage, Date.now()))
  } catch {
    // Counting the cost never breaks the call.
  }
  if (result?.isAnswered !== true) return undefined
  return parseAnswer(result.text, phrases.length)
}

async function scanAll($: EngineInterface, paths: Paths): Promise<string[]> {
  const seen: Seen[] = []
  const folders = (await $.fs.list(paths.projects).catch(() => [])).filter(entry => entry.kind === 'dir')
  for (const folder of folders) {
    const files = (await $.fs.list(`${paths.projects}${paths.sep}${folder.name}`).catch(() => [])).filter(entry => entry.kind === 'file' && entry.name.endsWith('.jsonl'))
    for (const file of files) {
      const path = `${paths.projects}${paths.sep}${folder.name}${paths.sep}${file.name}`
      let carry = ''
      for (let offset = 0; offset < file.size; offset += CHUNK) {
        const chunk = await $.fs.read(path, { offset, length: CHUNK }).catch(() => '')
        if (typeof chunk !== 'string' || chunk === '') break
        const lines = (carry + chunk).split('\n')
        carry = lines.pop() ?? ''
        if (carry.length > 8 * CHUNK) carry = ''
        for (const line of lines) {
          const found = scanPromptLine(line)
          if (found !== null) seen.push(found)
        }
      }
      const last = carry === '' ? null : scanPromptLine(carry)
      if (last !== null) seen.push(last)
    }
  }
  return uniquePhrases(seen)
}

// The first calculation: the whole local history, evenly sampled up to 1 500 phrases, in batches of 30. Every
// open session runs a copy of the mod, so the first takes a lock in the shared store and the rest skip.
export async function areasDeep($: EngineInterface, paths: Paths) {
  if (busy) return
  let store = await readAreas($)
  if (store.deep) return
  // A refused model (no access, offline) is retried after six hours, not on every session start.
  if (Date.now() - (((await $.store.get('areasFallo')) as number | undefined) ?? 0) < 6 * 3_600_000) return
  const lock = ((await $.store.get('areasEnCurso')) as number | undefined) ?? 0
  if (Date.now() - lock < 30 * 60_000) return
  const mine = Date.now() + Math.random()
  await $.store.set('areasEnCurso', mine)
  if ((await $.store.get('areasEnCurso')) !== mine) return
  busy = true
  try {
    const { picked, weight } = sampleEven(await scanAll($, paths))
    for (let at = store.cursor * BATCH; at < picked.length; at += BATCH) {
      const batch = picked.slice(at, at + BATCH)
      const readings = await classify($, batch)
      // A refused or broken answer stops here; the next session resumes at the same batch.
      if (readings === undefined) {
        await $.store.set('areasFallo', Date.now())
        return
      }
      store = addReadings(await readAreas($), readings, weight, Date.now())
      store.cursor += 1
      await $.store.set('areas', store)
      await $.store.set('areasEnCurso', Date.now() + Math.random())
    }
    // The deep scan already read what was typed while it ran.
    await $.store.set('areas', { ...store, deep: true, cursor: 0, pending: [] })
  } finally {
    busy = false
    await $.store.set('areasEnCurso', 0)
  }
}

// Live: each person's prompt queues its phrase; at 50 the queue is classified (only after the deep calculation).
export async function areasObserve($: EngineInterface, text: string) {
  const phrase = phraseOf(text)
  if (phrase === null) return false
  const store = await readAreas($)
  const pending = [...(store.pending ?? []), phrase].slice(-2 * AREAS_EVERY)
  if (!store.deep || pending.length < AREAS_EVERY || busy) {
    await $.store.set('areas', { ...store, pending })
    return false
  }
  await $.store.set('areas', { ...store, pending: [] })
  busy = true
  try {
    let next = await readAreas($)
    for (let at = 0; at < pending.length; at += BATCH) {
      const batch = pending.slice(at, at + BATCH)
      const readings = await classify($, batch)
      if (readings === undefined) {
        // Nothing lost: what was not read goes back to the queue.
        const back = await readAreas($)
        await $.store.set('areas', { ...back, pending: [...pending.slice(at), ...(back.pending ?? [])].slice(-2 * AREAS_EVERY) })
        return false
      }
      next = addReadings(await readAreas($), readings, 1, Date.now())
      await $.store.set('areas', next)
    }
    return true
  } finally {
    busy = false
  }
}

