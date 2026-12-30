export type Category = 'herramienta' | 'estructura' | 'sistema' | 'valor'
export type Evaluator = 'codigo' | 'haiku' | 'sonnet'
export type MetricResult = { id: string; category: Category; level: number | null; value?: number; evaluator: Evaluator; model: string; at: string; potential?: number | null }
export type Recommendation = { category: Category; text: string; evaluator: Evaluator; model: string; at: string }
// The person's real level: what they have shown they can do on their good days, not today's average.
export type Potential = {
  score: number
  tier: string
  categories: Record<Category, number | null>
  // 0 to 1: how much evidence stands behind it (substantive days seen in 60).
  confidence: number
  // Score 80+ with confidence 0.75+.
  crack: boolean
  // Metrics whose level met the recurrence rule today (10 days in 60, 3 of them inside 15 calendar days).
  recurrent: number
}
export type MastersProfile = {
  email: string
  score: number
  tier: string
  categories: Record<Category, number | null>
  metrics: MetricResult[]
  recommendations: Recommendation[]
  summary: string
  // Prompts and active days behind the averages (the last 10 days of use).
  prompts: number
  days: number
  // Each category's score on each of those days, oldest first.
  trend: Record<Category, (number | null)[]>
  potential: Potential | null
  // Today's recurrent maximum per metric, for the 180-day memory.
  realToday: Record<string, number>
  // 0.8.0: the scale this profile was read on («0.8»). Day entries of the score log carry it too (ScoreLog.escala).
  escala?: string
  updatedAt: string
}
// Tokens the mod itself spent on its evaluations (Haiku, Sonnet), last 30 days. Admins see it as a hidden column.
export type Consumo = { entrada: number; salida: number; cache_leida: number; cache_escrita: number; llamadas: number; dias: number }
// What leaves the machine from the talent X-ray: the pair's name, the two top archetypes and the 0-100 score per archetype.
// Never the evidence nor any prompt. listo = enough points and days to show it.
export type TeamTalent = { listo: boolean; par: string | null; top: string[]; puntajes: Record<string, number> }
// areas: what leaves the machine from the business areas (hooks/areas.ts): [hace, apto] 0-100 per area and subarea,
// the profile, the strong areas, the rubric version and how many phrases stand behind it. Never phrases nor evidence.
// listo = the deep calculation over the whole history is done.
export type AreaPerfil = 'especialista' | 'generalista' | 'en formación'
export type AreasPayload = { v: string; listo: boolean; perfil: AreaPerfil; fuertes: string[]; a: Record<string, [number, number]>; s: Record<string, [number, number]>; frases: number }
// The group's view, from Supabase: names only, never emails.
// metricas: every metric of the person as [momento actual, nivel real].
// 0.7.0: the profile 100x combined from all the accounts of one person (uso sumado + mejor nivel de texto). When present,
// the ranking orders by `puntaje` and marks the name with the «Varias cuentas» icon. `cuentas` = how many accounts it joins.
// 0.11: `real` = the combined real level, what the ranking orders by (older senders lack it: then `puntaje`).
export type TeamCombinado = { puntaje: number; real?: number; nivel?: string; categorias?: Record<Category, number | null>; cuentas: number }
// 0.8.0: the shape of a person's Expertise (hooks/perfil.ts): I, T, Pi, Peine, Generalista or none, and the area ids behind it.
export type TeamPerfil = { forma: 'I' | 'T' | 'Pi' | 'Peine' | 'Generalista' | null; areas: string[] }
// 0.11 `dia`: the day of the row on the server (YYYY-MM-DD).
// 0.12 `id`: the row's persona_k, only in memory and in the local cache (never in the page); `impacto`: 0-100 from the published results.
// 0.12 `historia`: every figure over time, written by columns (hooks/historia.ts).
export type Historia = { v: string; d: string[]; s: Record<string, string>; x?: string[] }
export type TeamPerson = { historia?: Historia; id?: string; impacto?: number; dia?: string; nombre: string; puntaje: number; nivel: string; categorias: Record<Category, number | null>; potencial: { puntaje?: number; nivel?: string; categorias?: Record<Category, number | null>; confianza?: number; crack?: boolean } | null; dias: number; yo: boolean; metricas?: Record<string, [number | null, number | null]>; licencia?: string | null; recomendaciones?: { categoria: Category; texto: string }[]; resumen?: string | null; talento?: TeamTalent | null; consumo?: Consumo | null; areas?: AreasPayload | null; combinado?: TeamCombinado | null; perfil?: TeamPerfil | null }
export type Team = {
  // The company's name and its ranking's name, both from the server: «ISMO Motors», «Ranking ISMO Motors».
  empresa?: string
  ranking?: string
  // True for owners and admins of the Claude organization: the ranking opens each member's full view.
  admin?: boolean
  corte: string
  personas: TeamPerson[]
  metricas: Record<string, { media: number | null; master: string | null; master_nivel: number | null }>
  categorias: Record<Category, { media: number | null; master: string | null; master_nivel?: number | null }>
  // 0.7.0: the rows are sealed with the company key. `sin-llave`: this computer has no key; `no-coincide`: rows came but
  // none opened with it. `omitidas`: rows that did not open and were ignored.
  estado?: 'sin-llave' | 'no-coincide'
  omitidas?: number
  // 0.7.1, the «100x» tab: `anonimo` = built from the anonymous copies (no name, real level, days, talent nor areas:
  // the page does not draw what is missing); `organizaciones` = each row is a client organization, not a person.
  anonimo?: boolean
  organizaciones?: boolean
}
// The band's nudge: a celebration or one thing to try.
// tip: a piece of advice (shown as «Tip: …»); otherwise a celebration with its icon.
export type BandNudge = { icon: string; text: string; tip?: boolean }
declare module 'claude-code' { interface PluginState { 'x100-masters': { profile: MastersProfile | null; nudge: BandNudge | null; paneTab: string; ver100x: { col: string; desc: boolean; org: string | null }; datos100x: number; versionAviso: string | null; empresaAviso: string | null; artefacto: string | null; impactoVer: number } } }
