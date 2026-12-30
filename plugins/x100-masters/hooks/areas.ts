// Áreas de negocio (hilo D; r3: docs/0B_REVISION_CRITERIOS_X100_MASTERS.md §2): two independent bars per subarea.
// Ocupación = the person's day to day, a share of their last 90 days of work. Expertise = what they show they know,
// the average of their best readings over the whole history. The first calculation reads the local history once;
// after that, every 50 prompts. The model only reads short anonymized phrases (areas-rubric.ts); this file turns the
// readings into 0-100 scores. The evidence stays on the machine; only the scores leave it.
import type { EngineInterface } from 'claude-code'
import type { AreaPerfil, AreasPayload } from '../types'
import { AREAS_RUBRIC_VERSION, EXPERTISE_VALUES, areasPrompt } from './areas-rubric'
import { dayKey } from './score'
import { cleanPromptText } from './prompt-text'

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

// docs/0A_CHECKLIST_X100_MASTERS.md, D3: 8 areas, 41 subareas, in this order. 0.8.0 adds three that the list lacked: creativo (Producto y
// Diseño), pmo and calidad (Operaciones): 44 in all.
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
  { id: 'creativo', area: 'producto', name: 'Diseño Gráfico y Audiovisual' },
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
  { id: 'pmo', area: 'operaciones', name: 'Gestión de Proyectos y PMO' },
  { id: 'calidad', area: 'operaciones', name: 'Calidad y Mejora Continua' },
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

// ── Scoring: the model gives readings, the code gives scores ────────────────────────────────────────────
// Expertise reading of one phrase in one subarea: 0 Sin evidencia · 1 Recién egresado · 2 Junior · 3 Semi-senior ·
// 4 Senior · 5 Referente · 6 Doctoral (EXPERTISE_VALUES gives the 0-100 value of each).
export type Depth = 0 | 1 | 2 | 3 | 4 | 5 | 6
// The seniority band of a 0-100 Expertise: 0 Sin evidencia · 1 Junior · 2 Semi-senior · 3 Senior · 4 Referente.
export type Anchor = 0 | 1 | 2 | 3 | 4
// Per subarea, how many phrases read e = 1..6. Raw counts: one phrase is one, never weighted by the sampling.
export type Hist = [number, number, number, number, number, number]

// The cuts. One exported, replaceable object (hilo E plugs its numbers in with applyAreaBaseline, globally or per
// subarea). Changing them needs no new reading by the model: the next send recomputes from the local store, and `id`
// travels in the package (areas.v = «rubric.baseline»).
export type AreaCuts = {
  // 0-100 Expertise band of each seniority level, 0 to 4.
  bands: readonly [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]]
}
export type AreaBaseline = AreaCuts & {
  id: string
  // Strong area: at least `strong` % of the Ocupación and `relative` of the person's top area; `generalistFrom` strong
  // areas or more make a generalist.
  strong: number
  relative: number
  generalistFrom: number
  // Doctoral mark: Expertise from this value (a mark, not a band).
  doctoral: number
  // Per-subarea overrides of the cuts (by subarea id).
  subareas: Record<string, Partial<AreaCuts>>
}

// b4 (0.8.0, one level harder than b3's 5 · 35 · 57,5 · 80): uniform 10 · 40 · 62,5 · 85, so a recent graduate's 10 is the first Junior
// point and a Senior needs 62,5: the average of the three best readings has to sit at Senior (70) or above.
export const AREA_BASELINE: AreaBaseline = {
  id: 'b4',
  bands: [[0, 10], [10, 40], [40, 62.5], [62.5, 85], [85, 100]],
  strong: 20,
  relative: 0.5,
  generalistFrom: 3,
  doctoral: 95,
  subareas: {},
}

// Replaces the cuts (all or some, globally or per subarea). Returns the baseline now in force.
export const applyAreaBaseline = (next: Partial<AreaBaseline>): AreaBaseline => {
  Object.assign(AREA_BASELINE, next)
  return AREA_BASELINE
}

export const cutsFor = (sub?: string): AreaCuts => ({ bands: (sub === undefined ? undefined : AREA_BASELINE.subareas[sub]?.bands) ?? AREA_BASELINE.bands })

// The seniority name of a 0-100 Expertise, by the bands in force (the subarea's own when it has them).
export const levelOf = (score: number, sub?: string): Anchor => {
  const at = cutsFor(sub).bands.findIndex(([lo, hi], i) => score >= lo && (score < hi || i === 4))
  return (at < 0 ? 0 : at) as Anchor
}

// Doctoral is a mark over Referente, not a band: the view asks isDoctoral.
export const isDoctoral = (expertise: number) => expertise >= AREA_BASELINE.doctoral

// Expertise (§2.3): the average of the K best readings, K = max(3, ceil(10 % of n)), n = phrases with e ≥ 1 over the
// whole history (raw count). Under 3 phrases the missing ones count 0 and the result stops at 25 (0.8.0, was 45): one doctoral phrase
// gives 25, two Referente give 25, three give 90; a topic mentioned or worked once is never above Junior. Volume does not lift the top decile: 500 basic phrases with 2 % false
// readings at 70 give 34.
export const EXPERTISE_FLOOR = 3
export const EXPERTISE_SHARE = 0.1
export const EXPERTISE_THIN_CAP = 25

export const expertiseOf = (hist: readonly number[] | undefined): number => {
  if (hist === undefined) return 0
  const counts = [0, 1, 2, 3, 4, 5].map(i => Math.max(0, Math.floor(hist[i] ?? 0)))
  const n = counts.reduce((sum, c) => sum + c, 0)
  if (n === 0) return 0
  const k = Math.max(EXPERTISE_FLOOR, Math.ceil(EXPERTISE_SHARE * n))
  let left = k
  let total = 0
  for (let e = 6; e >= 1 && left > 0; e--) {
    const take = Math.min(left, counts[e - 1] ?? 0)
    total += take * (EXPERTISE_VALUES[e] ?? 0)
    left -= take
  }
  const avg = total / k
  return Math.round(n < EXPERTISE_FLOOR ? Math.min(avg, EXPERTISE_THIN_CAP) : avg)
}

// Ocupación (§2.2): 100 × Σ share(sub) / Σ share(all) over the last 90 days. Each phrase with at least one subarea at
// o = 1 hands out 1 among its k subareas (1/k each); hygiene stays out of the denominator. Under 30 such phrases in the
// window there is no Ocupación yet: every value is 0 and `ready` is false (the view shows «–»). A share, not a level.
export const OCC_DAYS = 90
export const OCC_MIN = 30
const DAY = 86_400_000
// The first day (dayKey) inside the 90-day window that ends on the day of `now`.
export const occCutoff = (now: number) => dayKey(now - (OCC_DAYS - 1) * DAY)

export type Occupation = { subs: Record<string, number>; areas: Record<AreaId, number>; total: number; ready: boolean }

export const occupationOf = (store: Pick<AreasStore, 'occ'>, now: number): Occupation => {
  const from = occCutoff(now)
  const raw: Record<string, number> = {}
  let total = 0
  for (const [day, subs] of Object.entries(store.occ ?? {})) {
    if (day < from) continue
    for (const [id, share] of Object.entries(subs)) {
      if (!SUB_IDS.has(id) || !(share > 0)) continue
      raw[id] = (raw[id] ?? 0) + share
      total += share
    }
  }
  const ready = total >= OCC_MIN
  const subs: Record<string, number> = {}
  const areas = {} as Record<AreaId, number>
  for (const area of AREAS) areas[area.id] = 0
  for (const sub of SUBAREAS) {
    const pct = ready ? (100 * (raw[sub.id] ?? 0)) / total : 0
    subs[sub.id] = Math.round(pct)
    areas[sub.area] += pct
  }
  // The area is rounded after adding its subareas.
  for (const area of AREAS) areas[area.id] = Math.round(areas[area.id])
  return { subs, areas, total: Math.round(total * 10) / 10, ready }
}

// [Ocupación, Expertise] per subarea and per area. The area's Ocupación is the sum of its subareas; its Expertise is
// its best subarea, without blending (breadth is not depth).
export type AreaScores = { subs: Record<string, [number, number]>; areas: Record<AreaId, [number, number]>; ready: boolean }
export type Perfil = AreaPerfil

export const areaScores = (store: Pick<AreasStore, 'x' | 'occ'>, now: number): AreaScores => {
  const occ = occupationOf(store, now)
  const subs: Record<string, [number, number]> = {}
  for (const sub of SUBAREAS) subs[sub.id] = [occ.subs[sub.id] ?? 0, expertiseOf(store.x?.[sub.id])]
  const areas = {} as Record<AreaId, [number, number]>
  for (const area of AREAS) {
    const best = Math.max(0, ...SUBAREAS.filter(sub => sub.area === area.id).map(sub => subs[sub.id]?.[1] ?? 0))
    areas[area.id] = [occ.areas[area.id] ?? 0, best]
  }
  return { subs, areas, ready: occ.ready }
}

// By Ocupación: a strong area takes at least 20 % of the work and half of the top one. One or two: specialist; three
// or more: generalist. Without Ocupación yet (under 30 phrases): «en formación», which the view reads «Sin evidencia».
export const perfilOf = (scores: AreaScores): { perfil: Perfil; fuertes: AreaId[] } => {
  const ranked = AREAS.map(area => ({ id: area.id, v: scores.areas[area.id][0] })).sort((a, b) => b.v - a.v)
  const top = ranked[0]?.v ?? 0
  if (!scores.ready || top < AREA_BASELINE.strong) return { perfil: 'en formación', fuertes: [] }
  const fuertes = ranked.filter(item => item.v >= AREA_BASELINE.strong && item.v >= top * AREA_BASELINE.relative).map(item => item.id)
  return { perfil: fuertes.length >= AREA_BASELINE.generalistFrom ? 'generalista' : 'especialista', fuertes }
}

// ── Anonymized phrases ─────────────────────────────────────────────────────────────────────────────────
// What reaches the model: one short line per prompt, without code, paths, links, emails, numbers or names.
export const PHRASE_MAX = 600

export const phraseOf = (text: string, max = PHRASE_MAX): string | null => {
  if (text.includes('<command-name>') || text.includes('<system-reminder>') || text.includes('<local-command')) return null
  // 0.8: the same cleaning as every evaluator (no key, no /masters-llave line), and any key- or token-shaped run masked before
  // the phrase reaches Haiku or the store: a company key (k1.…), a base64url run of 43+ characters (keys, tokens, secrets).
  let s = cleanPromptText(text)
    .replace(/\bk\d{1,3}\.[A-Za-z0-9_-]+/g, ' [llave] ')
    .replace(/[A-Za-z0-9_-]{43,}/g, ' [llave] ')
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
  return s.length > max ? `${s.slice(0, max - 1)}…` : s
}

// ── Local store ────────────────────────────────────────────────────────────────────────────────────────
// A phrase waiting for its reading, with when it was typed (the Ocupación needs the day).
export type Pending = { t: string; at: number }

export type AreasStore = {
  // Rubric version the store was built with: a new one starts a new deep calculation.
  v: string
  // The deep calculation is done for `v`; `cursor` is how many of its batches are already in (it resumes), and `ref`
  // the time its 90-day window was cut at, so a run resumed on another day reads the same list.
  deep: boolean
  cursor: number
  ref: number
  // Expertise: per subarea, raw counts of phrases at e = 1..6 over the whole history read.
  x: Record<string, Hist>
  // Ocupación: per day (dayKey) and subarea, the share of phrases with o = 1. Only the last 90 days are kept.
  occ: Record<string, Record<string, number>>
  // Up to three short evidence lines per subarea (readings with e ≥ 3). Local only: never sent.
  evidence: Record<string, string[]>
  // Phrases waiting for the next update (every 50 prompts).
  pending: Pending[]
  // Phrases read so far (raw count, never weighted) and when.
  phrases: number
  at: string
}

export const emptyAreas = (): AreasStore => ({ v: AREAS_RUBRIC_VERSION, deep: false, cursor: 0, ref: 0, x: {}, occ: {}, evidence: {}, pending: [], phrases: 0, at: '' })

export const AREAS_EVERY = 50
export const DEEP_CAP = 1_500
// The deep calculation reads the last 90 days complete, up to this many phrases (the newest); the rest of DEEP_CAP is
// an even sample of everything else.
export const DEEP_RECENT = 1_000
export const BATCH = 30
export const EVIDENCE_FROM = 3

// One reading of a phrase in a subarea: o (it is work of that subarea), e (Expertise 0-6) and a short evidence.
export type Reading = { s: string; o: 0 | 1; e: Depth; ev?: string }

const depthOf = (x: unknown): Depth => {
  const n = Math.round(Number(x))
  return Number.isInteger(n) && n >= 1 && n <= 6 ? (n as Depth) : 0
}

// Accepts {"r":[{"i":1,"x":[["software",1,2,"…"], …]}, …]}; anything malformed is dropped. A model used to r2 may still
// answer o = 2: any o ≥ 1 is 1. A subarea repeated in the same phrase counts once.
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
      const o: 0 | 1 = Number(item[1]) >= 1 ? 1 : 0
      const e = depthOf(item[2])
      if (o === 0 && e === 0) continue
      if (out[i]?.some(seen => seen.s === s)) continue
      const ev = typeof item[3] === 'string' && item[3].trim() !== '' ? item[3].trim().slice(0, 90) : undefined
      out[i]?.push(ev === undefined ? { s, o, e } : { s, o, e, ev })
    }
  }
  return out
}

// Adds the readings of a batch. `ats` is when each phrase was typed; `weights` what each stands for in the Ocupación
// (1 for the last 90 days, which the deep reads complete). The Expertise always adds 1 per phrase: raw, never weighted.
// Days older than the window are dropped here, and occupationOf filters again when it reads.
export const addReadings = (store: AreasStore, readings: readonly Reading[][], ats: readonly number[], now: number, weights: readonly number[] = []): AreasStore => {
  const from = occCutoff(now)
  const next: AreasStore = { ...store, x: { ...store.x }, occ: {}, evidence: { ...store.evidence } }
  for (const [day, subs] of Object.entries(store.occ ?? {})) if (day >= from) next.occ[day] = { ...subs }
  readings.forEach((phrase, i) => {
    const day = dayKey(ats[i] ?? now)
    // k = the subareas of this phrase with o = 1; each takes 1/k.
    const busy = phrase.filter(reading => reading.o === 1)
    if (busy.length > 0 && day >= from) {
      const share = (weights[i] ?? 1) / busy.length
      const subs = next.occ[day] ?? {}
      for (const reading of busy) subs[reading.s] = Math.round(((subs[reading.s] ?? 0) + share) * 1000) / 1000
      next.occ[day] = subs
    }
    for (const reading of phrase) {
      if (reading.e > 0) {
        const old = next.x[reading.s] ?? [0, 0, 0, 0, 0, 0]
        const hist: Hist = [old[0] ?? 0, old[1] ?? 0, old[2] ?? 0, old[3] ?? 0, old[4] ?? 0, old[5] ?? 0]
        hist[(reading.e - 1) as 0 | 1 | 2 | 3 | 4 | 5] += 1
        next.x[reading.s] = hist
      }
      if (reading.ev !== undefined && reading.e >= EVIDENCE_FROM) next.evidence[reading.s] = [reading.ev, ...(next.evidence[reading.s] ?? [])].slice(0, 3)
    }
  })
  next.phrases = (store.phrases ?? 0) + readings.length
  next.at = new Date(now).toISOString()
  return next
}

// Even sample of `cap` items across a list (oldest to newest); the weight is what each one stands for.
export const sampleEven = <T,>(items: readonly T[], cap = DEEP_CAP): { picked: T[]; weight: number } => {
  if (cap <= 0) return { picked: [], weight: 1 }
  if (items.length <= cap) return { picked: [...items], weight: 1 }
  const picked = Array.from({ length: cap }, (_, i) => items[Math.floor((i * items.length) / cap)] as T)
  return { picked, weight: Math.round((items.length / cap) * 1000) / 1000 }
}

// What the deep calculation reads: the last 90 days complete (up to DEEP_RECENT, the newest) and the rest of the
// history evenly sampled up to DEEP_CAP. Oldest first; `w` is the Ocupación weight of each phrase.
export type Picked = Seen & { w: number }
export const deepPick = (seen: readonly Seen[], ref: number, cap = DEEP_CAP, recentCap = DEEP_RECENT): Picked[] => {
  const from = occCutoff(ref)
  const sorted = [...seen].sort((a, b) => a.at - b.at)
  const recent = sorted.filter(item => dayKey(item.at) >= from)
  const keep = recent.slice(Math.max(0, recent.length - recentCap))
  const rest = [...sorted.filter(item => dayKey(item.at) < from), ...recent.slice(0, recent.length - keep.length)]
  const { picked, weight } = sampleEven(rest, cap - keep.length)
  return [...picked.map(item => ({ ...item, w: weight })), ...keep.map(item => ({ ...item, w: 1 }))]
}

// ── What leaves the machine ────────────────────────────────────────────────────────────────────────────
// Scores only: [Ocupación, Expertise] per area and subarea, the profile and the rubric version. Never phrases or evidence.
export type { AreasPayload }

export const areasPayload = (store: AreasStore, now = Date.now()): AreasPayload => {
  const scores = areaScores(store, now)
  const { perfil, fuertes } = perfilOf(scores)
  const s = Object.fromEntries(Object.entries(scores.subs).filter(([, pair]) => pair[0] > 0 || pair[1] > 0))
  return { v: `${store.v}.${AREA_BASELINE.id}`, listo: store.deep, perfil, fuertes, a: scores.areas, s, frases: Math.round(store.phrases ?? 0) }
}

// ── Transcript scan for the deep calculation ───────────────────────────────────────────────────────────
// Same reading as the 60-day sweep (backfill.ts), without the date limit: every human prompt ever typed.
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

// Oldest first, each phrase once (at its first time).
export const uniquePhrases = (seen: readonly Seen[]): Seen[] => {
  const keep = new Set<string>()
  return [...seen].sort((a, b) => a.at - b.at).filter(item => {
    const key = item.text.toLowerCase()
    if (keep.has(key)) return false
    keep.add(key)
    return true
  })
}

// ── Calendar: deep once per rubric version, then every 50 prompts ──────────────────────────────────────
type Paths = { projects: string; sep: string }
const CHUNK = 4 * 1024 * 1024
let busy = false

// A queued phrase from r2 was a bare string: it keeps its text and takes `now` as its day.
export const pendingOf = (list: unknown, now: number): Pending[] =>
  (Array.isArray(list) ? list : []).flatMap((item): Pending[] => {
    if (typeof item === 'string') return item === '' ? [] : [{ t: item, at: now }]
    const t = (item as { t?: unknown } | null)?.t
    const at = Number((item as { at?: unknown } | null)?.at)
    return typeof t === 'string' && t !== '' ? [{ t, at: Number.isFinite(at) ? at : now }] : []
  })

export async function readAreas($: EngineInterface): Promise<AreasStore> {
  const store = ((await $.store.get('areas')) as Partial<AreasStore> | undefined) ?? emptyAreas()
  // A new rubric: the readings are not comparable any more, so they start over with a deep calculation.
  if (store.v !== AREAS_RUBRIC_VERSION) return { ...emptyAreas(), pending: pendingOf(store.pending, Date.now()) }
  return { ...emptyAreas(), ...store, pending: pendingOf(store.pending, Date.now()) }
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

// What the mod spends on the model, per day: the «consumo» bucket that `ask` below fills for every call of the mod.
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

// 0.9.2 (CR9): every call of the mod to a model goes through here, register.tsx's included (it imports this one): it counts calls,
// tokens and cache reads and writes in `consumo`. A function declaration on purpose: the engine follows `$` into an imported one.
export async function ask($: EngineInterface, request: Parameters<EngineInterface['model']['complete']>[0]) {
  const result = await $.model.complete(request)
  try {
    const spend = ((await $.store.get('consumo')) as Record<string, Bucket> | undefined) ?? {}
    await $.store.set('consumo', addSpend(spend, result.usage, Date.now()))
  } catch {
    // Counting the cost never breaks the call.
  }

  return result
}

// Haiku 5.5 thinks even on low effort (~55 tokens per phrase on the reference set): the cap leaves room for it.
export async function classify($: EngineInterface, phrases: readonly string[]): Promise<Reading[][] | undefined> {
  const result = await ask($, { model: 'haiku', prompt: areasPrompt(phrases), maxTokens: 1_800 + phrases.length * 90, effort: 'low', timeoutMs: 120_000 }).catch(() => undefined)
  if (result?.isAnswered !== true) return undefined
  return parseAnswer(result.text, phrases.length)
}

async function scanAll($: EngineInterface, paths: Paths): Promise<Seen[]> {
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

// The first calculation: the last 90 days complete and the rest of the local history evenly sampled, up to 1 500
// phrases, in batches of 30. Every open session runs a copy of the mod, so the first takes a lock in the shared store
// and the rest skip. The window is cut at `ref`, kept in the store, so a run resumed on another day reads the same list.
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
    if (!(store.ref > 0)) {
      store = { ...store, ref: Date.now(), cursor: 0 }
      await $.store.set('areas', store)
    }
    const ref = store.ref
    const picked = deepPick((await scanAll($, paths)).filter(item => item.at <= ref), ref)
    for (let at = store.cursor * BATCH; at < picked.length; at += BATCH) {
      const batch = picked.slice(at, at + BATCH)
      const readings = await classify($, batch.map(item => item.text))
      // A refused or broken answer stops here; the next session resumes at the same batch.
      if (readings === undefined) {
        await $.store.set('areasFallo', Date.now())
        return
      }
      store = addReadings(await readAreas($), readings, batch.map(item => item.at), Date.now(), batch.map(item => item.w))
      store.cursor += 1
      await $.store.set('areas', store)
      await $.store.set('areasEnCurso', Date.now() + Math.random())
    }
    // What was typed after `ref` stays in the queue for the next update.
    const latest = await readAreas($)
    await $.store.set('areas', { ...store, deep: true, cursor: 0, pending: latest.pending.filter(item => item.at > ref) })
  } finally {
    busy = false
    await $.store.set('areasEnCurso', 0)
  }
}

// 0.12: the phrases of another part of Claude (Cowork, chat: fuentes.ts), once per day of use and only after the deep calculation. At most 300.
export async function areasSuma($: EngineInterface, seen: readonly Seen[], now = Date.now()): Promise<boolean> {
  if (busy || !(await readAreas($)).deep) return false
  const frases = uniquePhrases(seen.flatMap(item => { const text = phraseOf(item.text); return text === null || dayKey(item.at) < occCutoff(now) ? [] : [{ at: item.at, text }] }))
  const { picked } = sampleEven(frases, 300)
  busy = true
  try {
    for (let at = 0; at < picked.length; at += BATCH) {
      const batch = picked.slice(at, at + BATCH)
      const readings = await classify($, batch.map(item => item.text))
      if (readings === undefined) return false
      await $.store.set('areas', addReadings(await readAreas($), readings, batch.map(item => item.at), now))
    }

    return true
  } finally {
    busy = false
  }
}

// Live: each person's prompt queues its phrase with its time; at 50 the queue is read (only after the deep calculation).
export async function areasObserve($: EngineInterface, text: string, now = Date.now()) {
  const phrase = phraseOf(text)
  if (phrase === null) return false
  const store = await readAreas($)
  const pending = [...store.pending, { t: phrase, at: now }].slice(-2 * AREAS_EVERY)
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
      const readings = await classify($, batch.map(item => item.t))
      if (readings === undefined) {
        // Nothing lost: what was not read goes back to the queue.
        const back = await readAreas($)
        await $.store.set('areas', { ...back, pending: [...pending.slice(at), ...back.pending].slice(-2 * AREAS_EVERY) })
        return false
      }
      next = addReadings(await readAreas($), readings, batch.map(item => item.at), Date.now())
      await $.store.set('areas', next)
    }
    return true
  } finally {
    busy = false
  }
}
