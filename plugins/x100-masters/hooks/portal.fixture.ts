// Synthetic, anonymized data for the portal: tests and screenshots only, never loaded by the mod.
// Names are invented («Persona 001»); no email, no organization id.
import { ALL_METRICS, CATEGORIES } from './rubric'
import { ARCHETYPES, PAIRS } from './talent'
import { talentProfile } from './talent-score'
import type { TalentStore } from './talent-score'
import { AREAS, SUBAREAS } from './areas'
import type { AreasPayload, Category, MastersProfile, Team, TeamPerson } from '../types'
import type { CopiaAbierta } from './global'
import { idiomaActual } from './i18n'
import type { Idioma } from './i18n'

// A small deterministic generator, so every run draws the same team.
const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

const FIRST = ['Ana', 'Luis', 'Marta', 'Jorge', 'Sofía', 'Diego', 'Elena', 'Raúl', 'Paula', 'Iván', 'Carla', 'Hugo', 'Nora', 'Pablo', 'Lucía', 'Omar']
const LAST = ['Ríos', 'Vega', 'Soto', 'Mora', 'Lara', 'Cruz', 'Peña', 'Gil', 'Rojas', 'Luna', 'Campos', 'Ibarra']
const TIERS = ['Inicial', 'Básico', 'Competente', 'Avanzado', 'Experto']
const tierOf = (score: number) => TIERS[Math.min(4, Math.floor(score / 20))] ?? 'Inicial'
const round1 = (n: number) => Math.round(n * 10) / 10

// The summary and the advice the model writes are generated in the person's language (and stay in it): the sample has one
// version per registered language, so a page in English does not open with Spanish text. A language without its own falls to Spanish.
const CATEGORY_WORD: Record<Idioma, Record<Category, string>> = {
  es: { herramienta: 'herramienta', estructura: 'estructura', sistema: 'sistema', valor: 'valor' },
  en: { herramienta: 'tool', estructura: 'structure', sistema: 'system', valor: 'value' },
  pt: { herramienta: 'ferramenta', estructura: 'estrutura', sistema: 'sistema', valor: 'valor' },
  fr: { herramienta: 'outil', estructura: 'structure', sistema: 'système', valor: 'valeur' },
}
const SAMPLE_TEXT: Partial<Record<Idioma, { summary: string; advice: (category: string) => string }>> = {
  es: { summary: 'Resumen sintético: usa Claude a diario, estructura bien y le falta medir el impacto en negocio.', advice: category => `Recomendación sintética para ${category}: pide a Claude un plan con criterios de terminado antes de ejecutar.` },
  en: { summary: 'Synthetic summary: uses Claude every day, structures requests well and still needs to measure the business impact.', advice: category => `Synthetic advice for ${category}: ask Claude for a plan with done criteria before it executes.` },
}
const sampleText = (lang: Idioma) => SAMPLE_TEXT[lang] ?? SAMPLE_TEXT.es!

// Business areas: one to four areas the person works in, the rest low. 15 % still calculating.
const areasOf = (k: number): AreasPayload => {
  const next = rng(k * 31 + 5)
  const focus = new Set([...AREAS].sort(() => next() - 0.5).slice(0, 1 + Math.floor(next() * 4)).map(area => area.id))
  const s: Record<string, [number, number]> = {}
  for (const sub of SUBAREAS) {
    const hace = focus.has(sub.area) ? Math.round(20 + next() * 70) : next() > 0.7 ? Math.round(next() * 30) : 0
    s[sub.id] = [hace, Math.min(100, hace + Math.round(next() * 20))]
  }
  const a: Record<string, [number, number]> = {}
  for (const area of AREAS) {
    const subs = SUBAREAS.filter(sub => sub.area === area.id).map((sub): [number, number] => s[sub.id] ?? [0, 0]).sort((x, y) => y[0] - x[0])
    const b: [number, number] = subs[0] ?? [0, 0]
    const c: [number, number] = subs[1] ?? [0, 0]
    a[area.id] = [Math.round(b[0] + ((100 - b[0]) * c[0]) / 200), Math.round(b[1] + ((100 - b[1]) * c[1]) / 200)]
  }
  const top = Math.max(...Object.values(a).map(v => v[0]))
  const fuertes = AREAS.filter(area => (a[area.id]?.[0] ?? 0) >= 35 && (a[area.id]?.[0] ?? 0) >= top / 2).map(area => area.id)
  const perfil: AreasPayload['perfil'] = top < 35 ? 'en formación' : fuertes.length >= 3 ? 'generalista' : 'especialista'
  return { v: 'r4.b4', listo: next() > 0.15, perfil, fuertes, a, s, frases: Math.round(100 + next() * 1400) }
}

const person = (k: number, next: () => number, me: boolean, lang: Idioma): TeamPerson => {
  const skill = 0.15 + next() * 0.8
  const metricas: Record<string, [number | null, number | null]> = {}
  for (const metric of ALL_METRICS) {
    const now = Math.max(1, Math.min(5, round1(1 + skill * 4 * (0.6 + next() * 0.6))))
    metricas[metric.id] = [now, Math.min(5, round1(now + next() * 1.2))]
  }
  const cat = (c: Category, at: 0 | 1) => {
    const ids = ALL_METRICS.filter(metric => metric.category === c).map(metric => metricas[metric.id]?.[at] ?? 1)
    return Math.round(((ids.reduce((t, v) => t + (v ?? 1), 0) / ids.length - 1) / 4) * 100)
  }
  const categorias = Object.fromEntries(CATEGORIES.map(c => [c, cat(c, 0)])) as Record<Category, number | null>
  const reales = Object.fromEntries(CATEGORIES.map(c => [c, cat(c, 1)])) as Record<Category, number | null>
  const puntaje = Math.round(CATEGORIES.reduce((t, c) => t + (categorias[c] ?? 0), 0) / 4)
  const real = Math.round(CATEGORIES.reduce((t, c) => t + (reales[c] ?? 0), 0) / 4)
  const order = [...ARCHETYPES].sort(() => next() - 0.5)
  const puntajes = Object.fromEntries(ARCHETYPES.map(a => [a.id, Math.round(next() * 70)]))
  const [a, b] = [order[0]!, order[1]!]
  puntajes[a.id] = 100
  puntajes[b.id] = 70 + Math.round(next() * 25)
  const ids = ARCHETYPES.map(item => item.id)
  const pairKey = ids.indexOf(a.id) < ids.indexOf(b.id) ? `${a.id}+${b.id}` : `${b.id}+${a.id}`
  const ready = next() > 0.15
  return {
    nombre: me ? 'Persona Tú' : `${FIRST[k % FIRST.length]} ${LAST[(k * 7) % LAST.length]} ${String(k + 1).padStart(3, '0')}`,
    puntaje,
    nivel: tierOf(puntaje),
    categorias,
    potencial: { puntaje: real, nivel: tierOf(real), categorias: reales, confianza: round1(0.4 + next() * 0.6), crack: real >= 80 },
    dias: 3 + Math.floor(next() * 40),
    yo: me,
    metricas,
    licencia: next() > 0.7 ? 'premium' : 'standard',
    recomendaciones: CATEGORIES.map(c => ({ categoria: c, texto: sampleText(lang).advice((CATEGORY_WORD[lang] ?? CATEGORY_WORD.es)[c]) })),
    resumen: sampleText(lang).summary,
    talento: ready ? { listo: true, par: PAIRS[pairKey]?.name ?? null, top: [a.id, b.id], puntajes } : { listo: false, par: null, top: [], puntajes: {} },
    areas: areasOf(k),
    consumo: { entrada: Math.round(next() * 900_000), salida: Math.round(next() * 90_000), cache_leida: Math.round(next() * 2_000_000), cache_escrita: Math.round(next() * 200_000), llamadas: Math.round(next() * 300), dias: 30 },
  }
}

// A team of `size` people; the person at `me` is the viewer.
// `lang`: the language their summary and advice were written in (default: the language in force).
export const syntheticTeam = (size: number, admin: boolean, me = 2, lang: Idioma = idiomaActual()): Team => {
  const next = rng(size * 7919 + (admin ? 1 : 0))
  // Members get what the server's `equipo` sends them: no summary, advice nor consumption (0008).
  const personas = Array.from({ length: size }, (_, k) => person(k, next, k === me, lang)).map(p => (admin ? p : { ...p, resumen: null, recomendaciones: [], consumo: null }))
  const metricas = Object.fromEntries(
    ALL_METRICS.map(metric => {
      const vals = personas.map(p => p.metricas?.[metric.id]?.[0] ?? null).filter((v): v is number => v !== null)
      const best = personas.reduce((top, p) => ((p.metricas?.[metric.id]?.[1] ?? 0) > (top.metricas?.[metric.id]?.[1] ?? 0) ? p : top), personas[0]!)
      return [metric.id, { media: vals.length === 0 ? null : round1(vals.reduce((t, v) => t + v, 0) / vals.length), master: best.nombre, master_nivel: best.metricas?.[metric.id]?.[1] ?? null }]
    }),
  )
  const categorias = Object.fromEntries(
    CATEGORIES.map(c => {
      const vals = personas.map(p => p.categorias[c] ?? 0)
      return [c, { media: Math.round(vals.reduce((t, v) => t + v, 0) / vals.length), master: personas[0]!.nombre, master_nivel: 4.6 }]
    }),
  ) as Team['categorias']
  return { empresa: 'Empresa Demo', ranking: 'Ranking Empresa Demo', admin, corte: '2026-11-28', personas, metricas, categorias }
}

// The viewer's own profile, taken from their row of the team.
export const syntheticProfile = (team: Team | null): MastersProfile => {
  const me = team?.personas.find(p => p.yo) ?? person(0, rng(11), true, idiomaActual())
  const next = rng(42)
  return {
    email: '',
    score: me.puntaje,
    tier: me.nivel,
    categories: me.categorias,
    metrics: ALL_METRICS.map(metric => ({ id: metric.id, category: metric.category, level: me.metricas?.[metric.id]?.[0] ?? null, potential: me.metricas?.[metric.id]?.[1] ?? null, evaluator: metric.evaluator, model: '', at: '' })),
    recommendations: (me.recomendaciones ?? []).map(rec => ({ category: rec.categoria, text: rec.texto, evaluator: 'sonnet' as const, model: '', at: '' })),
    summary: me.resumen ?? '',
    prompts: 1240,
    days: 10,
    trend: Object.fromEntries(CATEGORIES.map(c => [c, Array.from({ length: 10 }, () => Math.round(30 + next() * 50))])) as MastersProfile['trend'],
    potential: { score: me.potencial?.puntaje ?? me.puntaje, tier: me.potencial?.nivel ?? me.nivel, categories: me.potencial?.categorias ?? me.categorias, confidence: 0.8, crack: false, recurrent: 12 },
    realToday: {},
    updatedAt: '',
  }
}

// A talent X-ray with enough points and days to be shown.
export const syntheticTalent = () => {
  const store: TalentStore = { days: {}, evidence: { builder: ['Pidió un tablero con criterios de terminado.'] } }
  for (let d = 0; d < 12; d++)
    store.days[`2026-11-${String(10 + d).padStart(2, '0')}`] = { w: { builder: 5, strategist: 4, data: 2, planner: 1.5, creative: 1, connector: 0.8 }, total: 14, n: 20, c: 9 }
  return talentProfile(store)
}

// Expertise levels 0-5 for the anonymous copy, one pattern per shape of the profile: I, T, Pi, Peine, Generalista, no
// shape (a single middle area), still calculating (nothing) and a doctoral specialist.
const areaLevels = (pattern: number): { a: Record<string, number>; s: Record<string, number> } => {
  const shapes: Record<string, number>[] = [
    { finanzas: 4 },
    { ventas: 3, ingenieria: 2, operaciones: 2 },
    { ingenieria: 4, producto: 3, rd: 1 },
    { growth: 3, ventas: 4, finanzas: 3, rd: 2 },
    { talento: 2, operaciones: 2, growth: 2, rd: 1 },
    { ventas: 2 },
    {},
    { ingenieria: 5, ventas: 1 },
  ]
  const a = shapes[pattern % shapes.length] ?? {}
  const s: Record<string, number> = {}
  for (const sub of SUBAREAS) {
    const level = a[sub.area]
    if (level !== undefined && level > 0 && s[sub.id] === undefined && Object.keys(s).filter(id => SUBAREAS.find(x => x.id === id)?.area === sub.area).length < 2) s[sub.id] = Math.max(1, level - (Object.keys(s).length % 2))
  }
  return { a, s }
}

// Invented client organizations for the «100x» tab, as global.ts has them once opened: per person a copy from five
// weeks ago and one from two days ago (score, categories and one level per metric; never a name). Deterministic.
export const SYNTHETIC_ORGS: [string, number][] = [['Acme Zorros', 14], ['Beta Delfines', 9], ['Gamma Halcones', 6]]
export const syntheticCopias = (hoy: string, orgs: [string, number][] = SYNTHETIC_ORGS): CopiaAbierta[] => {
  const day = (back: number) => new Date(Date.parse(`${hoy}T00:00:00Z`) - back * 86_400_000).toISOString().slice(0, 10)
  const hex = (n: number) => n.toString(16).padStart(32, '0')
  return orgs.flatMap(([org, size], o) => {
    const next = rng(o * 104729 + 17)
    const empresa = `00000000-0000-4000-8000-${String(o + 1).padStart(12, '0')}`
    return Array.from({ length: size }, (_, k) => {
      const skill = 0.2 + o * 0.08 + next() * 0.6
      return [35, 2].map((back, at) => {
        const niveles: Record<string, number> = {}
        for (const metric of ALL_METRICS) niveles[metric.id] = Math.max(1, Math.min(5, round1(1 + (skill + at * 0.05) * 4 * (0.6 + next() * 0.6))))
        const cat = (c: Category) => {
          const ids = ALL_METRICS.filter(metric => metric.category === c).map(metric => niveles[metric.id] ?? 1)
          return Math.round(((ids.reduce((t, v) => t + v, 0) / ids.length - 1) / 4) * 100)
        }
        const categorias = Object.fromEntries(CATEGORIES.map(c => [c, cat(c)])) as Record<Category, number | null>
        const puntaje = Math.round(CATEGORIES.reduce((t, c) => t + (categorias[c] ?? 0), 0) / 4)
        // Schema /6: the real level, the DNA column and Expertise levels per area, only on the recent copy; the old one
        // (35 days back) stays /5-shaped so both generations open together.
        const recent = at === 1
        const real = Math.min(100, puntaje + Math.round(next() * 18))
        const ids = ARCHETYPES.map(item => item.id)
        const first = ids[Math.floor(next() * ids.length)] ?? 'builder'
        const second = ids[(ids.indexOf(first) + 1 + Math.floor(next() * (ids.length - 1))) % ids.length] ?? 'data'
        const pair = PAIRS[ids.indexOf(first) < ids.indexOf(second) ? `${first}+${second}` : `${second}+${first}`]?.name ?? null
        return {
          empresa,
          org,
          seudo: hex((o + 1) * 100000 + k * 7919 + 13),
          puntaje,
          nivel: tierOf(puntaje),
          categorias,
          niveles,
          dia: day(back),
          potencial: recent ? { puntaje: real, nivel: tierOf(real), confianza: round1(0.4 + next() * 0.6) } : null,
          talento: recent && (k + o) % 6 !== 5 ? { listo: true, par: pair, top: [first, second] } : null,
          areas: recent ? { v: 'r3.b3', ...areaLevels((k + o * 3) % 8) } : null,
        }
      })
    }).flat()
  })
}
