// «Tu AI Score» by The 100x Co: the web icon, one Spiderweb Chart per category, the talent X-ray and the portal.
// Visual first: shapes, motion and headlines on screen; the dense detail lives in the hover cards.
// Two webs per spider: today (the recent average) and the real level (what the person showed on good days).
// 100x look: graphite paper, hairlines, one blue accent, warm gold for the real level, slow motion.
import { ALL_METRICS, CATEGORIES, levelNumber } from './rubric'
import { UNMEASURED_FIELD } from './score'
import { BASELINE } from './baseline'
import { c, conIdioma, fmt, idiomaActual, localeDe, NOMBRE_IDIOMA, numero, registrados, t } from './i18n'
import { banderaDe } from './i18n/banderas'
import { idiomasDeTextos } from './i18n/texto'
import type { Idioma } from './i18n'
import type { Category, MastersProfile, MetricResult, Team, TeamPerson } from '../types'
import { ARCHETYPES } from './talent'
import type { ArchetypeId } from './talent'
import { EVO_CSS, EVO_JS, evoSwitch } from './evolucion'
import { CATEGORY_TONE } from './global-view'
import { ARCHETYPE_COLOR, archetypeIcon, areaIcon, candadoIcon, columnaIcon, COLUMNAS_ICONO, variasCuentasIcon } from './icons'
import type { TalentProfile } from './talent-score'
// areas: business-area bars and the team's consolidated view (hooks/areas-view.ts); the filter registers from register.tsx.
import { HASH_JS, TAB_100X, equiposGlobal, ranking100x } from './global-portal'
import { diccionarioPerfil, nivelesDe, perfilDe } from './perfil'
import type { Global } from './global'
import { areasAssets, areasPortalFilter, areasSection, areasTeamSection, clip, tipList } from './areas-view'
import type { AreasPayload } from './areas'
import { AREAS } from './areas'
import type { Propio } from './lecturas-view'
import { LECTURAS_CSS, pieOtras, seccionesPropias, tiraLecturas } from './lecturas-view'
import { AREAS_RUBRIC_VERSION } from './areas-rubric'
import { VERSION } from './version'

const PAPER = '#0D0E11'
const CARD = '#15171A'
const INK = '#E6E8EA'
const INK_2 = '#A9ADB1'
const INK_3 = '#84888E'
const HAIR = '#24272A'
const HAIR_2 = '#3A3E43'
const ACCENT = '#6D92D6'
const WARM = '#E9D25B'
// The group's Master on each axis: a small mint dot.
const MINT = '#4FD1A5'
const SANS = `'Host Grotesk','Segoe UI',system-ui,sans-serif`
const MONO = `'Geist Mono',ui-monospace,Consolas,monospace`

// Hilo E reference rings on every Spiderweb Chart: Junior and Senior, a thin dotted line in ink 3, no fill.
// Dimension view: radius level / 5. Category view: radius percent / 100.
export const RING_NAMES = ['Junior', 'Senior'] as const
const RING_STYLE = `fill="none" stroke="${INK_3}" stroke-width="1" stroke-dasharray="1.5 3" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"`
export const dimensionRings = (id: string): [number, number] | null => {
  const item = BASELINE.dimensions[id]
  return item === undefined ? null : [item.junior.level, item.senior.level]
}
export const categoryRings = (id: string): [number, number] | null => {
  const item = (BASELINE.categories as Record<string, (typeof BASELINE.categories)[Category] | undefined>)[id]
  return item === undefined ? null : [item.junior.percent, item.senior.percent]
}
// What the portal page needs to draw the same rings in the team and member charts, and the segment cuts.
export const baselineForPage = () => ({
  dims: Object.fromEntries(Object.keys(BASELINE.dimensions).map(id => [id, dimensionRings(id)])),
  cats: Object.fromEntries(CATEGORIES.map(category => [category, categoryRings(category)])),
  segments: { top: BASELINE.segments.top, low: BASELINE.segments.low },
})

// 0.8.0: every visible text of the portal comes from the dictionary of the language in force, read when it is needed
// (never at import). P = the server-side texts, W = the texts the page script also needs (they travel in the page).
const P = () => t().portal
const W = () => t().portal.web
export const title = () => P().title
export const byline = () => P().byline
export const realName = () => W().realName
export const nowName = () => W().nowName
export const realAbout = () => P().realAbout
export const realUnsure = () => P().realUnsure
export const nowAbout = () => P().nowAbout
// The names of content (categories, dimensions, levels) are read from c() at build time.
const catName = (category: Category) => c().categorias[category].nombre
const catAbout = (category: Category) => c().categorias[category].about
const quote = (text: string) => fmt(W().quote, { text })
// «Nivel 7 · AI Master nivel 1»; «–» without a number.
const levelLabel = (score: number | null | undefined) => (typeof score !== 'number' || !Number.isFinite(score) ? '–' : fmt(W().levelLabel, { n: levelNumber(score), name: c().niveles[levelNumber(score) - 1] ?? '' }))

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const NL = String.fromCharCode(10)
const f = (n: number) => n.toFixed(1)
const lvl = (n: number | null | undefined) => (n === null || n === undefined ? '–' : n.toFixed(1))
// Full names everywhere; long ones are cut with CSS ellipsis in the page, never shortened here.
const who = (name: string | null | undefined) => (name === null || name === undefined || name === '' ? '–' : name)

// The headlines: five per category, said of the person («Mi nivel») and, in `headlinesThem`, of another person (their
// sheet, drawn by the page script).
export const headline = (category: Category, percent: number | null) => (percent === null ? W().noData : (P().headlines[category][Math.min(4, Math.floor(percent / 20))] ?? ''))

// The button: a hairline spider web that turns slowly, a blue node pulsing on its outer ring.
export const webIcon = (size = 22) => {
  const c = 12
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2
    return `<line x1="${c}" y1="${c}" x2="${f(c + Math.cos(a) * 10.5)}" y2="${f(c + Math.sin(a) * 10.5)}"/>`
  }).join('')
  const ring = (r: number) =>
    `<polygon points="${Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2
      const sag = i % 2 === 0 ? r : r * 0.9
      return `${f(c + Math.cos(a) * sag)},${f(c + Math.sin(a) * sag)}`
    }).join(' ')}"/>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}">
<g fill="none" stroke="${INK_2}" stroke-width=".7" stroke-linejoin="round">
<g>${spokes}${ring(3)}${ring(6)}${ring(9)}<animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="48s" repeatCount="indefinite"/></g>
</g>
<circle cx="21" cy="12" r="1.3" fill="${ACCENT}"><animate attributeName="opacity" values=".25;1;.25" dur="2.8s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="48s" repeatCount="indefinite"/></circle>
</svg>`
}

// Splits text into lines of at most `width` characters for an SVG card.
const wrap = (text: string, width: number) => {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    if ((line + ' ' + word).trim().length > width && line !== '') {
      lines.push(line)
      line = word
    } else line = (line + ' ' + word).trim()
  }
  if (line !== '') lines.push(line)
  return lines
}

type Stat = { label: string; value: string; tone: string }
type Block =
  | { kind: 'stats'; items: Stat[] }
  | { kind: 'text'; text: string; tone: string }
  | { kind: 'label'; text: string }
  | { kind: 'bullets'; items: string[]; tone: string }

// One hover card as an SVG group: a title, a row of figures, then text and bullet lists, wrapped to the width.
const card = (id: string, x: number, y: number, w: number, title: string, blocks: Block[]) => {
  const chars = Math.floor((w - 44) / 7.8)
  let at = y + 32
  const parts: string[] = [`<text x="${x + 16}" y="${at}" font-size="17" font-weight="600" fill="${INK}" font-family="${SANS}">${esc(title)}</text>`]
  for (const block of blocks) {
    if (block.kind === 'stats') {
      const col = (w - 32) / block.items.length
      at += 26
      block.items.forEach((item, i) => {
        const sx = x + 16 + i * col
        parts.push(`<text x="${f(sx)}" y="${at}" font-size="9.5" letter-spacing=".1em" fill="${INK_3}" font-family="${SANS}">${esc(item.label.toUpperCase())}</text>`)
        parts.push(`<text x="${f(sx)}" y="${at + 22}" font-size="${item.value.length > 6 ? 14 : 19}" fill="${item.tone}" font-family="${item.value.length > 6 ? SANS : MONO}">${esc(item.value)}</text>`)
      })
      at += 30
      parts.push(`<line x1="${x + 16}" y1="${at}" x2="${x + w - 16}" y2="${at}" stroke="${HAIR_2}" stroke-width=".75"/>`)
    } else if (block.kind === 'text') {
      // 0.6.1: no paragraphs in a hover: each line of a text is a bullet.
      for (const item of block.text.split('\n')) {
        at += 4
        wrap(item, chars - 3).forEach((line, i) => {
          at += 19
          if (i === 0) parts.push(`<circle cx="${x + 20}" cy="${at - 5}" r="1.8" fill="${block.tone}"/>`)
          parts.push(`<text x="${x + 30}" y="${at}" font-size="14" fill="${block.tone}" font-family="${SANS}">${esc(line)}</text>`)
        })
      }
    } else if (block.kind === 'label') {
      at += 26
      parts.push(`<text x="${x + 16}" y="${at}" font-size="10" letter-spacing=".1em" fill="${INK_3}" font-family="${SANS}">${esc(block.text.toUpperCase())}</text>`)
    } else {
      for (const item of block.items) {
        at += 4
        wrap(item, chars - 3).forEach((line, i) => {
          at += 18
          if (i === 0) parts.push(`<circle cx="${x + 20}" cy="${at - 4.5}" r="1.8" fill="${block.tone}"/>`)
          parts.push(`<text x="${x + 30}" y="${at}" font-size="13" fill="${block.tone}" font-family="${SANS}">${esc(line)}</text>`)
        })
      }
    }
  }
  const h = at - y + 18

  return { svg: `<g class="tip" id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${CARD}" stroke="${HAIR_2}"/>${parts.join('')}</g>`, h }
}

const nameOf = (id: string) => c().metricas[id]?.nombre ?? id
// The archetype's texts and the pair's, in the language in force (talent.ts keeps the Spanish source).
const arch = (id: string) => c().arquetipos[id as ArchetypeId]
const pairOf = (a: string, b: string) => {
  const order: string[] = ARCHETYPES.map(item => item.id)
  const [first, second] = order.indexOf(a) < order.indexOf(b) ? [a, b] : [b, a]
  return c().pares[`${first}+${second}`] ?? { name: t().perfil.enFormacion.nombre, line: t().perfil.enFormacion.linea, fiction: '', real: '' }
}

// What every hover shows: the guide of the dimension, or (if the guide lacks it) the rubric's own wording. Never empty.
const guideOf = (id: string): { measure: string; how: string[]; examples: string[] } => {
  const guide = c().guia[id]
  if (guide !== undefined) return guide
  const metric = c().metricas[id]
  return {
    measure: metric?.about ?? id,
    how: [P().guideHow],
    examples: [fmt(P().guideExample, { name: metric?.nombre ?? id })],
  }
}

// One category's spider: today filled in blue, the real level as a gold dashed web.
// Hover an axis for its card; hover the score for the whole category.
// The small title over each category's Spiderweb Chart: what the chart answers, not the chart's kind.
export const spiderTitles = (): Record<Category, string> => P().spiderTitles

export const spider = (profile: MastersProfile, category: Category, width = 600, team: Team | null = null) => {
  const w = 660
  const cx = w / 2
  const cy = 330
  const r = 150
  const metrics = profile.metrics.filter(metric => metric.category === category)
  const n = metrics.length
  const at = (i: number, level: number) => {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2
    return [cx + Math.cos(angle) * r * (level / 5), cy + Math.sin(angle) * r * (level / 5)] as const
  }
  const points = (levels: number[]) => levels.map((level, i) => at(i, level).map(f).join(',')).join(' ')
  const grid = [1, 2, 3, 4, 5]
    .map(level => `<polygon points="${points(metrics.map(() => level))}" fill="none" stroke="${level === 5 ? HAIR_2 : HAIR}" stroke-width="${level === 5 ? 1 : 0.75}"${level === 5 ? ' stroke-dasharray="2 4"' : ''}/>`)
    .join('')
  const spokes = metrics.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${f(at(i, 5)[0])}" y2="${f(at(i, 5)[1])}" stroke="${HAIR}" stroke-width=".75"/>`).join('')
  const ringLevels = metrics.map(metric => dimensionRings(metric.id))
  const hasRings = ringLevels.length > 0 && ringLevels.every(item => item !== null)
  const ringShape = (k: 0 | 1) => (hasRings ? `<polygon class="ring-${RING_NAMES[k].toLowerCase()}" points="${points(ringLevels.map(item => item?.[k] ?? 0))}" ${RING_STYLE}><title>${RING_NAMES[k]}</title></polygon>` : '')
  const rings = ringShape(0) + ringShape(1)
  const levels = metrics.map(metric => Math.max(0.35, metric.level ?? 0))
  const reals = metrics.map((metric, i) => Math.max(levels[i] ?? 0.35, metric.potential ?? 0))
  const hasReal = metrics.some(metric => metric.potential !== undefined && metric.potential !== null)
  const target = points(levels)
  const start = points(levels.map(() => 0.05))
  const realShape = hasReal
    ? `<polygon points="${points(reals)}" fill="${WARM}" fill-opacity=".06" stroke="${WARM}" stroke-width="1.3" stroke-dasharray="5 4" stroke-linejoin="round" opacity="0">
<animate attributeName="points" values="${target};${points(reals)}" begin=".4s" dur=".56s" calcMode="spline" keyTimes="0;1" keySplines=".16 1 .3 1" fill="freeze"/>
<animate attributeName="opacity" values="0;1" begin=".4s" dur=".2s" fill="freeze"/>
<animate attributeName="stroke-dashoffset" values="0;-36" dur="3s" begin=".9s" repeatCount="indefinite"/></polygon>`
    : ''
  const shape = `<polygon points="${target}" fill="${ACCENT}" fill-opacity=".18" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round">
<animate attributeName="points" values="${start};${target}" dur=".56s" calcMode="spline" keyTimes="0;1" keySplines=".16 1 .3 1" fill="freeze"/></polygon>`
  const scored = metrics.map((metric, i) => ({ metric, i })).filter(item => item.metric.level !== null)
  const best = [...scored].sort((a, b) => (b.metric.level ?? 0) - (a.metric.level ?? 0))[0]
  const worst = [...scored].sort((a, b) => (a.metric.level ?? 0) - (b.metric.level ?? 0))[0]
  const hasSpread = best !== undefined && worst !== undefined && (best.metric.level ?? 0) > (worst.metric.level ?? 0)
  const nodes = scored
    .map(({ i }) => {
      const [x, y] = at(i, levels[i] ?? 0.35)
      const isWorst = hasSpread && worst?.i === i
      return `<circle cx="${f(x)}" cy="${f(y)}" r="${isWorst ? 3.6 : 2.4}" fill="${isWorst ? ACCENT : INK}" opacity="0"><animate attributeName="opacity" values="0;0;1" keyTimes="0;.75;1" dur=".56s" fill="freeze"/>${isWorst ? `<animate attributeName="r" values="3.6;7;3.6" dur=".56s" begin=".6s" repeatCount="indefinite"/>` : ''}</circle>`
    })
    .join('')
  // The group's Master on each axis, so the person sees how far the best one is.
  const masters = metrics
    .map((metric, i) => {
      const top = team?.metricas[metric.id]?.master_nivel
      if (top === null || top === undefined) return ''
      const [x, y] = at(i, Math.max(0.35, top))
      return `<circle cx="${f(x)}" cy="${f(y)}" r="3.4" fill="${PAPER}" stroke="${MINT}" stroke-width="1.6" opacity="0"><animate attributeName="opacity" values="0;0;1" keyTimes="0;.8;1" dur=".56s" fill="freeze"/></circle>`
    })
    .join('')
  const callout = (item: { metric: MetricResult; i: number } | undefined, text: string, tone: string) => {
    if (item === undefined) return ''
    const [x, y] = at(item.i, Math.max(1.4, levels[item.i] ?? 1) * 0.55)
    return `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" font-size="10" letter-spacing=".08em" fill="${tone}" font-family="${SANS}" opacity="0">${esc(text)}<animate attributeName="opacity" values="0;0;.9" keyTimes="0;.8;1" dur=".56s" fill="freeze"/></text>`
  }
  const callouts = hasSpread ? callout(best, W().strength, INK_2) + callout(worst, W().nextJump, ACCENT) : ''
  const axes = metrics
    .map((metric, i) => {
      const [x, y] = at(i, 6.1)
      const [vx, vy] = at(i, 5)
      const name = nameOf(metric.id)
      const anchor = x < cx - 10 ? 'end' : x > cx + 10 ? 'start' : 'middle'
      const tone = metric.level === null ? INK_3 : INK_2
      const textW = name.length * 7 + 30
      const hx = anchor === 'end' ? x - textW : anchor === 'middle' ? x - textW / 2 : x
      return `<g class="ax" id="${category}-ax-${i}"><line x1="${cx}" y1="${cy}" x2="${f(vx)}" y2="${f(vy)}" stroke="transparent" stroke-width="16"/><rect x="${f(hx)}" y="${f(y - 12)}" width="${textW}" height="22" fill="transparent"/><text class="lbl" x="${f(x)}" y="${f(y + 4)}" text-anchor="${anchor}" font-size="12.5" fill="${tone}" font-family="${SANS}">${esc(name)}<tspan fill="${INK_3}" font-family="${MONO}" font-size="11"> ${lvl(metric.level)}</tspan></text></g>`
    })
    .join('')
  const cardW = 480
  const cardX = cx - cardW / 2
  const cardY = 70
  const tips = metrics.map((metric, i) => {
    const guide = guideOf(metric.id)
    const mates = team?.metricas[metric.id]
    const stats: Stat[] = [
      { label: P().yourScore, value: metric.level === null && UNMEASURED_FIELD[metric.id] !== undefined ? P().unmeasured : lvl(metric.level), tone: INK },
      ...(hasReal ? [{ label: W().realName, value: lvl(metric.potential ?? metric.level), tone: WARM }] : []),
      { label: W().teamAvg, value: lvl(mates?.media ?? null), tone: INK_2 },
    ]
    const blocks: Block[] = [
      { kind: 'stats', items: stats },
      ...(mates?.master === null || mates?.master === undefined ? [] : ([{ kind: 'text', text: fmt(W().masterLine, { name: who(mates.master) }) + (mates.master_nivel === null || mates.master_nivel === undefined ? '' : fmt(W().masterLevel, { n: lvl(mates.master_nivel) })), tone: MINT }] as Block[])),
      { kind: 'text', text: guide.measure, tone: INK },
      { kind: 'label', text: P().howTo },
      { kind: 'bullets', items: guide.how.slice(0, 2), tone: INK_2 },
      { kind: 'label', text: P().example },
      { kind: 'bullets', items: guide.examples.slice(0, 1).map(example => quote(example)), tone: ACCENT },
    ]
    return card(`${category}-tip-${i}`, cardX, cardY, cardW, nameOf(metric.id), blocks)
  })
  const value = profile.categories[category]
  const realValue = profile.potential?.categories[category] ?? null
  const group = team?.categorias[category]
  const ranked = metrics.filter(metric => metric.level !== null).sort((a, b) => (b.level ?? 0) - (a.level ?? 0))
  const listing = ranked.length < 2 ? [] : [fmt(P().highest, { name: nameOf(ranked[0]!.id), v: lvl(ranked[0]!.level) }), fmt(P().nextJumpLine, { name: nameOf(ranked[ranked.length - 1]!.id), v: lvl(ranked[ranked.length - 1]!.level) })]
  const summaryTip = card(`${category}-tip-all`, w - 20 - cardW, 64, cardW, catName(category), [
    {
      kind: 'stats',
      items: [
        { label: W().moment, value: value === null ? '–' : String(value), tone: INK },
        ...(realValue === null ? [] : [{ label: W().realName, value: String(realValue), tone: WARM }]),
        { label: W().teamAvg, value: group?.media === null || group?.media === undefined ? '–' : String(group.media), tone: INK_2 },
      ],
    },
    ...(group?.master === null || group?.master === undefined ? [] : ([{ kind: 'text', text: fmt(W().masterLine, { name: who(group.master) }), tone: MINT }] as Block[])),
    { kind: 'text', text: catAbout(category), tone: INK_2 },
    ...(listing.length === 0 ? [] : ([{ kind: 'label', text: P().yourDims }, { kind: 'bullets', items: listing, tone: INK }] as Block[])),
  ])
  const h = Math.max(620, cardY + Math.max(...tips.map(tip => tip.h), summaryTip.h) + 16)
  const hover = [...metrics.map((_, i) => `svg:has(#${category}-ax-${i}:hover) #${category}-tip-${i}`), `svg:has(#${category}-score:hover) #${category}-tip-all`].join(',')
  const style = `<style>.tip{opacity:0;transform:translateY(6px);transition:opacity .2s ease,transform .25s cubic-bezier(.16,1,.3,1);pointer-events:none}${hover}{opacity:1;transform:none}.ax{cursor:help}.ax:hover .lbl{fill:${INK}}#${category}-score{cursor:help}</style>`
  const hasMaster = masters !== ''
  const legend = `<g font-family="${SANS}" font-size="11.5"><line x1="20" y1="86" x2="40" y2="86" stroke="${INK}" stroke-width="1.6"/><text x="46" y="90" fill="${INK_2}">${esc(nowName())}</text>${
    hasReal ? `<line x1="150" y1="86" x2="170" y2="86" stroke="${WARM}" stroke-width="1.6" stroke-dasharray="5 3"/><text x="176" y="90" fill="${INK_2}">${esc(realName())}</text>` : ''
  }${`<g class="sp">`}${hasMaster ? `<circle cx="264" cy="86" r="3.4" fill="${PAPER}" stroke="${MINT}" stroke-width="1.6"/><text x="273" y="90" fill="${INK_2}">${esc(W().masterLegend)}</text>` : ''}${
    hasRings ? `<line x1="400" y1="86" x2="420" y2="86" stroke="${INK_3}" stroke-width="1.4" stroke-dasharray="1.5 3" stroke-linecap="round"/><text x="426" y="90" fill="${INK_3}">${RING_NAMES[0]} · ${RING_NAMES[1]}</text>` : ''
  }</g></g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${width}" height="${Math.round((width * h) / w)}" role="img">${style}
<rect width="${w}" height="${h}" fill="${PAPER}"/>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" fill="none" stroke="${HAIR}"/>
<text x="20" y="32" font-size="12" fill="${INK_3}" font-family="${SANS}" letter-spacing=".08em">${esc(spiderTitles()[category])}</text>
<text x="20" y="60" font-size="20" fill="${INK}" font-family="${SANS}" letter-spacing="-.01em">${esc(headline(category, realValue ?? value))}</text>
${legend}
<g id="${category}-score" class="msc"><rect x="${w - 170}" y="10" width="154" height="74" fill="transparent"/><text x="${w - 20}" y="46" text-anchor="end" font-size="34" fill="${INK}" font-family="${MONO}">${value === null ? '—' : value}<tspan font-size="13" fill="${INK_3}">${esc(W().outOf)}</tspan></text>${realValue === null ? '' : `<text x="${w - 20}" y="70" text-anchor="end" font-size="12" fill="${WARM}" font-family="${MONO}">${esc(fmt(W().realShort, { n: realValue }))}</text>`}</g>
<g class="sp">${grid}${spokes}${rings}${realShape}${shape}${masters}${nodes}${callouts}${axes}</g>${tips.map(tip => tip.svg).join('')}${summaryTip.svg}
</svg>`
}

// Up to five ways to improve in a category. Every item belongs to that category: the evaluator's advice for it first,
// then the first step of the category's weakest dimensions (herramienta: skills, conectores, artefactos, tareas programadas, funciones).
export const improvements = (profile: MastersProfile, category: Category) => {
  const advice = profile.recommendations.filter(rec => rec.category === category).map(rec => rec.text)
  const weakest = profile.metrics
    .filter(metric => metric.category === category && (metric.level ?? 0) < 4.5)
    .sort((a, b) => (a.level ?? 0) - (b.level ?? 0))
    .map(metric => `${nameOf(metric.id)}: ${guideOf(metric.id).how[0] ?? ''}`)
  return [...new Set([...advice.slice(0, 3), ...weakest])].slice(0, 5)
}

// For the bubble over a category: first steps and prompts of its weakest dimensions, so it never shows only a definition.
const howTo = (profile: MastersProfile, category: Category) => {
  const weak = profile.metrics.filter(metric => metric.category === category).sort((a, b) => (a.level ?? 0) - (b.level ?? 0)).slice(0, 3)
  return { how: weak.map(metric => `${nameOf(metric.id)}: ${guideOf(metric.id).how[0] ?? ''}`), examples: weak.map(metric => guideOf(metric.id).examples[0] ?? '').filter(text => text !== '') }
}

const sparkline = (values: (number | null)[]) => {
  // 0.11: a day with no reading is a gap, not a fall to zero.
  const list = values.filter((value): value is number => value !== null)
  if (list.length < 2) return ''
  const w = 220
  const h = 44
  const step = w / (list.length - 1)
  const d = list.map((value, i) => `${i === 0 ? 'M' : 'L'}${f(i * step)} ${f(h - (value / 100) * h)}`).join(' ')
  const last = list[list.length - 1] ?? 0
  return `<svg class="spark" viewBox="-4 -4 ${w + 8} ${h + 8}" width="${w}" height="${h}"><path d="${d}" fill="none" stroke="${ACCENT}" stroke-width="1.2" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" from="1" to="0" dur="1.6s" begin="indefinite" fill="freeze"/></path><circle cx="${f((list.length - 1) * step)}" cy="${f(h - (last / 100) * h)}" r="2.6" fill="${INK}"/></svg>`
}

const ring = (category: Category, value: number | null, real: number | null, i: number, extra: { how: string[]; examples: string[] }) => {
  const r = 34
  const c = 2 * Math.PI * r
  const share = (value ?? 0) / 100
  const realShare = (real ?? 0) / 100
  const realArc = real === null ? '' : `<circle class="arc" cx="42" cy="42" r="${r + 5}" fill="none" stroke="${WARM}" stroke-width="1.2" stroke-dasharray="${f(2 * Math.PI * (r + 5))}" stroke-dashoffset="${f(2 * Math.PI * (r + 5))}" transform="rotate(-90 42 42)" style="--to:${f(2 * Math.PI * (r + 5) * (1 - realShare))}"/>`
  return `<a class="ring" href="#cat-${category}" style="--d:${0.3 + i * 0.12}s"><svg viewBox="-2 -2 88 88" width="88" height="88"><circle cx="42" cy="42" r="${r}" fill="none" stroke="${HAIR}" stroke-width="1"/>${realArc}<circle class="arc" cx="42" cy="42" r="${r}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" transform="rotate(-90 42 42)" stroke-dasharray="${f(c)}" stroke-dashoffset="${f(c)}" style="--to:${f(c * (1 - share))}"/><text x="42" y="47" text-anchor="middle" font-size="17" fill="${INK}" font-family="${MONO}">${value ?? '—'}</text></svg><span>${esc(catName(category))}</span><em class="bubble"><ul class="tb">${[...catAbout(category).split('\n'), ...(real === null ? [] : [fmt(W().realLevelN, { n: real })]), ...extra.how.slice(0, 2)].map(text => `<li>${esc(text)}</li>`).join('')}${extra.examples.slice(0, 1).map(text => `<li class="ex">${esc(quote(text))}</li>`).join('')}</ul></em></a>`
}

// ── Filters of the ranking ──────────────────────────────────────────────────────────────────────────────────────
// One registry feeds the filter bar; the same choice filters the table, the team's Spiderweb Chart and the bell.
// A filter is a tree of options (área › subárea); each person carries a 0-100 value per option it belongs to.
// A parent matches when the person has a value on it or on any of its children. With `measure`, its options can also
// be chosen as the measure («Medir por») of the table, the web and the bell.
export type FilterOption = { id: string; label: string; color?: string; icon?: string; children?: FilterOption[] }
export type PortalFilter = {
  id: string
  label: string
  // The first entry of its list: «Todos los arquetipos», «Todas las áreas».
  all: string
  info?: string
  measure?: boolean
  // 0.6.2: the name of the measured value («Ocupación» for areas). Without it: «Intensidad».
  unit?: string
  options: (team: Team) => FilterOption[]
  values: (person: TeamPerson) => Record<string, number>
  // Optional: what «Medir por» reads when membership and measure differ (an archetype belongs to its top two, but
  // every person has an intensity on all eleven). Flat ids; without it the measure reads `values`.
  measureValues?: (person: TeamPerson) => Record<string, number>
}
export const PORTAL_FILTERS: PortalFilter[] = []
// Adds a filter, or replaces the one with the same id. Order of registration = order in the bar.
export const registerPortalFilter = (filter: PortalFilter) => {
  const at = PORTAL_FILTERS.findIndex(item => item.id === filter.id)
  if (at >= 0) PORTAL_FILTERS.splice(at, 1, filter)
  else PORTAL_FILTERS.push(filter)
}

// The talent archetype: a person belongs to the two archetypes of their DNA (value = intensity 0-100).
// The filters' texts are getters: they are read when the portal is built, in the language of that build.
registerPortalFilter({
  id: 'arquetipo',
  get label() {
    return P().filters.archetype
  },
  get all() {
    return P().filters.archetypeAll
  },
  get info() {
    return P().filters.archetypeInfo
  },
  measure: true,
  options: () => ARCHETYPES.map(item => ({ id: item.id, label: `${c().arquetipos[item.id].nombre} · ${c().arquetipos[item.id].alias}`, color: ARCHETYPE_COLOR[item.id] })),
  values: person => {
    const t = person.talento
    if (t === null || t === undefined || !t.listo) return {}
    return Object.fromEntries(t.top.slice(0, 2).map(id => [id, t.puntajes[id] ?? 0]))
  },
  measureValues: person => (person.talento?.listo === true ? { ...person.talento.puntajes } : {}),
})
// areas: «Áreas de negocio › subárea» (hooks/areas-view.ts does not import this file, so there is no cycle).
registerPortalFilter(areasPortalFilter)

// 0.6.1: categories and dimensions as a scope. Everyone has a value on them, so membership needs a rule: the real
// level at or above the Senior ring of the baseline (the dotted ring of every Spiderweb). A category matches people
// Senior or more in it or in any of its dimensions; a dimension, only in it. Not a measure: «Medir por» already has them.
export const STRONG_FILTER: PortalFilter = {
  id: 'fuerte',
  get label() {
    return P().filters.strong
  },
  get all() {
    return P().filters.strongAll
  },
  get info() {
    return P().filters.strongInfo
  },
  options: () => CATEGORIES.map(category => ({ id: category, label: catName(category), children: ALL_METRICS.filter(metric => metric.category === category).map(metric => ({ id: `${category}/${metric.id}`, label: nameOf(metric.id) })) })),
  values: person => {
    const out: Record<string, number> = {}
    for (const category of CATEGORIES) {
      const value = person.potencial?.categorias?.[category] ?? person.categorias[category] ?? null
      const senior = categoryRings(category)?.[1]
      if (value !== null && senior !== undefined && value >= senior) out[category] = value
    }
    for (const metric of ALL_METRICS) {
      const pair = person.metricas?.[metric.id]
      const level = pair === undefined ? null : (pair[1] ?? pair[0])
      const senior = dimensionRings(metric.id)?.[1]
      if (level !== null && senior !== undefined && level >= senior) out[`${metric.category}/${metric.id}`] = Math.round(level * 20)
    }
    return out
  },
}
registerPortalFilter(STRONG_FILTER)

// What travels with each person to the page. Advice and summary only for owners and admins (the member's view).
const slim = (person: TeamPerson, admin: boolean) => {
  // The level's name is drawn on the page from the number (LEVELS); the stored names (three generations) do not travel.
  const { recomendaciones, resumen, nivel, combinado, id, ...base } = person
  const { nivel: realNivel, ...potencial } = base.potencial ?? {}
  void nivel, realNivel, id
  // 0.7.0: of the combined profile the page needs the score (it orders by it) and the account count (the icon).
  const perfil = base.perfil !== undefined && base.perfil !== null ? base.perfil : (() => { const found = nivelesDe(base.areas); return perfilDe(found.niveles, found.puntajes) })()
  const rest = { ...base, perfil, potencial: base.potencial === null || base.potencial === undefined ? null : potencial, ...(combinado === null || combinado === undefined ? {} : { combinado: { puntaje: combinado.puntaje, cuentas: combinado.cuentas, ...(combinado.real === undefined ? {} : { real: combinado.real }) } }) }
  const fx = Object.fromEntries(PORTAL_FILTERS.map(filter => [filter.id, filter.values(person)]).filter(([, v]) => Object.keys(v as object).length > 0))
  const mx = Object.fromEntries(PORTAL_FILTERS.filter(filter => filter.measureValues !== undefined).map(filter => [filter.id, filter.measureValues?.(person) ?? {}]).filter(([, v]) => Object.keys(v as object).length > 0))
  const extra = Object.keys(mx).length > 0 ? { fx, mx } : { fx }
  // The summary and the advice stay in the language they were generated in: which one travels (not the text) so each page can say so.
  const lg = admin ? idiomasDeTextos([resumen ?? '', ...(recomendaciones ?? []).map(rec => rec.texto)]) : []
  return admin ? { ...rest, recomendaciones, resumen, ...(lg.length > 0 ? { lg } : {}), ...extra } : { ...rest, ...extra }
}

// Bytes of a string in UTF-8: the host's write limit counts bytes, not characters.
export const utf8Bytes = (text: string) => {
  let n = 0
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    if (c < 0x80) n += 1
    else if (c < 0x800) n += 2
    else if (c >= 0xd800 && c <= 0xdbff) {
      n += 4
      i++
    } else n += 3
  }
  return n
}

// The host refuses writes over 4 194 304 bytes; every file of the portal stays under this budget.
export const FILE_BUDGET = 2_500_000

// Packs pieces into groups whose joined size stays under the budget (one piece never splits).
const pack = (pieces: string[], budget: number) => {
  const groups: string[][] = []
  let size = Infinity
  for (const piece of pieces) {
    const bytes = utf8Bytes(piece) + 1
    if (size + bytes > budget) {
      groups.push([])
      size = 0
    }
    groups[groups.length - 1]!.push(piece)
    size += bytes
  }
  return groups
}

// The portal's script, plain JavaScript (no escapes: [/] and [0-9] in regexes). __ACCENT__ is replaced when the page is built.
// Whole-line `//` comments of the page scripts stay in the source (they are the developers' notes, in Spanish or English)
// and do not travel in the HTML: the page of a language carries no text of another one.
const noComments = (code: string) => code.replace(/^[ \t]*\/\/.*\r?\n/gm, '')
const PORTAL_JS = String.raw`(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const NL = String.fromCharCode(10)
  const navEl = document.querySelector('.tabs'), setTabsH = () => document.documentElement.style.setProperty('--tabs-h', (navEl ? navEl.offsetHeight : 0) + 'px')
  setTabsH(); addEventListener('resize', setTabsH)
  const $ = s => document.querySelector(s)
  const J = id => { try { return JSON.parse(document.getElementById(id).textContent || 'null') } catch (e) { return null } }
  // 0.8.0: every text the page writes comes from the dictionary of the page's language (tag «i18n»): T('key'), fm('{x}', { x }).
  const D = J('i18n') || {}
  const T = k => { let o = D; for (const p of String(k).split('.')) o = o == null ? o : o[p]; return o == null ? k : o }
  const fm = (s, v) => String(s).replace(/\{(\w+)\}/g, (h, k) => v && v[k] !== undefined ? v[k] : h)
  const LOC = D.locale || 'es-MX'
  // Hilo E: the Junior / Senior rings and the absolute segment cuts (over the real level).
  const BASE = J('base') || { dims: {}, cats: {}, segments: { top: 57.5, low: 30 } }
  const RN = ['Junior', 'Senior']
  const RING_ATTR = 'fill="none" stroke="#84888E" stroke-width="1" stroke-dasharray="1.5 3" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"'
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  requestAnimationFrame(() => document.body.classList.add('loaded'))
  // The scores count up.
  document.querySelectorAll('.count').forEach((el, k) => {
    const to = +el.dataset.to, t0 = performance.now() + k * 250
    const tick = now => { const p = calm ? 1 : Math.max(0, Math.min(1, (now - t0) / 1700)); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
  })
  // The dots run the whole gap between the two numbers, at the numbers' vertical center.
  const flowEl = document.getElementById('flow')
  if (flowEl) {
    const box = flowEl.parentElement, a = box.querySelector('.big.real b'), b = box.querySelector('.big.now b')
    const place = () => {
      const r = box.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect()
      const gap = rb.left - ra.right - 32
      flowEl.hidden = gap < 24 || rb.top > ra.bottom
      flowEl.style.left = (ra.right - r.left + 16) + 'px'
      flowEl.style.width = Math.max(0, gap) + 'px'
      flowEl.style.top = ((ra.top + ra.bottom) / 2 - r.top) + 'px'
    }
    place()
    addEventListener('load', place); addEventListener('resize', place); setTimeout(place, 2200)
    try { document.fonts.ready.then(place) } catch (e) {}
    try { new ResizeObserver(place).observe(a); new ResizeObserver(place).observe(b); new ResizeObserver(place).observe(box) } catch (e) {}
  }
  addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 120), { passive: true })
  // Each category rises in and replays its drawing when it scrolls into view.
  const io = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return
    entry.target.classList.add('in')
    entry.target.querySelectorAll('svg').forEach(svg => { try { if (calm) svg.setCurrentTime(30); else { svg.setCurrentTime(0); svg.unpauseAnimations() } } catch (e) {} })
    entry.target.querySelectorAll('.spark animate').forEach(a => { try { a.beginElement() } catch (e) {} })
    io.unobserve(entry.target)
  }), { threshold: .2 })
  document.querySelectorAll('.cat').forEach(cat => { cat.querySelectorAll('svg').forEach(svg => { try { svg.pauseAnimations() } catch (e) {} }); io.observe(cat) })

  // Reduced motion: no web is drawn in steps; each one shows its final state, also the ones the page draws later.
  const still = root => root.querySelectorAll && root.querySelectorAll('svg').forEach(svg => { try { svg.pauseAnimations(); svg.setCurrentTime(30) } catch (e) {} })
  if (calm) { still(document); new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.tagName === 'svg' && n.pauseAnimations) { try { n.pauseAnimations(); n.setCurrentTime(30) } catch (e) {} } else still(n) } }))).observe(document.body, { childList: true, subtree: true }) }
  // A short entrance of the section a tab shows (180 ms, in CSS only when motion is allowed).
  const enter = el => { if (!el) return; el.classList.remove('mi-enter'); void el.offsetWidth; el.classList.add('mi-enter') }

  // One floating card for every hover bubble (info marks, rings, data-tip): it always shows whole, flips near the edges and widens before it cuts.
  const tip = document.getElementById('gtip')
  const hideTip = () => { tip.hidden = true }
  const placeTip = (html, el) => {
    const r = el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight
    tip.innerHTML = html
    tip.style.visibility = 'hidden'; tip.style.maxHeight = ''; tip.hidden = false
    let w = 0, h = 0
    for (const mw of [300, 380, 480, 600, 760]) {
      tip.style.width = Math.min(mw, vw - 16) + 'px'; w = tip.offsetWidth; h = tip.offsetHeight
      if (h <= Math.max(r.top - 16, vh - r.bottom - 16)) break
    }
    let left = r.left + r.width / 2 - w / 2, top = r.bottom + 8
    if (top + h > vh - 8) top = r.top - h - 8
    if (top < 8) {
      // Neither above nor below: put it beside the anchor.
      left = r.right + 8 + w <= vw - 8 ? r.right + 8 : r.left - w - 8
      top = Math.max(8, Math.min(r.top, vh - h - 8))
    }
    left = Math.max(8, Math.min(left, vw - w - 8))
    if (h > vh - 16) { top = 8; tip.style.maxHeight = (vh - 16) + 'px' }
    tip.style.left = left + 'px'; tip.style.top = top + 'px'; tip.style.visibility = 'visible'
  }
  let gxHtml = null
  const tipHtml = t => {
    if (t.dataset && t.dataset.gx !== undefined && gxHtml) return gxHtml(t)
    if (t.dataset && t.dataset.tip !== undefined) return bullets(t.dataset.tip)
    const em = t.querySelector('em'); return em ? em.innerHTML : ''
  }
  // 0.6.1: one line of a hover = one bullet; a single line stays a plain label.
  function bullets(text) { const ls = String(text || '').split(NL).filter(l => l.trim() !== ''); return ls.length < 2 ? esc(ls[0] || '') : '<ul class="tb">' + ls.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' }
  const tipTarget = e => e.target && e.target.closest ? e.target.closest('.info,.ring,[data-tip],[data-gx]') : null
  document.addEventListener('mouseover', e => { const t = tipTarget(e); if (t) { const h = tipHtml(t); if (h) placeTip(h, t) } })
  document.addEventListener('mouseout', e => { const t = tipTarget(e); if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) hideTip() })
  document.addEventListener('focusin', e => { const t = tipTarget(e); if (t) { const h = tipHtml(t); if (h) placeTip(h, t) } })
  document.addEventListener('focusout', hideTip)
  addEventListener('scroll', hideTip, { passive: true })
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip() })

  // Data. The page carries the team's frame; the people arrive in the data files loaded before this script.
  let team = J('team')
  const NAMES = J('names') || {}, CATS = J('cats') || {}, GUIDE = J('guide') || {}, ARCH = J('arch') || {}, MINE = J('mine') || {}
  const FILTERS = J('filters') || []
  const CAT_IDS = ['herramienta', 'estructura', 'sistema', 'valor']
  const CAT_SHORT = D.catShort || {}
  const SEGC = { top: '#94B27E', mid: '#8E9DD6', low: '#D67D5E', none: '#4B4F55' }
  const SEGN = D.seg || {}
  const DIMS = Object.keys(NAMES).sort((a, b) => CAT_IDS.indexOf(NAMES[a][1]) - CAT_IDS.indexOf(NAMES[b][1]))
  let people = team ? (window.__x100e || []) : []
  let dataLost = false
  // 0.7.1: the pane draws one dataset at a time. «rank» = the company; «x» = every client organization as a row
  // (the «100x» tab); «x:<id>» = one organization's ranking. Same pane, same code: only team and people change.
  const T0 = team, P0 = people
  const [X3, XG] = __X100_DATA__
  const X_TAB = '100x', XO = Object.create(null), XR = []
  XG.forEach(e => { const o = XO[e.o] = XO[e.o] || { f: null, people: [] }; if (e.f) { o.f = e.f; XR.push(e.r) } else if (e.p) { if (!e.p.nom) e.p.nombre = fm(T('userN'), { n: e.p.nn }); o.people.push(e.p) } })
  ${HASH_JS}
  let cur = 'rank'
  // Built from the anonymous copies: what they do not carry is not drawn.
  const anon = () => !!team && !!team.anonimo
  const orgRows = () => !!team && !!team.organizaciones
  const unit = n => T(orgRows() ? (n === 1 ? 'unitOrg1' : 'unitOrgN') : (n === 1 ? 'unitPerson1' : 'unitPersonN'))
  // Where a row leads: a person's sheet or, among organizations, that organization's ranking. And the way back.
  // 0.8.0: the level filter (lvSel: null = all, else the rank number 1-10) and the order travel in every address.
  const dirName = () => sort.key === null ? '' : sort.dir > 0 ? 'asc' : 'desc'
  const memberHref = k => {
    if (cur === 'rank') return evoOn(serRank({ member: String(k), nivel: lvSel === null ? null : String(lvSel), orden: sort.key, dir: dirName() }))
    const p = people[k]
    return evoOn(cur === 'x' ? serHash({ tab: X_TAB, org: p.org, persona: null, orden: null, dir: '', nivel: null }) : serHash({ tab: X_TAB, org: cur.slice(2), persona: p.nn, orden: sort.key, dir: dirName(), nivel: lvSel === null ? null : String(lvSel) }))
  }
  const backHref = () => evoOn(cur === 'rank' ? serRank({ member: null, nivel: lvSel === null ? null : String(lvSel), orden: sort.key, dir: dirName() }) : serHash({ tab: X_TAB, org: cur.slice(2), persona: null, orden: sort.key, dir: dirName(), nivel: lvSel === null ? null : String(lvSel) }))
  // 0.7.0: a person with a combined profile (several accounts) is ranked by it; the icon marks it.
  const realOf = p => (p.combinado && typeof p.combinado.real === 'number') ? p.combinado.real : (p.combinado && typeof p.combinado.puntaje === 'number') ? p.combinado.puntaje : (p.potencial && typeof p.potencial.puntaje === 'number') ? p.potencial.puntaje : null
  const MULTI = J('multi') || ''
  const multiMark = p => p.combinado ? '<span class="multi-w">' + MULTI + '</span>' : ''
  const num1 = v => v === null || v === undefined ? '–' : (Math.round(v * 10) / 10).toString()
  // 0.6.1 display levels, always from the number (never from a stored name): «Nivel 7 · AI Master nivel 1».
  const LEVELS = J('levels') || []
  const levelNo = v => Math.max(1, Math.min(10, Math.floor(v / 10) + 1))
  const levelLabel = v => typeof v !== 'number' || !isFinite(v) ? '–' : fm(T('levelLabel'), { n: levelNo(v), name: LEVELS[levelNo(v) - 1] || '' })
  // 0.11 (Tomás, 2026-12-30: «no se pueden ver los puntajes reales de cada persona»): the score goes in front of the rank's name; it was only
  // in the hover, which a phone does not have.
  const levelOnly = v => typeof v !== 'number' || !isFinite(v) ? '' : (LEVELS[levelNo(v) - 1] || '')
  const PDIC = J('perfildic') || {}
  const perfilText = p => p.perfil && p.perfil.forma ? etiquetaPerfil(p.perfil, PDIC) : ''
  // 0.6.1: everyone opens everyone's full sheet (summary and advice stay admin-only: the server filters them).
  const hasMember = k => !!team && k >= 0 && k < people.length
  const LOCK = J('lock') || ''

  // The filter registry (hierarchies: a parent matches when the person has it or any of its children).
  const optBy = {}
  const flat = F => { const out = []; const walk = (o, d) => { o.depth = d; out.push(o); (o.children || []).forEach(c => walk(c, d + 1)) }; F.options.forEach(o => walk(o, 0)); return out }
  FILTERS.forEach(F => { optBy[F.id] = {}; flat(F).forEach(o => optBy[F.id][o.id] = o) })
  const fxv = (p, fid, o) => {
    const v = p.fx && p.fx[fid]; if (!v || !o) return null
    if (typeof v[o.id] === 'number') return v[o.id]
    let best = null; (o.children || []).forEach(c => { const x = fxv(p, fid, c); if (x !== null && (best === null || x > best)) best = x })
    return best
  }
  const pick = {}
  const passesFx = p => { for (const fid in pick) { if (pick[fid] && fxv(p, fid, optBy[fid][pick[fid]]) === null) return false } return true }
  const indent = d => d > 0 ? '   '.repeat(d) + '› ' : ''

  // The ranking shows STEP rows at first; «Mostrar más» adds STEP, «Mostrar todo» shows the rest, «Mostrar menos» goes back.
  const STEP = 15
  let by = 'real', measure = 'total', seg = 'all', lvSel = null, limit = STEP
  const sort = { key: null, dir: -1 }
  const filters = {}
  const openF = new Set()
  const metricVal = (p, id) => { const m = p.metricas && p.metricas[id]; if (!m) return null; const v = by === 'real' ? (m[1] == null ? m[0] : m[1]) : m[0]; return typeof v === 'number' ? v : null }
  const catVal = (p, c) => { const src = by === 'real' && p.potencial && p.potencial.categorias ? p.potencial.categorias : p.categorias; const v = src ? src[c] : null; return typeof v === 'number' ? v : null }
  const totalVal = p => by === 'real' ? (realOf(p) == null ? p.puntaje : realOf(p)) : p.puntaje
  const isDim = () => measure.indexOf('dim:') === 0
  const isCat = () => measure.indexOf('cat:') === 0
  const isFx = () => measure.indexOf('fx:') === 0
  const fxParts = m => { const rest = m.slice(3), i = rest.indexOf(':'); return [rest.slice(0, i), rest.slice(i + 1)] }
  const fxMeasureOf = (p, fid, o) => { const m = p.mx && p.mx[fid]; if (m && o && typeof m[o.id] === 'number') return m[o.id]; return fxv(p, fid, o) }
  const fxMeasure = p => { const [fid, oid] = fxParts(measure); return fxMeasureOf(p, fid, optBy[fid] && optBy[fid][oid]) }
  const mval = p => measure === 'total' ? totalVal(p) : isCat() ? catVal(p, measure.slice(4)) : isFx() ? fxMeasure(p) : metricVal(p, measure.slice(4))
  const measureHi = () => isDim() ? 5 : 100
  const fxUnit = () => { const F = FILTERS.find(x => x.id === fxParts(measure)[0]); return (F && F.unit) || '' }
  const measureName = () => {
    if (measure === 'total') return T('totalScore')
    if (isCat()) return (CATS[measure.slice(4)] || [measure])[0]
    if (isFx()) { const [fid, oid] = fxParts(measure), F = FILTERS.find(x => x.id === fid), o = optBy[fid] && optBy[fid][oid]; return (F ? F.label + ' › ' : '') + (o ? o.label : oid) + (F && F.unit ? ' · ' + F.unit : '') }
    return (NAMES[measure.slice(4)] || [measure])[0]
  }

  // Segments are absolute, over the real level (hilo E): top from 57.5, low under 30, mid in between. They do not move with the measure or the team.
  let rankOf = new Map()
  const segOf = p => { const v = realOf(p) == null ? p.puntaje : realOf(p); if (typeof v !== 'number') return 'none'; return v >= BASE.segments.top ? 'top' : v < BASE.segments.low ? 'low' : 'mid' }
  const refresh = () => {
    const order = people.map(p => ({ p, v: mval(p) })).sort((a, b) => (b.v === null ? -1 : b.v) - (a.v === null ? -1 : a.v))
    rankOf = new Map(order.map((x, i) => [x.p, i + 1]))
  }
  // The crowns: #1 in real level and #1 in momentary level, over the whole team.
  const bestOf = get => { let b = null, bv = -Infinity; people.forEach(p => { const v = get(p); if (typeof v === 'number' && v > bv) { bv = v; b = p } }); return b }
  let crownReal = null, crownNow = null

  const TITLES = J('titles') || {}
  // Bubbles.
  const info = html => '<i class="info" tabindex="0">i<em>' + html + '</em></i>'
  // A text bubble: each line (\n) is a bullet.
  const infoT = text => info('<ul class="tb">' + String(text || '').split(NL).filter(l => l.trim() !== '').map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>')
  const list = (items, cls) => '<ul class="tb ' + (cls || '') + '">' + items.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>'
  // A dimension: what it measures, two first steps, one prompt.
  const guideList = g => '<ul class="tb"><li>' + esc(g[0]) + '</li>' + g[1].slice(0, 2).map(t => '<li>' + esc(t) + '</li>').join('') + g[2].slice(0, 1).map(t => '<li class="ex">' + esc(fm(T('quote'), { text: t })) + '</li>').join('') + '</ul>'
  const guideInfo = id => { const g = GUIDE[id]; return g ? guideList(g) : '' }
  const catInfo = c => {
    const ids = DIMS.filter(id => NAMES[id][1] === c)
    const about = String((CATS[c] || ['', ''])[1] || '').split(NL)
    return '<ul class="tb">' + about.map(t => '<li>' + esc(t) + '</li>').join('') + ids.slice(0, 2).map(id => '<li>' + esc(NAMES[id][0]) + ': ' + esc((GUIDE[id] || [0, ['']])[1][0] || '') + '</li>').join('') +
      ids.slice(0, 1).map(id => '<li class="ex">' + esc(fm(T('quote'), { text: (GUIDE[id] || [0, 0, ['']])[2][0] || '' })) + '</li>').join('') + '</ul>'
  }
  // The card of an axis in a member's light chart: same content as the person's own card.
  gxHtml = t => {
    const id = t.dataset.gx, g = GUIDE[id], v = (t.dataset.v || '').split('|')
    const st = (l, x, c) => x ? '<span class="st"><small>' + l + '</small><b' + (c ? ' style="color:' + c + '"' : '') + '>' + esc(x) + '</b></span>' : ''
    return '<b class="tt">' + esc(NAMES[id] ? NAMES[id][0] : id) + '</b><span class="sts">' + st(T('theirScore'), v[0]) + st(T('realName'), v[1], '#E9D25B') + st(T('teamAvg'), v[2]) + '</span>' +
      (v[3] ? '<span class="mst">' + esc(fm(T('masterLine'), { name: v[3] })) + (v[4] ? esc(fm(T('masterLevel'), { n: v[4] })) : '') + '</span>' : '') +
      (g ? guideList(g) : '')
  }

  // Columns: # and Persona fixed; Nivel real, Nivel momentáneo and ADN first.
  let hasCons = false
  const tok = p => p.consumo ? (p.consumo.entrada || 0) + (p.consumo.salida || 0) : null
  const nf = new Intl.NumberFormat(LOC)
  const fmtTok = n => n === null ? '–' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' M' : n >= 1e3 ? Math.round(n / 1e3) + ' k' : String(n)
  const PAIRS = J('pairs') || {}
  const adnText = p => { const t = p.talento; if (!t || !t.listo || !t.top || !t.top[0]) return ''; if (t.par) { const o = Object.keys(ARCH), a = t.top[0], b = t.top[1]; if (b) { const k = o.indexOf(a) < o.indexOf(b) ? a + '+' + b : b + '+' + a; if (PAIRS[k]) return PAIRS[k] } return t.top.slice(0, 2).map(id => (ARCH[id] || [id])[0]).join(' + ') } return t.top.map(id => (ARCH[id] || [id])[0]).join(' + ') }
  const leadArch = p => { const t = p.talento; return t && t.listo && t.top && t.top[0] ? t.top[0] : null }
  const pfCell = p => { const t = perfilText(p); return t ? '<td class="pf-c" data-tip="' + esc(t) + '">' + esc(t) + '</td>' : '<td class="pf-c dash">—</td>' }
  // 0.11: the day behind each row: the server keeps 60 days, so an old score looked like today's. Over a week old it goes dimmer.
  const diaText = d => { const m = /^[0-9]{4}-([0-9]{2})-([0-9]{2})$/.exec(d || ''); return m ? Number(m[2]) + '/' + Number(m[1]) : '' }
  const diaCell = d => { const x = diaText(d); return x ? '<td class="n dia' + (Date.now() - Date.parse(d + 'T12:00:00Z') > 7 * 864e5 ? ' old' : '') + '" data-tip="' + esc(d) + '">' + x + '</td>' : '<td class="n">–</td>' }
  const numCell = v => '<td class="n">' + (v == null ? '–' : num1(v)) + '</td>'
  // 0.12 (Tomás, 2026-12-30): the ranking is numbers and icons in one glance; every name shows on hover.
  const AIC = J('aicons') || {}
  const tipCell = (v, tip, cls) => v == null ? '<td class="n c">–</td>' : '<td class="n c ' + (cls || '') + '" data-tip="' + esc(tip) + '">' + Math.round(v) + '</td>'
  // The icon of a DNA is its two archetypes in catalog order, so each different DNA has its own icon and the same DNA always the same one.
  const adnIds = p => { const t = p.talento; if (!t || !t.listo || !t.top || !t.top[0]) return []; const o = Object.keys(ARCH); return (t.par ? t.top.slice(0, 2) : t.top).filter(id => ARCH[id]).sort((a, b) => o.indexOf(a) - o.indexOf(b)) }
  // 100x's copy carries only the level (1 to 5) of an area: there the icon goes alone, never a number on another scale.
  // The strongest business area: k 0 = Ocupación (what they do), 1 = Conocimiento (what they know).
  const areaTop = (p, k) => { const a = p.areas && p.areas.listo !== false && p.areas.a; let b = null; for (const id in a || {}) { const v = typeof a[id] === 'number' ? (k === 1 ? a[id] : null) : a[id] && a[id][k]; if (AIC[id] && typeof v === 'number' && v > 0 && (b === null || v > b[1])) b = [id, v] } return b }
  const areaCell = (p, k) => { const b = areaTop(p, k); return b ? '<td class="n c ic" data-tip="' + esc(AIC[b[0]][0]) + '">' + AIC[b[0]][1] + (b[1] === p.areas.a[b[0]] ? '' : Math.round(b[1])) + '</td>' : '<td class="n c">–</td>' }
  let cols = [], colBy = {}, order = []
  const vis = new Set()
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k)
  const filled = get => people.some(p => { const v = get(p); return v !== null && v !== undefined && v !== '' })
  const FX = () => anon() ? FILTERS.filter(F => people.some(p => p.fx && p.fx[F.id])) : FILTERS
  // A copy carries which archetypes a person has but not their intensity: those are filters, not measures.
  const FXM = () => FX().filter(F => F.measure && !(anon() && F.id === 'arquetipo'))
  const buildCols = () => {
  hasCons = people.some(p => p.consumo)
  cols = [
    { key: 'pos', label: '#', num: true, fixed: true, get: p => rankOf.get(p) },
    { key: 'nombre', label: T(orgRows() ? 'colOrg' : 'colPerson'), fixed: true, get: p => p.nombre || '' },
    { key: 'real', label: T('realName'), num: true, def: true, nofilter: true, group: T('grpBase'), info: T('colRealInfo'), get: p => realOf(p), cell: p => tipCell(realOf(p), levelOnly(realOf(p)), 'real') },
    { key: 'now', label: T('colNow'), num: true, nofilter: true, group: T('grpBase'), info: T('colNowInfo'), get: p => p.puntaje, cell: p => tipCell(p.puntaje, levelOnly(p.puntaje)) },
    { key: 'adn', label: T('colAdn'), def: true, group: T('grpBase'), info: T('colAdnInfo'), get: p => adnText(p),
      cell: p => { const ids = adnIds(p); return ids.length ? '<td class="c adn-m" data-tip="' + esc(adnText(p)) + '">' + ids.map(id => ARCH[id][3]).join('') + '</td>' : '<td class="n c">–</td>' } },
    { key: 'ocupa', label: T('colOcupa'), num: true, def: true, nofilter: true, group: T('grpBase'), info: T('colOcupaInfo'), get: p => (areaTop(p, 0) || [])[1], cell: p => areaCell(p, 0) },
    { key: 'conoce', label: T('colConoce'), num: true, def: true, nofilter: true, group: T('grpBase'), info: T('colConoceInfo'), get: p => (areaTop(p, 1) || [])[1], cell: p => areaCell(p, 1) },
    ...CAT_IDS.map(c => ({ key: 'cat:' + c, label: CAT_SHORT[c], num: true, def: true, nofilter: true, group: T('grpCats'), info: (CATS[c] || ['', ''])[1], get: p => catVal(p, c), cell: p => tipCell(catVal(p, c), (CATS[c] || [c])[0] + NL + levelOnly(catVal(p, c))) })),
    { key: 'impacto', label: T('colImpacto'), num: true, def: true, nofilter: true, group: T('grpBase'), info: T('colImpactoInfo'), get: p => p.impacto, cell: p => numCell(p.impacto) },
    { key: 'perfil', label: T('colProfile'), group: T('grpBase'), info: T('colProfileInfo'), get: p => perfilText(p), cell: p => pfCell(p) },
  ]
  if (!orgRows()) cols.push({ key: 'dia', label: T('colDia'), num: true, nofilter: true, group: T('grpBase'), info: T('colDiaInfo'), get: p => p.dia ? Date.parse(p.dia) : null, cell: p => diaCell(p.dia) })
  cols.push({ key: 'dias', label: T('colDays'), num: true, group: T('grpBase'), info: T('colDaysInfo'), get: p => p.dias, cell: p => '<td class="n">' + p.dias + '</td>' })
  if (orgRows()) cols.push({ key: 'activos', label: T('colPeople'), num: true, def: true, group: T('grpBase'), info: T('colPeopleInfo'), get: p => p.activos, cell: p => '<td class="n">' + nf.format(p.activos) + '</td>' })
  if (hasCons) cols.push({ key: 'consumo', label: T('colUsage'), num: true, group: T('grpBase'), info: T('colUsageInfo'), get: p => tok(p),
    cell: p => { const c = p.consumo; return c ? '<td class="n" data-tip="' + esc(fm(T('usageTip'), { in: nf.format(c.entrada || 0), out: nf.format(c.salida || 0), cacheRead: nf.format(c.cache_leida || 0), cacheWrite: nf.format(c.cache_escrita || 0), calls: nf.format(c.llamadas || 0), days: c.dias || 30 })) + '">' + esc(fmtTok(tok(p))) + '</td>' : '<td class="n">–</td>' } })
  DIMS.forEach(id => cols.push({ key: 'dim:' + id, label: NAMES[id][0], num: true, group: fm(T('grpDims'), { cat: (CATS[NAMES[id][1]] || [NAMES[id][1]])[0] }), infoHtml: guideInfo(id), get: p => metricVal(p, id), cell: p => numCell(metricVal(p, id)) }))
  // Every top-level option of a measurable filter is also a hidden column (Áreas de negocio, arquetipos).
  FXM().forEach(F => F.options.forEach(o => {
    const key = 'fx:' + F.id + ':' + o.id
    cols.push({ key, label: o.label.split(' · ')[0], num: true, group: F.label + (F.unit ? ' · ' + F.unit : ''), info: F.label + ' › ' + o.label + NL + fm(T('unitRange'), { unit: F.unit || T('intensity') }), get: p => fxMeasureOf(p, F.id, o), cell: p => numCell(fxMeasureOf(p, F.id, o)) })
  }))
  // An anonymous dataset has no real level, days, DNA nor areas: a column nobody fills is not a column.
  if (anon()) cols = cols.filter(c => c.fixed || filled(c.get))
  colBy = Object.fromEntries(cols.map(c => [c.key, c]))
  order = cols.map(c => c.key)
  vis.clear(); cols.filter(c => c.def).forEach(c => vis.add(c.key))
  }
  const effKeys = () => order.filter(k => colBy[k].fixed || vis.has(k) || k === measure)

  // The header filters (per column) also narrow the team's web and the bell: one scope for the three.
  const passes = p => {
    for (const k in filters) {
      const f = String(filters[k]).trim(); if (f === '' || !colBy[k]) continue
      const v = colBy[k].get(p)
      if (colBy[k].num) { const n = Number(f.replace(',', '.')); if (!isNaN(n) && (v === null || v === undefined || v < n)) return false } else if (String(v == null ? '' : v).toLowerCase().indexOf(f.toLowerCase()) < 0) return false
    }
    return true
  }
  const inScope = p => (seg === 'all' || segOf(p) === seg) && (lvSel === null || levelNo(totalVal(p)) === lvSel) && passesFx(p) && passes(p)

  const box = $('#rank-table'), sc = $('#rank-sc'), moreBox = $('#rank-more')
  const arrow = k => sort.key === k ? '<i class="ord">' + (sort.dir > 0 ? '↑' : '↓') + '</i>' : ''
  const funnel = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16l-6 7v6l-4 2v-8z"/></svg>'
  // Every column has its own icon; a dimension wears its category's, an area or an archetype its own.
  const CIC = J('cicons') || {}
  const colIcon = k => k.indexOf('dim:') === 0 ? CIC['cat:' + NAMES[k.slice(4)][1]] || '' : k.indexOf('fx:area:') === 0 ? (AIC[k.slice(8)] || ['', ''])[1] : k.indexOf('fx:arquetipo:') === 0 ? (ARCH[k.slice(13)] || [0, 0, 0, ''])[3] : k === 'nombre' ? CIC[orgRows() ? 'org' : 'persona'] || '' : CIC[k] || ''
  const drawHead = () => {
    box.classList.remove("fijo")
    const keys = effKeys()
    $('#rank-head').innerHTML = '<tr>' + keys.map(k => {
      const c = colBy[k], f = filters[k] || '', open = openF.has(k) || f !== ''
      const cls = (k === 'pos' ? 's0 ' : k === 'nombre' ? 's1 ' : '') + (k === measure ? 'hl ' : '') + (c.num ? 'tn' : '')
      // 0.12: the help of a column opens on its own name: no extra mark widens the table.
      const infoMark = c.infoHtml ? info(c.infoHtml) : ''
      return '<th class="' + cls + '" data-k="' + esc(k) + '"><div class="th-in"><span class="th-lab" data-k="' + esc(k) + '"' + (c.fixed ? '' : ' draggable="true"') + ' tabindex="0" role="button" data-tip="' + esc(c.label + (c.info ? NL + c.info : '')) + '"><span class="ci">' + colIcon(k) + '</span>' + (k === 'pos' ? '' : '<span class="ct">' + esc(c.label) + '</span>') + arrow(k) + '</span>' + infoMark +
        (k === 'pos' || c.nofilter ? '' : '<button class="th-f' + (f !== '' ? ' on' : '') + '" data-k="' + esc(k) + '" aria-label="' + esc(fm(T('filterBy'), { name: c.label })) + '">' + funnel + '</button>') + '</div>' +
        (open && k !== 'pos' && !c.nofilter ? '<input class="fi" data-k="' + esc(k) + '" value="' + esc(f) + '" placeholder="' + esc(T(c.num ? 'phMin' : 'phContains')) + '" aria-label="' + esc(fm(T('filterOf'), { name: c.label })) + '">' : '') + '</th>'
    }).join('') + '</tr>'
    const head = $('#rank-head')
    head.querySelectorAll('.th-lab').forEach(el => el.onclick = () => {
      const k = el.dataset.k; if (sort.key === k) sort.dir = -sort.dir; else { sort.key = k; sort.dir = colBy[k].num && k !== 'pos' ? -1 : 1 }
      limit = STEP; syncSort(); drawHead(); drawBody()
    })
    head.querySelectorAll('.th-lab').forEach(el => el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const k = el.dataset.k; el.onclick(); const otra = $('#rank-head .th-lab[data-k="' + k + '"]'); if (otra) otra.focus() } })
    head.querySelectorAll('.th-f').forEach(el => el.onclick = () => { const k = el.dataset.k; if (openF.has(k) || (filters[k] || '') !== '') { openF.delete(k); delete filters[k] } else openF.add(k); limit = STEP; drawHead(); drawScoped() })
    head.querySelectorAll('.fi').forEach(el => { el.oninput = () => { filters[el.dataset.k] = el.value; limit = STEP; drawScoped() }; el.onclick = e => e.stopPropagation() })
    // Drag a header to move its column.
    let drag = null
    head.querySelectorAll('.th-lab[draggable]').forEach(el => el.ondragstart = e => { drag = el.dataset.k; try { e.dataTransfer.setData('text/plain', drag); e.dataTransfer.effectAllowed = 'move' } catch (x) {} })
    head.querySelectorAll('th').forEach(th => {
      const k = th.dataset.k
      th.ondragover = e => { if (drag && !colBy[k].fixed) { e.preventDefault(); th.classList.add('over') } }
      th.ondragleave = () => th.classList.remove('over')
      th.ondrop = e => { e.preventDefault(); th.classList.remove('over'); if (!drag || drag === k || colBy[k].fixed) return; const from = order.indexOf(drag), to = order.indexOf(k); order.splice(from, 1); order.splice(to, 0, drag); drag = null; drawHead(); drawBody() }
    })
    edges()
  }
  // The table's order and the level filter live in the URL (replaced in place: «atrás» walks the levels). A reload or a
  // shared link opens the same view. 0.8.0: the company's ranking too, not only the «100x» tab.
  const syncSort = () => {
    let next
    if (cur === 'rank') {
      const rs = parseRank(location.hash)
      if (!rs || rs.member !== null) return
      next = serRank({ member: null, nivel: lvSel === null ? null : String(lvSel), orden: sort.key, dir: dirName() })
    } else {
      const st = parseHash(location.hash)
      if (st.tab !== X_TAB || st.persona) return
      next = serHash({ tab: X_TAB, org: cur === 'x' ? null : cur.slice(2), persona: null, orden: sort.key, dir: dirName(), nivel: lvSel === null ? null : String(lvSel) })
    }
    next = evoOn(next)
    if (next !== location.hash) history.replaceState(null, '', next)
  }
  const nameCell = p => {
    const s = segOf(p)
    return '<td class="s1"><span class="nm" title="' + esc(p.nombre) + '">' + (s === 'none' ? '' : '<i class="seg" style="background:' + SEGC[s] + '" title="' + SEGN[s] + '"></i>') +
      (p.licencia === 'premium' ? '<i class="prem" data-tip="' + esc(T('premium')) + '" aria-label="' + esc(T('premium')) + '"></i>' : '') + esc(p.nombre) + multiMark(p) + '</span>' +
      (p === crownReal ? '<span class="crown" data-tip="' + esc(T('crownReal')) + '">👑</span>' : '') + (p === crownNow && vis.has('now') ? '<span class="crown" data-tip="' + esc(T('crownNow')) + '">👑</span>' : '') +
      (p.yo ? '<span class="tag">' + esc(T('you')) + '</span>' : '') + (p.potencial && p.potencial.puntaje >= 80 && (p.potencial.confianza || 0) >= .75 ? '<span class="crown st" data-tip="' + esc(T('standout')) + '">★</span>' : '') + '</td>'
  }
  // quieto: only the cells change (the selector was pressed): the rows do not come in again.
  const drawBody = quieto => {
    hideTip()
    const keys = effKeys()
    const rows = people.map((p, k) => ({ p, k })).filter(x => inScope(x.p))
    const sk = sort.key
    const getter = sk === null ? (p => mval(p)) : colBy[sk].get
    const dir = sk === null ? -1 : sort.dir
    const isNum = sk === null ? true : !!colBy[sk].num
    rows.sort((a, b) => {
      const va = getter(a.p), vb = getter(b.p), na = va === null || va === undefined || va === '', nb = vb === null || vb === undefined || vb === ''
      if (na || nb) return na && nb ? 0 : na ? 1 : -1
      return (isNum ? (va - vb) : String(va).localeCompare(String(vb), LOC)) * dir
    })
    const cut = rows.slice(0, limit)
    // 0.12: the same table over time, on one scale per column.
    const evoHas = people.some(p => histP(p)), evo = evoHas && EVO.has('tabla'), scales = {}
    const tsw = $('#evo-tabla .evo-sw'); if (tsw) setSw(tsw, evoHas, evo)
    if (evo) keys.forEach(k => { if (k !== 'pos' && k !== 'nombre') scales[k] = scaleOf(k, rows.map(x => x.p)) })
    box.classList.toggle('evo-on', evo)
    const rowHtml = (x, i) => {
      const p = x.p
      return '<tr class="row ' + (p.yo ? 'me' : '') + '" tabindex="0" data-k="' + x.k + '" style="transition-delay:' + Math.min(i, 20) * 28 + 'ms">' + keys.map(k => {
        if (k === 'pos') return '<td class="pos s0">' + String(rankOf.get(p) || i + 1).padStart(2, '0') + '</td>'
        if (k === 'nombre') return nameCell(p)
        const cell = (evo && evoCell(p, k, scales[k])) || colBy[k].cell(p)
        return k === measure ? cell.replace('<td', '<td data-hl="1"') : cell
      }).join('') + '</tr>'
    }
    $('#rank-body').innerHTML = cut.length === 0 ? '<tr><td colspan="' + keys.length + '" class="empty">' + esc(T(orgRows() ? 'emptyOrgs' : 'emptyPeople')) + '</td></tr>' : cut.map(rowHtml).join('')
    $('#rank-body').querySelectorAll('tr.row').forEach(tr => tr.onclick = ev => {
      if (ev.target.closest && ev.target.closest('.info')) return
      const k = +tr.dataset.k
      if (hasMember(k)) location.hash = memberHref(k)
    })
    $('#rank-body').querySelectorAll('tr.row').forEach(tr => tr.onkeydown = ev => { if (ev.key === 'Enter' && ev.target === tr) tr.onclick(ev) })
    const left = rows.length - limit
    // 0.8.0: compact text buttons, no arrows, same width.
    moreBox.innerHTML = rows.length <= STEP ? '' : [['more', 'showMore', left > 0], ['all', 'showAll', left > 0], ['less', 'showLess', limit > STEP]].map(([m, k, on]) => '<button type="button" class="more-b" data-m="' + m + '"' + (on ? '' : ' disabled') + '>' + esc(T(k)) + '</button>').join('')
    moreBox.querySelectorAll('.more-b').forEach(b => b.onclick = () => {
      const m = b.dataset.m
      limit = m === 'all' ? rows.length : m === 'less' ? STEP : limit + STEP
      drawBody()
      if (m === 'less') moreBox.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
    })
    box.classList.toggle('quieto', quieto === true)
    if (quieto !== true) box.classList.remove('shown')
    requestAnimationFrame(() => requestAnimationFrame(() => { box.classList.add('shown'); box.querySelectorAll('.bar i').forEach(b => b.style.transform = 'scaleX(' + (b.dataset.w / 100) + ')') }))
    edges()
  }

  // «Actual | Evolución» on the table: the columns keep the width they had and the rows grow or shrink smoothly around their small charts.
  let cambia = 0
  const drawTabla = () => {
    clearTimeout(cambia)
    const abre = EVO.has('tabla'), ths = Array.from(box.querySelectorAll('thead th'))
    if (!box.classList.contains('fijo')) { const w = ths.map(t => t.getBoundingClientRect().width); ths.forEach((t, i) => { t.style.width = w[i] + 'px' }); box.classList.add('fijo') }
    box.classList.remove('abre', 'cierra')
    if (abre || calm) { drawBody(true); if (!calm) { box.classList.add('abre'); cambia = setTimeout(() => box.classList.remove('abre'), 440) } return }
    setSw($('#evo-tabla .evo-sw'), true, false)
    void box.offsetWidth; box.classList.add('cierra')
    cambia = setTimeout(() => { box.classList.remove('cierra'); drawBody(true) }, 320)
  }

  // Edge chevrons: the table has no scrollbar; hover an edge and it glides.
  const eL = $('#edge-l'), eR = $('#edge-r')
  function edges() { if (!sc || !eL) return; eL.hidden = sc.scrollLeft <= 2; eR.hidden = sc.scrollLeft >= sc.scrollWidth - sc.clientWidth - 2 }
  let slide = 0
  const glide = () => { if (!slide) return; sc.scrollLeft += slide * 8; edges(); requestAnimationFrame(glide) }
  ;[[eL, -1], [eR, 1]].forEach(([el, d]) => {
    if (!el) return
    el.onmouseenter = () => { if (!calm) { slide = d; glide() } }
    el.onmouseleave = () => { slide = 0 }
    el.onclick = () => sc.scrollBy({ left: d * 280, behavior: calm ? 'auto' : 'smooth' })
  })
  if (sc) {
    sc.addEventListener('scroll', edges, { passive: true })
    sc.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { sc.scrollLeft += e.deltaX; edges(); e.preventDefault() } }, { passive: false })
    addEventListener('resize', edges)
  }

  // Filter bar: the measure (categoría › dimensión, plus every measurable filter) and the registry's filters.
  const sel = $('#f-measure')
  const buildMeasure = () => {
    let h = '<option value="total">' + esc(T('totalScore')) + '</option><optgroup label="' + esc(T('catDim')) + '">'
    CAT_IDS.forEach(c => { h += '<option value="cat:' + c + '">' + esc((CATS[c] || [c])[0]) + '</option>' + DIMS.filter(id => NAMES[id][1] === c).map(id => '<option value="dim:' + id + '">' + indent(1) + esc(NAMES[id][0]) + '</option>').join('') })
    h += '</optgroup>'
    FXM().forEach(F => { h += '<optgroup label="' + esc(F.label + (F.unit ? ' · ' + F.unit : '')) + '">' + flat(F).map(o => '<option value="' + esc('fx:' + F.id + ':' + o.id) + '">' + indent(o.depth) + esc(o.label) + '</option>').join('') + '</optgroup>' })
    sel.innerHTML = h
  }
  const buildLevels = () => {
    const el = $('#f-lvl'); if (!el) return
    el.innerHTML = '<option value="">' + esc(T('allLevels')) + '</option>' + LEVELS.map((n, i) => ({ n, v: i + 1 })).reverse().map(x => '<option value="' + x.v + '">' + esc(x.n) + '</option>').join('')
  }
  const buildFilters = () => {
    const host = $('#f-x'); if (!host) return
    host.innerHTML = FX().map(F => '<span class="fx"><select class="f-sel" data-f="' + esc(F.id) + '" aria-label="' + esc(F.label) + '"><option value="">' + esc(F.all) + '</option>' +
      flat(F).map(o => '<option value="' + esc(o.id) + '">' + indent(o.depth) + esc(o.label) + '</option>').join('') + '</select>' + (F.info ? infoT(F.info) : '') + '</span>').join('')
    host.querySelectorAll('.f-sel').forEach(s => s.onchange = () => { pick[s.dataset.f] = s.value; limit = STEP; drawScoped() })
  }
  const measureInfo = () => {
    const el = $('#f-info em'); if (!el) return
    const ul = t => '<ul class="tb">' + t.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>'
    el.innerHTML = measure === 'total' ? ul([T('totalScore'), T('totalScoreInfo')]) : isCat() ? catInfo(measure.slice(4)) : isFx() ? ul([measureName(), T(fxUnit() ? 'range100' : 'intensity100')]) : guideInfo(measure.slice(4))
  }
  const syncBar = () => {
    sel.value = measure
    const tg = $('#f-tog'); if (tg) tg.classList.toggle('on', lvSel !== null || seg !== 'all' || measure !== 'total' || Object.keys(pick).some(k => pick[k]))
    const lv = $('#f-lvl'); if (lv) { lv.value = lvSel === null ? '' : String(lvSel); lv.classList.toggle('on', lvSel !== null) }
    document.querySelectorAll('#f-seg button').forEach(b => b.classList.toggle('on', b.dataset.s === seg))
    document.querySelectorAll('.switch button[data-by]').forEach(x => x.classList.toggle('on', x.dataset.by === by))
    document.querySelectorAll('#f-x .f-sel').forEach(s => { s.value = pick[s.dataset.f] || ''; s.classList.toggle('on', !!s.value) })
    measureInfo()
  }
  // The team's business areas follow the same scope; the open / closed state of each area survives the redraw.
  function drawAreasTeam() {
    const el = document.getElementById('areas-team')
    if (!el || !window.X100_AREAS || !team || !team.admin || anon() || !people.length) return
    const closed = new Set(Array.from(el.querySelectorAll('details.ar-row:not([open])')).map(d => d.dataset.area))
    const r = window.X100_AREAS.team(people.filter(inScope), p => people.indexOf(p))
    el.innerHTML = r.html
    // 0.6.2: a person's Expertise mark opens their sheet (and does not fold the area it sits in).
    el.onclick = e => { const t = e.target && e.target.closest ? e.target.closest('[data-pk]') : null; if (!t) return; e.preventDefault(); if (hasMember(+t.dataset.pk)) location.hash = memberHref(+t.dataset.pk) }
    el.classList.toggle('calc', r.calc); el.classList.add('in')
    el.querySelectorAll('details.ar-row').forEach(d => { if (closed.has(d.dataset.area)) d.open = false })
    paintAreas(el, people.filter(inScope).map(histP).filter(Boolean), true)
  }
  function drawScoped() { drawBody(); drawTeamWeb(); drawGauss(); drawAreasTeam() }
  function redraw() { refresh(); syncSort(); syncBar(); drawHead(); drawScoped() }
  if (sel) {
    sel.onchange = () => { measure = sel.value; sort.key = null; limit = STEP; redraw() }
    document.querySelectorAll('#f-seg button').forEach(b => b.onclick = () => { seg = b.dataset.s; limit = STEP; redraw() })
    const tog = $('#f-tog'); if (tog) tog.onclick = () => { const o = $('#fbar').classList.toggle('open'); tog.setAttribute('aria-expanded', o ? 'true' : 'false') }
    const lvEl = $('#f-lvl'); if (lvEl) lvEl.onchange = () => { lvSel = lvEl.value === '' ? null : +lvEl.value; limit = STEP; redraw() }
    document.querySelectorAll('.switch button[data-by]').forEach(b => b.onclick = () => { by = b.dataset.by; redraw() })
    // Column chooser.
    const pop = $('#cols-pop'), btn = $('#cols-btn')
    const drawPop = () => {
      const groups = []
      cols.filter(c => !c.fixed).forEach(c => { let g = groups.find(x => x.n === c.group); if (!g) { g = { n: c.group, items: [] }; groups.push(g) } g.items.push(c) })
      pop.innerHTML = groups.map(g => '<div class="cp-g"><b>' + esc(g.n) + '</b>' + g.items.map(c => '<label><input type="checkbox" data-k="' + esc(c.key) + '"' + (vis.has(c.key) || c.key === measure ? ' checked' : '') + (c.key === measure ? ' disabled' : '') + '> ' + esc(c.label) + '</label>').join('') + '</div>').join('') + '<button class="cp-reset">' + esc(T('resetCols')) + '</button>'
      pop.querySelectorAll('input').forEach(i => i.onchange = () => { if (i.checked) vis.add(i.dataset.k); else vis.delete(i.dataset.k); drawHead(); drawBody() })
      pop.querySelector('.cp-reset').onclick = () => { vis.clear(); cols.filter(c => c.def).forEach(c => vis.add(c.key)); order = cols.map(c => c.key); drawPop(); drawHead(); drawBody() }
    }
    btn.onclick = e => { e.stopPropagation(); pop.hidden = !pop.hidden; if (!pop.hidden) drawPop() }
    document.addEventListener('click', e => { if (!pop.hidden && !pop.contains(e.target) && e.target !== btn) pop.hidden = true })
    $('#f-clear').onclick = () => { for (const k in filters) delete filters[k]; for (const k in pick) delete pick[k]; openF.clear(); seg = 'all'; lvSel = null; measure = 'total'; sort.key = null; limit = STEP; redraw() }
  }

  // 0.6.1 groupings, for the color of the team's web and of the bell: every family is a way to group the team.
  // person (web only) · seg (desempeño) · arch (lead archetype) · area (top area) · sub (top subarea) · cat (strongest
  // category) · dim (strongest dimension). Category and dimension follow the level switch (real / momentáneo).
  const AMETA = (() => { try { return JSON.parse(document.getElementById('areas-meta').textContent || '{}') } catch (e) { return {} } })()
  const AREA_IDS = (AMETA.areas || []).map(a => a.id), AREA_BY = {}, SUB_BY = {}
  ;(AMETA.areas || []).forEach(a => { AREA_BY[a.id] = a })
  ;(AMETA.subs || []).forEach((s, i) => { SUB_BY[s.id] = { id: s.id, name: s.name, area: s.area, i } })
  const hue = i => 'hsl(' + Math.round((i * 137.5) % 360) + ',46%,62%)'
  const CATC = __CATC__
  const NONE = { key: 'none', label: SEGN.none, color: '#4B4F55' }
  const bestKey = (keys, get) => { let b = null, bv = 0; keys.forEach(id => { const v = get(id); if (typeof v === 'number' && v > bv) { bv = v; b = id } }); return b }
  const areasOk = p => p.areas && p.areas.listo ? p.areas : null
  const topArea = p => { const x = areasOk(p); return x ? bestKey(Object.keys(x.a || {}), id => x.a[id][0]) : null }
  const topSub = p => { const x = areasOk(p); return x ? bestKey(Object.keys(x.s || {}), id => x.s[id][0]) : null }
  const groupOf = (p, k, fam) => {
    if (fam === 'seg') { const s = segOf(p); return { key: s, label: SEGN[s], color: SEGC[s] } }
    if (fam === 'arch') { const a = leadArch(p); return a && ARCH[a] ? { key: a, label: ARCH[a][0], color: ARCH[a][2] } : NONE }
    if (fam === 'area') { const a = topArea(p); return a && AREA_BY[a] ? { key: a, label: AREA_BY[a].name, color: AREA_BY[a].color } : NONE }
    if (fam === 'sub') { const s = topSub(p); return s && SUB_BY[s] ? { key: s, label: SUB_BY[s].name, color: hue(SUB_BY[s].i) } : NONE }
    if (fam === 'cat') { const c = bestKey(CAT_IDS, c => catVal(p, c)); return c ? { key: c, label: (CATS[c] || [c])[0], color: CATC[c] } : NONE }
    if (fam === 'dim') { const d = bestKey(DIMS, d => metricVal(p, d)); return d ? { key: d, label: NAMES[d][0], color: hue(DIMS.indexOf(d)) } : NONE }
    return { key: 'p' + k, label: p.nombre, color: hue(k) }
  }
  // The groups present in a scope, biggest first: [{ key, label, color, ks: [person indexes] }].
  const groupsIn = (ks, fam) => {
    const by = {}
    ks.forEach(k => { const g = groupOf(people[k], k, fam); (by[g.key] = by[g.key] || Object.assign({ ks: [] }, g)).ks.push(k) })
    return Object.keys(by).map(key => by[key]).sort((a, b) => (a.key === 'none') - (b.key === 'none') || b.ks.length - a.ks.length)
  }
  // A color control: the main families as buttons, the rest in a «Más colores» list.
  const paintCtl = (host, main, more, cur, set) => {
    if (!host) return
    host.querySelectorAll('button[data-pf]').forEach(b => { b.classList.toggle('on', b.dataset.pf === cur); b.onclick = () => set(b.dataset.pf) })
    const sel = host.querySelector('select[data-pf]')
    if (sel) { sel.value = more.indexOf(cur) >= 0 ? cur : ''; sel.classList.toggle('on', !!sel.value); sel.onchange = () => set(sel.value || main[0]) }
  }

  ${EVO_JS}
  // Owners and admins: the whole team on one Spiderweb Chart. Click a name or a shape to light it; double-click to open it.
  // Axes: categories, dimensions, archetypes or business areas. A click on an axis measures by it (again: back to the total).
  const TW = document.getElementById('team-web')
  let axesBy = 'cat', paintBy = 'person'
  const picked = new Set()
  const paint = k => groupOf(people[k], k, paintBy).color
  const SVG_FONT = 'Host Grotesk, Segoe UI, system-ui, sans-serif'
  const measureMode = () => isDim() ? 'dim' : isCat() ? 'cat' : isFx() ? ({ arquetipo: 'arch', area: 'area' })[fxParts(measure)[0]] || null : null
  const measureAxis = () => { if (isCat() || isDim()) return measure.slice(4); if (!isFx()) return null; const oid = fxParts(measure)[1]; return measureMode() === 'area' ? oid.split('/')[0] : oid }
  const axisKey = (mode, a) => mode === 'cat' ? 'cat:' + a : mode === 'dim' ? 'dim:' + a : mode === 'arch' ? 'fx:arquetipo:' + a : 'fx:area:' + a
  function drawTeamWeb() {
    if (!TW || !team || !team.admin || !people.length) return
    const mode = measureMode() || axesBy
    const hl = measureAxis()
    const idx = people.map((p, k) => k).filter(k => inScope(people[k]))
    const axes = mode === 'cat' ? CAT_IDS : mode === 'dim' ? DIMS : mode === 'arch' ? Object.keys(ARCH) : AREA_IDS
    const label = a => mode === 'cat' ? (CATS[a] || [a])[0] : mode === 'dim' ? NAMES[a][0] : mode === 'arch' ? ARCH[a][0] : (AREA_BY[a] || { short: a }).short
    const val = (p, a) => {
      if (mode === 'cat') { const v = catVal(p, a); return v === null ? 0 : v / 100 }
      if (mode === 'dim') { const v = metricVal(p, a); return v === null ? 0 : v / 5 }
      if (mode === 'arch') return p.talento && p.talento.listo ? (p.talento.puntajes[a] || 0) / 100 : 0
      const x = areasOk(p); return x && x.a && x.a[a] ? x.a[a][0] / 100 : 0
    }
    TW.querySelectorAll('.switch button[data-ax]').forEach(x => x.classList.toggle('on', x.dataset.ax === mode))
    paintCtl(TW.querySelector('.tw-paint'), ['person', 'arch', 'area'], ['seg', 'cat', 'dim', 'sub'], paintBy, v => { paintBy = v; picked.clear(); drawTeamWeb() })
    const W = 940, cx = W / 2, cy = 470, R = 330, n = axes.length
    const pt = (i, s) => { const an = (i / n) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(an) * R * s, cy + Math.sin(an) * R * s] }
    const poly = vals => vals.map((v, i) => pt(i, Math.max(.03, v)).map(x => x.toFixed(1)).join(',')).join(' ')
    let svg = '<svg viewBox="-170 0 ' + (W + 340) + ' 960" class="tw-svg">'
    for (const s of [.2, .4, .6, .8, 1]) svg += '<polygon points="' + poly(axes.map(() => s)) + '" fill="none" stroke="' + (s === 1 ? '#3A3E43' : '#24272A') + '" stroke-width=".8"/>'
    const ringAt = a => mode === 'cat' ? (BASE.cats[a] ? BASE.cats[a].map(v => v / 100) : null) : mode === 'dim' ? (BASE.dims[a] ? BASE.dims[a].map(v => v / 5) : null) : null
    if (axes.every(ringAt)) {
      for (const k of [0, 1]) svg += '<polygon points="' + poly(axes.map(a => ringAt(a)[k])) + '" ' + RING_ATTR + '><title>' + RN[k] + '</title></polygon>'
      svg += '<line x1="-150" y1="28" x2="-124" y2="28" stroke="#84888E" stroke-width="1.4" stroke-dasharray="1.5 3" stroke-linecap="round"/><text x="-116" y="32" font-size="13" fill="#84888E" font-family="' + SVG_FONT + '">' + RN.join(' · ') + '</text>'
    }
    axes.forEach((a, i) => {
      const on = hl === null || hl === a
      const [x, y] = pt(i, 1); const [lx, ly] = pt(i, mode === 'cat' ? 1.12 : mode === 'dim' ? 1.06 : 1.1); const anchor = lx < cx - 8 ? 'end' : lx > cx + 8 ? 'start' : 'middle'
      const fs = mode === 'cat' ? 17 : mode === 'dim' ? 10.5 : 14
      svg += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + (hl === a ? '#6D92D6' : '#24272A') + '" stroke-width="' + (hl === a ? 1.6 : 1) + '"/>' +
        '<text class="tw-ax" data-axk="' + esc(axisKey(mode, a)) + '" data-tip="' + esc(label(a) + (mode === 'area' ? NL + T('areaAxisTip') : '') + NL + T(hl === a ? 'axisBack' : 'axisMeasure')) + '" x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="' + anchor + '" font-size="' + fs + '" fill="' + (hl === a ? '#E6E8EA' : on ? '#A9ADB1' : '#4B4F55') + '"' + (hl === a ? ' font-weight="600"' : '') + '>' + esc(label(a)) + '</text>'
    })
    const shown = idx.map(k => people[k])
    const eAll = evoTeam(idx, mode), eHtml = EVO.has('equipo') ? eAll : '', caja = s => '<div class="ev-box' + (eHtml ? ' ev' : '') + '">' + s + (eHtml ? '<div class="evo">' + eHtml + '</div>' : '') + '</div>'
    setSw(TW.querySelector('.evo-sw'), eAll !== '', eHtml !== '')
    const withData = shown.filter(p => axes.some(a => val(p, a) > 0))
    const legendBox = TW.querySelector('.tw-lg')
    // Chips: the first 40 people in scope, by the measure; the filters narrow the rest.
    const chipIdx = idx.slice().sort((a, b) => (rankOf.get(people[a]) || 1e9) - (rankOf.get(people[b]) || 1e9)).slice(0, 40)
    const chips = '<div class="tw-chips"><button class="chip all' + (picked.size === 0 ? ' on' : '') + '" data-k="all">' + esc(fm(T('twAll'), { n: idx.length })) + '</button>' + chipIdx.map(k => { const p = people[k]; return '<button class="chip' + (picked.has(k) ? ' on' : '') + '" data-k="' + k + '" style="--c:' + paint(k) + '"><i></i><span class="cn">' + esc(p.nombre) + '</span></button>' }).join('') +
      (idx.length > chipIdx.length ? '<span class="chip-more">+' + (idx.length - chipIdx.length) + '</span>' : '') + '</div>'
    if (withData.length < 2) {
      svg += '<text x="' + cx + '" y="' + (cy - 8) + '" text-anchor="middle" fill="#A9ADB1" font-size="22" font-family="' + SVG_FONT + '">' + esc(T(people.length >= 2 ? 'twNone' : 'twHere')) + '</text>'
      svg += '<text x="' + cx + '" y="' + (cy + 22) + '" text-anchor="middle" fill="#84888E" font-size="15" font-family="' + SVG_FONT + '">' + esc(T(people.length >= 2 ? 'twNoneHint' : 'twHereHint')) + '</text></svg>'
      TW.querySelector('.tw-body').innerHTML = chips + caja(svg)
      if (legendBox) legendBox.innerHTML = ''
      bindAxes()
      return
    }
    // 0.11: the mean of an axis is over whoever has it measured (as calculaMedias): somebody with no data is not a zero.
    const mide = (p, a) => mode === 'cat' ? catVal(p, a) !== null : mode === 'dim' ? metricVal(p, a) !== null : mode === 'arch' ? !!(p.talento && p.talento.listo) : !!areasOk(p)
    const avg = axes.map(a => { const con = shown.filter(p => mide(p, a)); return con.reduce((t, p) => t + val(p, a), 0) / Math.max(1, con.length) })
    idx.forEach(k => {
      const p = people[k], on = picked.has(k), dim = picked.size > 0 && !on, c = paint(k)
      svg += '<polygon class="tw-p" data-k="' + k + '" points="' + poly(axes.map(a => val(p, a))) + '" fill="' + c + '" fill-opacity="' + (on ? .16 : dim ? 0 : .03) + '" stroke="' + c + '" stroke-opacity="' + (on ? 1 : dim ? .06 : .35) + '" stroke-width="' + (on ? 2.4 : 1.1) + '" style="--d:' + (k % 30 * 40) + 'ms" data-tip="' + esc(p.nombre + (adnText(p) ? NL + adnText(p) : '')) + '"></polygon>'
    })
    svg += '<polygon points="' + poly(avg) + '" fill="none" stroke="#E6E8EA" stroke-width="2" stroke-dasharray="6 5" class="tw-avg" data-tip="' + esc(T('twAvg')) + '"></polygon></svg>'
    TW.querySelector('.tw-body').innerHTML = chips + caja(svg)
    // The legend of the grouping: a click lights the whole group (again: all).
    if (legendBox) {
      const gs = paintBy === 'person' ? [] : groupsIn(idx, paintBy)
      legendBox.innerHTML = gs.map(g => { const all = g.ks.length === picked.size && g.ks.every(k => picked.has(k)); return '<button class="lg-b' + (all ? ' on' : '') + '" data-g="' + esc(g.key) + '" style="--c:' + g.color + '"><i></i>' + esc(g.label) + ' <b>' + g.ks.length + '</b></button>' }).join('')
      legendBox.querySelectorAll('.lg-b').forEach(b => b.onclick = () => {
        const g = gs.find(x => x.key === b.dataset.g); if (!g) return
        const all = g.ks.length === picked.size && g.ks.every(k => picked.has(k))
        picked.clear(); if (!all) g.ks.forEach(k => picked.add(k)); drawTeamWeb()
      })
    }
    const toggle = k => { if (k === 'all') picked.clear(); else { k = +k; picked.has(k) ? picked.delete(k) : picked.add(k) } drawTeamWeb() }
    const zoom = k => { if (k !== 'all' && hasMember(+k)) location.hash = memberHref(+k) }
    TW.querySelectorAll('.chip[data-k]').forEach(c => { c.onclick = () => toggle(c.dataset.k); c.ondblclick = () => zoom(c.dataset.k) })
    TW.querySelectorAll('.tw-p').forEach(pl => { pl.onclick = () => toggle(pl.dataset.k); pl.ondblclick = () => zoom(pl.dataset.k) })
    bindAxes()
  }
  function bindAxes() {
    TW.querySelectorAll('.tw-ax').forEach(t => t.onclick = () => {
      const key = t.dataset.axk, mode = measureMode() || axesBy
      axesBy = mode
      measure = measure === key ? 'total' : key; sort.key = null; limit = STEP; redraw()
    })
  }
  if (TW) {
    TW.querySelectorAll('.switch button[data-ax]').forEach(b => b.onclick = () => { axesBy = b.dataset.ax; if (measureMode() && measureMode() !== axesBy) { measure = 'total'; sort.key = null; redraw() } else drawTeamWeb() })
  }

  // Owners and admins: the bell curve of the measure, as tall as the team's web. Each person is a dot; a click on a
  // stretch lists its people, a click on a dot opens that person. Three views: bell, bars and one bell per category.
  const GA = document.getElementById('gauss')
  let gview = 'bell', gpaint = 'seg', gpick = null
  const dotColor = x => groupOf(x.p, x.k, gpaint).color
  const bellPanel = (all, o) => {
    const { x0, y0, w, h, hi, title, mark, key } = o
    const lo = 0, N = all.length
    let g = title ? '<text x="' + (x0 + 16) + '" y="' + (y0 + 26) + '" font-size="17" fill="' + (mark ? '#E6E8EA' : '#A9ADB1') + '" font-family="' + SVG_FONT + '"' + (mark ? ' font-weight="600"' : '') + '>' + esc(title) + '</text>' : ''
    if (N < 3) return g + '<text x="' + (x0 + w / 2) + '" y="' + (y0 + h / 2) + '" text-anchor="middle" fill="#84888E" font-size="15" font-family="' + SVG_FONT + '">' + esc(fm(T('bellFew'), { n: N })) + '</text>'
    const mean = all.reduce((t, x) => t + x.v, 0) / N
    const sd = Math.max(Math.sqrt(all.reduce((t, x) => t + (x.v - mean) * (x.v - mean), 0) / N), (hi - lo) * .01)
    const pl = x0 + 40, pr = x0 + w - 24, top = y0 + (title ? 64 : 46)
    const X = v => pl + (v - lo) / (hi - lo) * (pr - pl)
    // Dots first: stacked so none hides another, as big as the room allows; the curve takes the rest of the height.
    const dots = all.slice().sort((a, b) => a.v - b.v), room = Math.round(h * .32)
    let r = 9, rowsOf = []
    for (const rr of [9, 7, 5.5, 4.4, 3.4, 2.6, 2, 1.5, 1]) {
      r = rr; const gp = rr * 2.3, lastX = [], at = []
      dots.forEach(x => { const px = X(x.v); let row = 0; while (lastX[row] !== undefined && px - lastX[row] < gp) row++; lastX[row] = px; at.push(row) })
      rowsOf = at
      if ((Math.max.apply(null, at.concat(0)) + 1) * gp <= room) break
    }
    const gap = r * 2.3, dh = Math.max(Math.round(h * .12), (Math.max.apply(null, rowsOf.concat(0)) + 1) * gap + 24)
    const ay = y0 + h - dh - 30, ph = ay - top
    const nb = hi === 5 ? 10 : 12, bw = (hi - lo) / nb, counts = Array(nb).fill(0)
    const binOf = v => Math.min(nb - 1, Math.max(0, Math.floor((v - lo) / bw)))
    all.forEach(x => counts[binOf(x.v)]++)
    const pdf = v => Math.exp(-((v - mean) * (v - mean)) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI))
    const peak = Math.max(gview === 'bars' ? 0 : N * bw * pdf(mean), Math.max.apply(null, counts), 1)
    const Y = c => ay - (c / peak) * ph * .92
    counts.forEach((c, i) => {
      const bx = X(lo + i * bw) + 1, bwid = X(lo + bw) - X(lo) - 2, on = gpick && gpick.key === key && gpick.i === i
      if (c > 0) g += '<rect x="' + bx.toFixed(1) + '" y="' + Y(c).toFixed(1) + '" width="' + bwid.toFixed(1) + '" height="' + (ay - Y(c)).toFixed(1) + '" fill="' + (on ? '#6D92D6' : '#E6E8EA') + '" fill-opacity="' + (on ? .35 : gview === 'bars' ? .2 : .045) + '"/>'
      if (c > 0 && gview === 'bars') g += '<text x="' + (bx + bwid / 2).toFixed(1) + '" y="' + (Y(c) - 8).toFixed(1) + '" text-anchor="middle" font-size="12" fill="#A9ADB1" font-family="monospace">' + c + '</text>'
      g += '<rect class="g-bin" x="' + bx.toFixed(1) + '" y="' + top + '" width="' + bwid.toFixed(1) + '" height="' + (ay - top) + '" fill="transparent" data-key="' + key + '" data-i="' + i + '" data-a="' + num1(lo + i * bw) + '" data-b="' + num1(lo + (i + 1) * bw) + '" data-tip="' + esc(fm(T('binHead'), { n: c, unit: unit(c), a: num1(lo + i * bw), b: num1(lo + (i + 1) * bw) }) + NL + T('binClick')) + '"/>'
    })
    if (gview !== 'bars') {
      let d = ''
      for (let i = 0; i <= 120; i++) { const v = lo + (hi - lo) * i / 120; d += (i ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(N * bw * pdf(v)).toFixed(1) }
      g += '<path d="' + d + 'L' + X(hi).toFixed(1) + ' ' + ay + 'L' + X(lo).toFixed(1) + ' ' + ay + 'Z" fill="#6D92D6" fill-opacity=".08" pointer-events="none"/><path d="' + d + '" fill="none" stroke="#6D92D6" stroke-width="1.8" pointer-events="none"' + (calm ? '' : ' pathLength="1" stroke-dasharray="1" class="g-draw"') + '/>'
    }
    ;[[mean - sd, '−1σ'], [mean, T('mean')], [mean + sd, '+1σ']].forEach(([v, t], i) => {
      if (v < lo || v > hi) return
      g += '<line x1="' + X(v).toFixed(1) + '" x2="' + X(v).toFixed(1) + '" y1="' + (top - 6) + '" y2="' + ay + '" stroke="' + (i === 1 ? '#E6E8EA' : '#84888E') + '" stroke-width="1" stroke-dasharray="' + (i === 1 ? '5 4' : '2 4') + '" pointer-events="none"/><text x="' + X(v).toFixed(1) + '" y="' + (top - 12) + '" text-anchor="middle" font-size="12" fill="#A9ADB1" font-family="monospace">' + t + ' ' + num1(v) + '</text>'
    })
    g += '<line x1="' + pl + '" x2="' + pr + '" y1="' + ay + '" y2="' + ay + '" stroke="#3A3E43"/>'
    const stepT = hi === 5 ? 1 : 20
    for (let v = lo; v <= hi; v += stepT) g += '<text x="' + X(v).toFixed(1) + '" y="' + (ay + 17) + '" text-anchor="middle" font-size="12" fill="#84888E" font-family="monospace">' + v + '</text>'
    dots.forEach((x, i) => {
      g += '<circle class="g-dot" cx="' + X(x.v).toFixed(1) + '" cy="' + (ay + 30 + r + rowsOf[i] * gap).toFixed(1) + '" r="' + r + '" fill="' + dotColor(x) + '" fill-opacity=".9" data-k="' + x.k + '" data-tip="' + esc(x.p.nombre + NL + num1(x.v) + ' · ' + SEGN[segOf(x.p)] + (adnText(x.p) ? NL + adnText(x.p) : '')) + '"/>'
    })
    return g
  }
  function drawGauss() {
    if (!GA || !team || !team.admin || !people.length) return
    const body = GA.querySelector('.g-body'), lg = GA.querySelector('.g-lg')
    GA.querySelectorAll('.switch button[data-gv]').forEach(x => x.classList.toggle('on', x.dataset.gv === gview))
    paintCtl(GA.querySelector('.g-paint'), ['seg', 'arch', 'area'], ['cat', 'dim', 'sub'], gpaint, v => { gpaint = v; drawGauss() })
    const scoped = people.map((p, k) => ({ p, k })).filter(x => inScope(x.p))
    GA.querySelector('.g-t').textContent = (gview === 'cats' ? T('bellCats') : measureName()) + T(by === 'real' ? 'bellReal' : 'bellNow') + ' · ' + scoped.length + ' ' + unit(scoped.length)
    const W = 1280, H = 960
    let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="g-svg" role="img" aria-label="' + esc(T('bellAria')) + '">'
    let stats = null
    const eHas = scoped.filter(x => histP(x.p)).length > 2, eOn = eHas && EVO.has('campana')
    setSw(GA.querySelector('.evo-sw'), eHas, eOn)
    G3.length = 0
    GA.classList.toggle('ev', eOn)
    // The same frame as the bell of today, always. On a phone the drawing is smaller, not its letters.
    const movil = innerWidth < 720, eV = movil ? 460 : W, eL = eV * H / W, de = gview === 'cats' ? 2 : 1, eW = eV / de, eH = eL / de, eCats = gview === 'cats' ? CAT_IDS : [null]
    if (eOn) g = g.replace('0 0 ' + W + ' ' + H, '0 0 ' + eV + ' ' + eL) + eCats.map((c, i) => campana3d(scoped, evoKey(c ? 'cat:' + c : measure), c ? 100 : measureHi(), { x0: (i % 2) * eW, y0: Math.floor(i / 2) * eH, w: eW, h: eH, title: c ? (CATS[c] || [c])[0] : '' })).join('')
    else if (gview === 'cats') {
      CAT_IDS.forEach((c, i) => {
        const all = scoped.map(x => ({ p: x.p, k: x.k, v: catVal(x.p, c) })).filter(x => x.v !== null)
        g += bellPanel(all, { x0: (i % 2) * 640, y0: Math.floor(i / 2) * 480, w: 640, h: 480, hi: 100, title: (CATS[c] || [c])[0], mark: measure === 'cat:' + c, key: 'cat:' + c })
      })
      g += '<line x1="640" x2="640" y1="20" y2="940" stroke="#24272A"/><line x1="20" x2="1260" y1="480" y2="480" stroke="#24272A"/>'
    } else {
      const all = scoped.map(x => ({ p: x.p, k: x.k, v: mval(x.p) })).filter(x => x.v !== null && x.v !== undefined)
      if (all.length < 3) {
        let ph = ''
        for (let i = 0; i <= 80; i++) { const x = 60 + i * 14.5, y = 620 - 420 * Math.exp(-Math.pow((i - 40) / 15, 2) / 2); ph += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1) }
        g += '<path d="M60 620H1220" stroke="#3A3E43"/><path d="' + ph + '" fill="none" stroke="#6D92D6" stroke-opacity=".35" stroke-width="1.6" stroke-dasharray="6 6"/>' +
          '<text x="640" y="330" text-anchor="middle" fill="#A9ADB1" font-size="24" font-family="' + SVG_FONT + '">' + esc(T('bellHere')) + '</text>' +
          '<text x="640" y="364" text-anchor="middle" fill="#84888E" font-size="16" font-family="' + SVG_FONT + '">' + esc(fm(T('bellHereHint'), { n: all.length })) + '</text>'
      } else {
        g += bellPanel(all, { x0: 0, y0: 0, w: W, h: H, hi: measureHi(), key: 'one' })
        const mean = all.reduce((t, x) => t + x.v, 0) / all.length
        stats = fm(T('bellStats'), { mean: num1(mean), sd: num1(Math.sqrt(all.reduce((t, x) => t + (x.v - mean) * (x.v - mean), 0) / all.length)) })
      }
    }
    body.innerHTML = g + '</svg>'
    const gs = gpaint === 'seg' ? ['top', 'mid', 'low'].map(s => ({ color: SEGC[s], label: SEGN[s], ks: scoped.filter(x => segOf(x.p) === s) })) : groupsIn(scoped.map(x => x.k), gpaint)
    lg.innerHTML = gs.slice(0, 14).map(g => '<span><i style="background:' + g.color + '"></i>' + esc(g.label) + ' <b class="mono">' + g.ks.length + '</b></span>').join('') + (gs.length > 14 ? '<span class="mono">+' + (gs.length - 14) + '</span>' : '') + (stats ? '<span class="mono">' + stats + '</span>' : '')
    body.querySelectorAll('.g-dot').forEach(c => c.onclick = () => { if (hasMember(+c.dataset.k)) location.hash = memberHref(+c.dataset.k) })
    body.querySelectorAll('.g-bin').forEach(b => b.onclick = () => {
      const same = gpick && gpick.key === b.dataset.key && gpick.i === +b.dataset.i
      gpick = same ? null : { key: b.dataset.key, i: +b.dataset.i, a: +b.dataset.a, b: +b.dataset.b }
      drawGauss()
    })
    // The people of the chosen stretch.
    const out = GA.querySelector('.g-list')
    if (!gpick) { out.innerHTML = ''; return }
    const valOf = p => gpick.key === 'one' ? mval(p) : catVal(p, gpick.key.slice(4))
    const last = gpick.b >= (gpick.key === 'one' ? measureHi() : 100) - 1e-9
    const inBin = scoped.filter(x => { const v = valOf(x.p); return v !== null && v !== undefined && v >= gpick.a && (v < gpick.b || (last && v <= gpick.b)) }).sort((a, b) => valOf(b.p) - valOf(a.p))
    out.innerHTML = '<div class="gl-h">' + esc(fm(T('binHead'), { n: inBin.length, unit: unit(inBin.length), a: num1(gpick.a), b: num1(gpick.b) })) + '<button class="btn gl-x" aria-label="' + esc(T('close')) + '">' + esc(T('close')) + '</button></div><div class="gl-b">' +
      inBin.map(x => (hasMember(x.k) ? '<a class="chip" href="' + esc(memberHref(x.k)) + '"' : '<span class="chip"') + ' style="--c:' + dotColor(x) + '"><i></i><span class="cn">' + esc(x.p.nombre) + '</span><b class="mono">' + num1(valOf(x.p)) + '</b>' + (hasMember(x.k) ? '</a>' : '</span>')).join('') + '</div>'
    out.querySelector('.gl-x').onclick = () => { gpick = null; drawGauss() }
  }
  if (GA) {
    GA.querySelectorAll('.switch button[data-gv]').forEach(b => b.onclick = () => { gview = b.dataset.gv; gpick = null; drawGauss() })
  }

  // Ideal partner and ideal master of a subject: the own sheet (MINE, the viewer) or any person of the team (their sheet).
  // subject = { k: index in people (-1 for MINE), name, own, metricas: { id: [now, real] }, talento: { archetype: 0-100 } | null }.
  // The subject is never its own candidate. Returns null when there is not enough data.
  // «Usuario 06» has no first name: the whole label is the name.
  const firstOf = name => anon() ? String(name || '') : String(name || '').split(' ')[0]
  const buddiesOf = subject => {
    if (!team || !people.length) return null
    const mine = subject.metricas || {}
    const others = people.map((p, k) => ({ p, k })).filter(x => (subject.k < 0 ? !x.p.yo : x.k !== subject.k) && x.p.metricas)
    const my = id => { const m = mine[id]; return m ? (m[1] == null ? m[0] : m[1]) : null }
    const their = (p, id) => { const m = p.metricas[id]; return m ? (m[1] == null ? m[0] : m[1]) : null }
    const ids = Object.keys(mine).filter(id => NAMES[id] && my(id) !== null).sort((a, b) => my(a) - my(b))
    if (ids.length < 3 || others.length === 0) return null
    const first = firstOf(subject.name)
    const isOwn = subject.own
    const link = (x, inner) => hasMember(x.k) ? '<a class="pp" href="' + esc(memberHref(x.k)) + '">' + inner + '</a>' : '<div class="pp">' + inner + '</div>'
    const card = (x, tail) => {
      const a = leadArch(x.p) ? ARCH[leadArch(x.p)] : null
      return '<span class="pp-i">' + (a ? a[3] : '') + '</span><span class="pp-b"><b class="pp-n">' + esc(x.p.nombre) + '</b>' + (a ? '<small style="color:' + a[2] + '">' + esc(adnText(x.p)) + '</small>' : '') + '<span class="pp-r">' + esc(tail.reason) + '</span></span><span class="pp-s">' + tail.score + '</span>'
    }
    // Ideal master: the highest real level on the subject's weakest dimensions.
    const weak = ids.filter(id => others.some(x => their(x.p, id) !== null)).slice(0, 5)
    const masters = others.map(x => {
      const vals = weak.map(id => ({ id, v: their(x.p, id) })).filter(y => y.v !== null)
      if (vals.length < Math.min(3, weak.length)) return null
      const avg = vals.reduce((t, y) => t + y.v, 0) / vals.length
      const wins = vals.filter(y => y.v > my(y.id)).sort((a, b) => (b.v - my(b.id)) - (a.v - my(a.id)))
      return wins.length === 0 ? null : { x, avg, wins }
    }).filter(Boolean).sort((a, b) => b.avg - a.avg || b.wins.length - a.wins.length).slice(0, 3)
    const master = masters.length === 0 ? '<p class="empty">' + esc(fm(T(isOwn ? 'masterNoneOwn' : 'masterNoneThem'), { name: first })) + '</p>' :
      masters.map(m => link(m.x, card(m.x, { score: num1(m.avg), reason: fm(T(isOwn ? 'masterReasonOwn' : 'masterReasonThem'), { name: first, list: m.wins.slice(0, 3).map(y => fm(T(isOwn ? 'winOwn' : 'winThem'), { name: NAMES[y.id][0], v: y.v, mine: my(y.id) })).join(', ') }) }))).join('')
    // Ideal partner: strong where the subject is weak, in the talent X-ray and in the dimensions.
    const tm = subject.talento || null
    const mates = others.map(x => {
      let tf = null, topA = []
      const tp = x.p.talento && x.p.talento.listo ? x.p.talento.puntajes : null
      if (tm && tp) {
        let num = 0, den = 0
        Object.keys(tm).forEach(a => { const w = Math.pow(100 - tm[a], 2) / 10000; num += w * (tp[a] || 0); den += w })
        tf = den > 0 ? num / den / 100 : null
        topA = Object.keys(tm).map(a => ({ a, s: (tp[a] || 0) * (100 - tm[a]) })).sort((p, q) => q.s - p.s).slice(0, 2).filter(y => y.s > 0).map(y => (ARCH[y.a] || [y.a])[0])
      }
      let num = 0, den = 0
      const gaps = []
      ids.forEach(id => { const t = their(x.p, id); if (t === null) return; const w = (5 - my(id)) / 4; num += w * Math.max(0, t - my(id)) / 4; den += w; if (t > my(id)) gaps.push({ id, g: (t - my(id)) * (1 + w) }) })
      const mf = den > 0 ? num / den : null
      if (mf === null && tf === null) return null
      const score = tf === null ? mf : mf === null ? tf : .5 * tf + .5 * mf
      return { x, score, topA, gaps: gaps.sort((a, b) => b.g - a.g).slice(0, 2) }
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 5)
    const mate = mates.length === 0 ? '<p class="empty">' + esc(T('mateNone')) + '</p>' : mates.map(m => {
      const parts = []
      if (m.topA.length) parts.push(fm(T(isOwn ? 'mateStrongOwn' : 'mateStrongThem'), { areas: m.topA.join(T('and')) }))
      if (m.gaps.length) parts.push(fm(T(isOwn ? (parts.length ? 'mateFillOwnAlso' : 'mateFillOwn') : (parts.length ? 'mateFillThemAlso' : 'mateFillThem')), { dims: m.gaps.map(y => NAMES[y.id][0]).join(T('and')) }))
      return link(m.x, card(m.x, { score: Math.round(m.score * 100), reason: parts.join(' ') + '.' }))
    }).join('')
    return { mate, master }
  }
  // the own sheet: my ideal partner and my ideal master.
  const drawBuddies = () => {
    const root = document.getElementById('buddies')
    if (!root) return
    const b = buddiesOf({ k: -1, name: '', own: true, metricas: MINE.metricas || {}, talento: MINE.talento || null })
    if (!b) return
    document.getElementById('bd-mate').innerHTML = b.mate
    document.getElementById('bd-master').innerHTML = b.master
    root.hidden = false
  }

  // A person's talent DNA, drawn from what the team sends ({ listo, par, top, puntajes }) and the archetypes' fixed
  // texts. Nothing local travels: no evidence, no phrases. ARCH[id] = [name, alias, color, icon, talent, genius, kryptonite, gives, roles, xray]; 0.6.2: the four
  // texts come in the third person (talent.ts «them»): the page script only draws other people's sheets.
  const talentWebOf = t => {
    const ids = Object.keys(ARCH), n = ids.length, w = 860, cx = 430, cy = 360, r = 230
    const lead = t.top[0], tone = ARCH[lead] ? ARCH[lead][2] : '#84888E'
    const at = (i, s) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(a) * r * s, cy + Math.sin(a) * r * s] }
    const pts = sh => sh.map((s, i) => at(i, s).map(x => x.toFixed(1)).join(',')).join(' ')
    let g = [.2, .4, .6, .8, 1].map(s => '<polygon points="' + pts(ids.map(() => s)) + '" fill="none" stroke="' + (s === 1 ? '#3A3E43' : '#24272A') + '" stroke-width="' + (s === 1 ? 1 : .75) + '"' + (s === 1 ? ' stroke-dasharray="2 4"' : '') + '/>').join('')
    g += ids.map((_, i) => '<line x1="' + cx + '" y1="' + cy + '" x2="' + at(i, 1)[0].toFixed(1) + '" y2="' + at(i, 1)[1].toFixed(1) + '" stroke="#24272A" stroke-width=".75"/>').join('')
    const shares = ids.map(id => Math.max(.04, (t.puntajes[id] || 0) / 100))
    g += '<polygon points="' + pts(shares) + '" fill="' + tone + '" fill-opacity=".14" stroke="' + tone + '" stroke-width="1.6" stroke-linejoin="round"/>'
    ids.forEach((id, i) => {
      const a = ARCH[id], top = t.top.slice(0, 2).indexOf(id) >= 0, [px, py] = at(i, shares[i]), [x, y] = at(i, 1.14)
      const anchor = x < cx - 12 ? 'end' : x > cx + 12 ? 'start' : 'middle'
      g += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="' + (top ? 5 : 3) + '" fill="' + (top ? '#E9D25B' : a[2]) + '"/>'
      g += '<g class="ax" data-tip="' + esc(a[0] + ' · ' + a[1] + ': ' + (t.puntajes[id] || 0) + NL + (a[9] || '')) + '"><text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + anchor + '" font-size="15" font-weight="' + (top ? 600 : 450) + '" fill="' + a[2] + '" fill-opacity="' + (top ? 1 : .82) + '" font-family="' + SANS + '">' + esc(a[0]) + '<tspan fill="#84888E" font-family="' + MONO + '" font-size="12"> ' + esc(t.puntajes[id] || 0) + '</tspan></text>' +
        '<text x="' + x.toFixed(1) + '" y="' + (y + 17).toFixed(1) + '" text-anchor="' + anchor + '" font-size="11.5" fill="#84888E" font-family="' + SANS + '">' + esc(a[1]) + '</text></g>'
    })
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' 720" role="img" aria-label="' + esc(T('talentAria')) + '"><rect width="' + w + '" height="720" fill="#0D0E11"/><rect x=".5" y=".5" width="' + (w - 1) + '" height="719" fill="none" stroke="#24272A"/>' + g + '</svg>'
  }
  const talentHtml = p => {
    if (anon()) return ''
    const t = p.talento
    const head = '<h2 class="adn-title">' + esc(fm(T('adnOf'), { name: p.nombre })) + infoT(T('adnOfInfo')) + '</h2>'
    if (!t || !t.listo || !t.top || !t.top[0] || !ARCH[t.top[0]]) return '<section class="talent"><div class="adn"><div class="adn-head"><div>' + head + '<h3 class="adn-name" style="color:#84888E">' + esc(T('forming')) + '</h3></div></div><div class="adn-duo"><div><b>' + esc(T('forming')) + '</b><p>' + esc(T('adnForming')) + '</p></div></div></div></section>'
    const a = ARCH[t.top[0]], b = ARCH[t.top[1]] || null
    const name = t.par ? adnText(p) : (b ? a[1] + ' + ' + b[1] : a[1])
    const low = Object.keys(ARCH).filter(id => typeof t.puntajes[id] === 'number').sort((x, y) => t.puntajes[x] - t.puntajes[y]).slice(0, 2).map(id => ARCH[id])
    const roles = Array.from(new Set((a[8] || []).concat(b ? b[8] || [] : []))).slice(0, 4)
    return '<section class="talent"><div class="adn"><div class="adn-head"><span class="adn-ic">' + a[3] + (b ? b[3] : '') + '</span><div>' + head +
      '<h3 class="adn-name" style="color:' + a[2] + '">' + esc(name) + '<small>' + esc(a[0] + (b ? ' + ' + b[0] : '')) + '</small></h3></div></div>' +
      '<div class="adn-duo"><div><b>' + esc(T('superpower')) + infoT(a[4] || '') + '</b><p>' + esc(a[5] || '') + '</p></div><div class="kr"><b>' + esc(T('kryptonite')) + infoT(T('kryptoInfo')) + '</b><p>' + esc(a[6] || '') + '</p></div></div>' +
      '<div class="viz" data-evb="adn"><div class="spot">' + talentWebOf(t) + '</div>' + EVOSW.split('@@').join('adn') + '</div>' +
      '<div class="adn-grid">' + (low.length === 2 ? '<div><b>' + esc(T('complement')) + infoT(fm(T('complementInfo'), { a: low[0][0], b: low[1][0] })) + '</b><p>' + esc(fm(T('complementLine'), { a: low[0][7] || '', b: low[1][7] || '' })) + '</p></div>' : '') +
      (roles.length ? '<div><b>' + esc(T('roles')) + infoT(T('rolesInfo')) + '</b><p>' + roles.map(esc).join(' · ') + '</p></div>' : '') + '</div></div></section>'
  }

  // A member's full view (0.6.1: everyone sees everyone's), drawn here from the data the page already has (no extra files).
  // Same Spiderweb Charts as the person's own: today in blue, the real level in dashed gold, the group's Master in mint.
  // The hover of each axis opens the floating card with the guide (same content as the person's own card).
  const HEADS = J('heads') || {}
  const lvl = v => v === null || v === undefined ? '–' : Number(v).toFixed(1)
  const headline = (c, v) => v === null || v === undefined ? T('noData') : ((HEADS[c] || [])[Math.min(4, Math.floor(v / 20))] || '')
  const SANS = "'Host Grotesk','Segoe UI',system-ui,sans-serif", MONO = "'Geist Mono',ui-monospace,Consolas,monospace"
  const memberWeb = (p, c) => {
    const w = 660, cx = 330, cy = 330, r = 150, m = p.metricas || {}
    const ids = DIMS.filter(id => NAMES[id][1] === c), n = ids.length
    const lv = id => m[id] && typeof m[id][0] === 'number' ? m[id][0] : null
    const pv = id => m[id] && typeof m[id][1] === 'number' ? m[id][1] : null
    const at = (i, l) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(a) * r * (l / 5), cy + Math.sin(a) * r * (l / 5)] }
    const pts = ls => ls.map((l, i) => at(i, l).map(x => x.toFixed(1)).join(',')).join(' ')
    const levels = ids.map(id => Math.max(.35, lv(id) || 0))
    const hasReal = ids.some(id => pv(id) !== null)
    const reals = ids.map((id, i) => Math.max(levels[i], pv(id) || 0))
    const target = pts(levels), start = pts(levels.map(() => .05))
    let g = [1, 2, 3, 4, 5].map(l => '<polygon points="' + pts(ids.map(() => l)) + '" fill="none" stroke="' + (l === 5 ? '#3A3E43' : '#24272A') + '" stroke-width="' + (l === 5 ? 1 : .75) + '"' + (l === 5 ? ' stroke-dasharray="2 4"' : '') + '/>').join('')
    g += ids.map((_, i) => '<line x1="' + cx + '" y1="' + cy + '" x2="' + at(i, 5)[0].toFixed(1) + '" y2="' + at(i, 5)[1].toFixed(1) + '" stroke="#24272A" stroke-width=".75"/>').join('')
    const hasRings = ids.length > 0 && ids.every(id => BASE.dims[id])
    if (hasRings) for (const k of [0, 1]) g += '<polygon points="' + pts(ids.map(id => BASE.dims[id][k])) + '" ' + RING_ATTR + '><title>' + RN[k] + '</title></polygon>'
    if (hasReal) g += '<polygon points="' + pts(reals) + '" fill="#E9D25B" fill-opacity=".06" stroke="#E9D25B" stroke-width="1.3" stroke-dasharray="5 4" stroke-linejoin="round" opacity="0"><animate attributeName="points" values="' + target + ';' + pts(reals) + '" begin=".4s" dur=".56s" calcMode="spline" keyTimes="0;1" keySplines=".16 1 .3 1" fill="freeze"/><animate attributeName="opacity" values="0;1" begin=".4s" dur=".2s" fill="freeze"/></polygon>'
    g += '<polygon points="' + target + '" fill="#6D92D6" fill-opacity=".18" stroke="#E6E8EA" stroke-width="1.3" stroke-linejoin="round"><animate attributeName="points" values="' + start + ';' + target + '" dur=".56s" calcMode="spline" keyTimes="0;1" keySplines=".16 1 .3 1" fill="freeze"/></polygon>'
    const scored = ids.map((id, i) => ({ id, i })).filter(x => lv(x.id) !== null)
    const best = scored.slice().sort((a, b) => lv(b.id) - lv(a.id))[0], worst = scored.slice().sort((a, b) => lv(a.id) - lv(b.id))[0]
    const spread = best && worst && lv(best.id) > lv(worst.id)
    let hasMaster = false
    ids.forEach((id, i) => {
      const top = team.metricas && team.metricas[id] ? team.metricas[id].master_nivel : null
      if (top === null || top === undefined) return
      hasMaster = true
      const [x, y] = at(i, Math.max(.35, top))
      g += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.4" fill="#0D0E11" stroke="#4FD1A5" stroke-width="1.6"/>'
    })
    scored.forEach(({ i }) => {
      const [x, y] = at(i, levels[i]), isW = spread && worst.i === i
      g += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (isW ? 3.6 : 2.4) + '" fill="' + (isW ? '#6D92D6' : '#E6E8EA') + '">' + (isW && !calm ? '<animate attributeName="r" values="3.6;7;3.6" dur=".56s" begin=".6s" repeatCount="indefinite"/>' : '') + '</circle>'
    })
    const callout = (x, text, tone) => { const [px, py] = at(x.i, Math.max(1.4, levels[x.i]) * .55); return '<text x="' + px.toFixed(1) + '" y="' + py.toFixed(1) + '" text-anchor="middle" font-size="10" letter-spacing=".08em" fill="' + tone + '" font-family="' + SANS + '">' + esc(text) + '</text>' }
    if (spread) g += callout(best, T('strength'), '#A9ADB1') + callout(worst, T('nextJump'), '#6D92D6')
    ids.forEach((id, i) => {
      const [x, y] = at(i, 6.1), [vx, vy] = at(i, 5), name = NAMES[id][0]
      const anchor = x < cx - 10 ? 'end' : x > cx + 10 ? 'start' : 'middle', tw = name.length * 7 + 30
      const hx = anchor === 'end' ? x - tw : anchor === 'middle' ? x - tw / 2 : x
      const mt = team.metricas && team.metricas[id] || {}
      const v = [lvl(lv(id)), hasReal ? lvl(pv(id) === null ? lv(id) : pv(id)) : '', lvl(mt.media), mt.master || '', mt.master_nivel === null || mt.master_nivel === undefined ? '' : lvl(mt.master_nivel)].join('|')
      g += '<g class="ax" data-gx="' + id + '" data-v="' + esc(v) + '"><line x1="' + cx + '" y1="' + cy + '" x2="' + vx.toFixed(1) + '" y2="' + vy.toFixed(1) + '" stroke="transparent" stroke-width="16"/><rect x="' + hx.toFixed(1) + '" y="' + (y - 12).toFixed(1) + '" width="' + tw + '" height="22" fill="transparent"/><text class="lbl" x="' + x.toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="' + anchor + '" font-size="12.5" fill="' + (lv(id) === null ? '#84888E' : '#A9ADB1') + '" font-family="' + SANS + '">' + esc(name) + '<tspan fill="#84888E" font-family="' + MONO + '" font-size="11"> ' + lvl(lv(id)) + '</tspan></text></g>'
    })
    const value = p.categorias ? p.categorias[c] : null
    const realValue = p.potencial && p.potencial.categorias ? p.potencial.categorias[c] : null
    const grp = team.categorias && team.categorias[c] || {}
    const tip = [realValue == null ? fm(T('memberTip'), { v: value == null ? '–' : value, avg: grp.media == null ? '–' : grp.media }) : fm(T('memberTipReal'), { v: value == null ? '–' : value, r: realValue, avg: grp.media == null ? '–' : grp.media })]
      .concat(grp.master ? [fm(T('masterLine'), { name: grp.master })] : [], String((CATS[c] || ['', ''])[1] || '').split(NL)).join(NL)
    const legend = '<g font-family="' + SANS + '" font-size="11.5"><line x1="20" y1="86" x2="40" y2="86" stroke="#E6E8EA" stroke-width="1.6"/><text x="46" y="90" fill="#A9ADB1">' + esc(T('nowName')) + '</text>' +
      (hasReal ? '<line x1="150" y1="86" x2="170" y2="86" stroke="#E9D25B" stroke-width="1.6" stroke-dasharray="5 3"/><text x="176" y="90" fill="#A9ADB1">' + esc(T('realName')) + '</text>' : '') +
      '<g class="sp">' + (hasMaster ? '<circle cx="264" cy="86" r="3.4" fill="#0D0E11" stroke="#4FD1A5" stroke-width="1.6"/><text x="273" y="90" fill="#A9ADB1">' + esc(T('masterLegend')) + '</text>' : '') +
      (hasRings ? '<line x1="400" y1="86" x2="420" y2="86" stroke="#84888E" stroke-width="1.4" stroke-dasharray="1.5 3" stroke-linecap="round"/><text x="426" y="90" fill="#84888E">' + RN.join(' · ') + '</text>' : '') + '</g></g>'
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' 620" width="600" height="564" role="img"><rect width="' + w + '" height="620" fill="#0D0E11"/><rect x=".5" y=".5" width="' + (w - 1) + '" height="619" fill="none" stroke="#24272A"/>' +
      '<text x="20" y="32" font-size="12" fill="#84888E" font-family="' + SANS + '" letter-spacing=".08em">' + esc(TITLES[c] || '') + '</text>' +
      '<text x="20" y="60" font-size="20" fill="#E6E8EA" font-family="' + SANS + '" letter-spacing="-.01em">' + esc(headline(c, realValue == null ? value : realValue)) + '</text>' + legend +
      '<g class="msc" data-tip="' + esc(tip) + '"><rect x="490" y="10" width="154" height="74" fill="transparent"/><text x="640" y="46" text-anchor="end" font-size="34" fill="#E6E8EA" font-family="' + MONO + '">' + (value == null ? '—' : value) + '<tspan font-size="13" fill="#84888E">' + esc(T('outOf')) + '</tspan></text>' +
      (realValue == null ? '' : '<text x="640" y="70" text-anchor="end" font-size="12" fill="#E9D25B" font-family="' + MONO + '">' + esc(fm(T('realShort'), { n: realValue })) + '</text>') + '</g><g class="sp">' + g + '</g></svg>'
  }
  // Up to five ways to improve in a category: the evaluator's advice first, then the first step of the weakest dimensions.
  const climb = (p, c) => {
    const m = p.metricas || {}
    const advice = (p.recomendaciones || []).filter(x => x.categoria === c).map(x => x.texto).slice(0, 3)
    const weak = DIMS.filter(id => NAMES[id][1] === c && ((m[id] && m[id][0]) || 0) < 4.5).sort((a, b) => ((m[a] && m[a][0]) || 0) - ((m[b] && m[b][0]) || 0)).map(id => NAMES[id][0] + ': ' + ((GUIDE[id] || [0, ['']])[1][0] || ''))
    return Array.from(new Set(advice.concat(weak))).slice(0, 5)
  }
  // The summary and the advice stay in the language they were generated in: say which one when it is not the page's.
  const genNote = p => {
    const other = (p.lg || []).filter(l => l !== D.lang), names = D.langNames || {}
    if (!other.length) return ''
    const own = p.yo && other.some(l => l !== D.main)
    return '<p class="gen">' + esc(fm(T(own ? 'genNote' : 'genNoteShort'), { lang: other.map(l => names[l] || l).join(' / '), now: names[D.main] || D.main })) + '</p>'
  }
  const memberHtml = k => {
    const p = people[k], real = realOf(p)
    return '<section class="member" id="m-' + k + '"><a class="back" href="' + esc(backHref()) + '">' + esc(team.ranking || T('ranking')) + '</a>' +
      '<h2>' + (p.licencia === 'premium' ? '<i class="prem" data-tip="' + esc(T('premium')) + '" aria-label="' + esc(T('premium')) + '"></i>' : '') + esc(p.nombre) + multiMark(p) + '</h2>' +
      '<p class="sub msub">' + (real === null ? '' : '<span>' + esc(T('realName')) + ' <b style="color:#E9D25B">' + real + '</b> <span class="lvs r">' + esc(levelLabel(real)) + '</span></span>') + '<span>' + esc(T('nowName')) + ' <b>' + p.puntaje + '</b> <span class="lvs">' + esc(levelLabel(p.puntaje)) + '</span></span>' + (typeof p.dias === 'number' ? '<span>' + esc(fm(T('days'), { n: p.dias })) + '</span>' : '') + '</p>' +
      (p.resumen ? '<p class="msum">' + esc(p.resumen) + '</p>' : '') + genNote(p) +
      CAT_IDS.map(c => { const tips = climb(p, c); return '<div class="cat in"><div class="viz" data-evb="' + c + '"><div class="spot">' + memberWeb(p, c) + '</div>' + EVOSW.split('@@').join(c) + '</div><aside>' + (tips.length ? '<h3>' + esc(T('climb')) + '</h3><ul>' + tips.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '') + '</aside></div>' }).join('') +
      talentHtml(p) + memberBuddies(k) + memberAreas(p) + '</section>'
  }
  const memberBuddies = k => {
    const p = people[k], b = buddiesOf({ k, name: p.nombre, own: false, metricas: p.metricas || {}, talento: p.talento && p.talento.listo ? p.talento.puntajes : null })
    if (!b) return ''
    return '<section class="buddies"><div class="bd"><h3>' + esc(fm(T('mateTitleThem'), { name: firstOf(p.nombre) })) + '</h3><div>' + b.mate + '</div></div><div class="bd"><h3>' + esc(fm(T('masterTitleThem'), { name: firstOf(p.nombre) })) + '</h3><div>' + b.master + '</div></div></section>'
  }
  const memberAreas = p => anon() ? '' : window.X100_AREAS ? window.X100_AREAS.person(p.areas || null, fm(T('memberAreasTitle'), { name: p.nombre || '' }), T('memberAreasInfo')) : ''
  const EVOSW = J('evosw') || ''
  let openMember = null
  const show = () => {
    hideTip()
    const pane = document.getElementById('pane-rank')
    if (!pane) { evoRead(location.hash); paintPerson(document.getElementById('pane-me'), MEH); return }
    evoRead(location.hash)
    const st = parseHash(location.hash)
    const isX = !!X3 && st.tab === X_TAB
    const isRank = !isX && !!T0 && !!parseRank(location.hash)
    const wasMe = !document.getElementById('pane-me').hidden
    document.getElementById('pane-me').hidden = isRank || isX
    pane.hidden = !isRank && !isX
    document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === (isRank ? 'rank' : isX ? 'x' : 'me')))
    if (navEl) { const on = navEl.querySelector('a.on'); if (on) navEl.scrollLeft = on.offsetLeft - (navEl.clientWidth - on.offsetWidth) / 2 }
    if (wasMe === (isRank || isX)) enter(isRank || isX ? pane : document.getElementById('pane-me'))
    if (!isRank && !isX) { paintPerson(document.getElementById('pane-me'), MEH); return }
    use(isRank ? 'rank' : st.org && XO[st.org] && XO[st.org].f ? 'x:' + st.org : 'x')
    let member = null
    if (isRank) { const rs = parseRank(location.hash); member = rs && rs.member !== null && hasMember(+rs.member) ? +rs.member : null }
    else if (cur !== 'x' && st.persona) { const k = people.findIndex(p => +p.nn === +st.persona); member = k >= 0 ? k : null }
    // The order and the level named by the URL; a column that is not on screen comes on.
    const want = isRank ? parseRank(location.hash) : st
    if (want) { if (want.orden && own(colBy, want.orden)) { sort.key = want.orden; sort.dir = want.dir === 'asc' ? 1 : -1; vis.add(want.orden) } else sort.key = null; lvSel = want.nivel ? +want.nivel : null }
    document.getElementById('rank-main').hidden = member !== null
    document.getElementById('members').innerHTML = member === null ? '' : memberHtml(member)
    if (member !== null) paintPerson(document.getElementById('members'), histP(people[member]))
    openMember = member
    scrollTo(0, 0)
    if (member === null && people.length && !dataLost) redraw()
  }
  // A selector was pressed: only what is on screen is drawn again, in place.
  function paintEvo(id) {
    const pane = document.getElementById('pane-rank')
    if (!pane || pane.hidden) paintPerson(document.getElementById('pane-me'), MEH)
    else if (openMember !== null) { paintPerson(document.getElementById('members'), histP(people[openMember])); const b = document.querySelector('#members .back'); if (b) b.setAttribute('href', backHref()) }
    else if (id === 'tabla') drawTabla()
    else if (id === 'equipo') drawTeamWeb()
    else if (id === 'campana') drawGauss()
    else drawAreasTeam()
  }
  // Puts a dataset on the pane: every choice goes back to its start and the columns, filters and crowns are rebuilt.
  let ready = null
  const use = key => {
    if (ready === key) return
    ready = cur = key
    if (key === 'rank') { team = T0; people = P0 } else if (key === 'x') { team = X3; people = XR } else { team = XO[key.slice(2)].f; people = XO[key.slice(2)].people }
    dataLost = (key === 'rank' && !!window.__x100x) || people.length < (team.n || 0)
    by = 'real'; measure = 'total'; seg = 'all'; lvSel = null; limit = STEP; sort.key = null; sort.dir = -1
    for (const k in filters) delete filters[k]
    for (const k in pick) delete pick[k]
    openF.clear(); picked.clear(); gpick = null; axesBy = 'cat'; paintBy = 'person'; gview = 'bell'; gpaint = 'seg'
    crownReal = bestOf(realOf); crownNow = bestOf(p => p.puntaje)
    buildCols()
    const pane = document.getElementById('pane-rank')
    pane.classList.toggle('anon', anon())
    const om = Math.max(0, Math.floor(+team.omitidas || 0))
    $('#rank-main h2').innerHTML = esc(team.ranking || T('ranking')) + (om > 0 && LOCK ? LOCK + '<b>' + om + '</b></span>' : '')
    const back = $('#rank-back')
    if (back) { back.hidden = key === 'rank' || key === 'x'; back.textContent = (X3 && X3.ranking) || '' }
    const byBox = $('#f-by'); if (byBox) byBox.hidden = anon()
    pane.querySelectorAll('.adm').forEach(el => { el.hidden = !team.admin })
    const at = document.getElementById('areas-team'); if (at) at.hidden = !team.admin || anon()
    pane.querySelectorAll('select[data-pf] option').forEach(o => { o.hidden = anon() && ['arch', 'area', 'sub'].indexOf(o.value) >= 0 })
    const none = !people.length || dataLost, note = $('#rank-none')
    note.hidden = !none
    note.textContent = !none ? '' : key !== 'rank' ? T('noOrgs') : team.estado === 'sin-llave' ? T('noKey') : team.estado === 'no-coincide' ? T('keyMismatch') : dataLost ? T('dataLost') : T('noScore')
    $('#rank-wrap').hidden = none; $('#fbar').hidden = none; moreBox.hidden = none
    if (!none) { buildMeasure(); buildLevels(); buildFilters(); syncBar(); refresh() }
  }
  drawBuddies()
  addEventListener('hashchange', show); show()

  // Fragment → Loop: hairline fragments drift, then settle onto a 3:2 Lissajous loop.
  const cv = document.getElementById('field'), cx = cv.getContext('2d')
  let W, H; const size = () => { W = cv.width = innerWidth * devicePixelRatio; H = cv.height = innerHeight * devicePixelRatio }; size(); addEventListener('resize', size)
  const N = 420, bits = Array.from({ length: N }, (_, i) => ({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28, t: (i / N) * 6.28 }))
  const start = performance.now()
  const draw = now => {
    const k = calm ? 1 : Math.min(1, (now - start) / 3200), e = 1 - Math.pow(1 - k, 3), spin = (now - start) / 26000
    cx.clearRect(0, 0, W, H); cx.strokeStyle = '__ACCENT__'; cx.lineWidth = devicePixelRatio * .7; cx.globalAlpha = .55
    const ox = W * .72, oy = H * .34, rx = Math.min(W, H) * .26, ry = Math.min(W, H) * .2
    for (const b of bits) {
      const t = b.t + spin, lx = ox + Math.sin(3 * t + 1.5708) * rx, ly = oy + Math.sin(2 * t) * ry
      const x = (b.x * W) * (1 - e) + lx * e, y = (b.y * H) * (1 - e) + ly * e
      const dx = Math.cos(b.a + t) * 6 * devicePixelRatio * (1 - e * .6), dy = Math.sin(b.a + t) * 6 * devicePixelRatio * (1 - e * .6)
      cx.beginPath(); cx.moveTo(x - dx, y - dy); cx.lineTo(x + dx, y + dy); cx.stroke()
    }
    if (!calm) requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
})()`

// The portal: a page plus its data files, written side by side and opened in the browser.
// The host refuses any write over 4 194 304 bytes, so the page carries only the person's own view and the team's frame;
// the people (table, team's web, bell and, for admins, each member's view drawn in the page) go in data files of at
// most FILE_BUDGET bytes each, loaded by plain <script src> (works from file://). Any team size fits.
// Two tabs: «Mi nivel» and the company's ranking. A personal install (no company, or the team does not answer) has
// no tabs: only the content of «Mi nivel».
export type PortalFile = { name: string; content: string }
export const PORTAL_NAME = 'tu-ai-score'

export const portalFiles = (profile: MastersProfile, team: Team | null = null, talent: TalentProfile | null = null, base = PORTAL_NAME, stamp = Date.now(), areas: { view: AreasPayload | null; evidence: Record<string, string[]> } | null = null, global100x: Global | null = null, propio: Propio | null = null): PortalFile[] => {
  // 0.6.2: business areas sent before rubric r3 meant something else (Ocupación and Expertise were one formula);
  // they do not travel, so the team views only mix r3 readings. Each person reappears with their next send.
  team = team === null ? null : { ...team, personas: team.personas.map(person => (person.areas !== null && person.areas !== undefined && !String(person.areas.v ?? '').startsWith(`${AREAS_RUBRIC_VERSION}.`) ? { ...person, areas: null } : person)) }
  const company = team !== null
  // Rows that did not open with this computer's key: a discreet counter beside the title, only when there are some.
  const omitted = Math.max(0, Math.floor(Number(team?.omitidas ?? 0)))
  const people = team?.personas ?? []
  // 0.7.1: the «100x» tab exists only when the caller computed the global figures (a computer with 100x's private key).
  const x100 = global100x !== null
  const room = FILE_BUDGET - 200
  const peopleFiles = pack(people.map(person => JSON.stringify(slim(person, team?.admin === true))), room).map((group, i) => ({ name: `${base}.e${i}.js`, content: `window.__x100e=(window.__x100e||[]).concat([${group.join(',')}])\n` }))
  // The «100x» tab in the ranking's own shape: one piece per organization (its frame and its row among the
  // organizations) and one per person, so any size packs under the budget.
  const equipos = global100x === null ? null : equiposGlobal(global100x)
  const frame = (of: Team) => ({ ...of, personas: [], n: of.personas.length })
  const orgPieces = (equipos?.orgs ?? []).flatMap(item => [JSON.stringify({ o: item.id, f: frame(item.team), r: slim(item.fila, true) }), ...item.team.personas.map(person => JSON.stringify({ o: item.id, p: slim(person, true) }))])
  const orgFiles = pack(orgPieces, room).map((group, i) => ({ name: `${base}.g${i}.js`, content: `window.__x100g=(window.__x100g||[]).concat([${group.join(',')}])\n` }))
  // One page per registered language: the main one in the language in force (`<base>.html`) and, for each other language,
  // a sibling `<base>.<lang>.html` (the shell only: the people's data files are shared by all of them).
  const main = idiomaActual()
  const cx: PortalContext = { profile, team, talent, base, areas, stamp, main, x100, company, omitted, equipos, frame, peopleFiles, orgFiles, propio }
  const siblings = registrados()
    .filter(id => id !== main)
    .map(id => ({ name: `${base}.${id}.html`, content: conIdioma(id, () => renderPortal(cx, id)) }))
  return [{ name: `${base}.html`, content: renderPortal(cx, main) }, ...peopleFiles, ...orgFiles, ...siblings]
}

// The selector's script (browser side): opens and closes the list, moves with the keys, remembers the choice and opens the page of that language.
const LANG_JS = `(function(){var box=document.getElementById('lang');if(!box)return;var b=document.getElementById('langB'),m=document.getElementById('langM');
function open(){return !m.hidden}
function close(back){m.hidden=true;b.setAttribute('aria-expanded','false');if(back)b.focus()}
function show(){m.hidden=false;b.setAttribute('aria-expanded','true');var on=m.querySelector('[aria-selected="true"]')||m.firstElementChild;if(on)on.focus()}
function pick(o){var id=o.getAttribute('data-l');if(o.getAttribute('aria-selected')==='true'){close(true);return}try{localStorage.setItem('x100.lang',id)}catch(e){}location.href=o.getAttribute('data-h')+'?lang='+id+location.hash}
b.addEventListener('click',function(e){e.stopPropagation();if(open())close(false);else show()});
b.addEventListener('keydown',function(e){if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!open())show()}});
[].forEach.call(m.children,function(o){o.addEventListener('click',function(){pick(o)})});
m.addEventListener('keydown',function(e){var it=[].slice.call(m.children),i=it.indexOf(document.activeElement);
if(e.key==='ArrowDown'){e.preventDefault();it[(i+1)%it.length].focus()}
else if(e.key==='ArrowUp'){e.preventDefault();it[(i-1+it.length)%it.length].focus()}
else if(e.key==='Home'){e.preventDefault();it[0].focus()}
else if(e.key==='End'){e.preventDefault();it[it.length-1].focus()}
else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(i>-1)pick(it[i])}
else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true)}
else if(e.key==='Tab'){close(false)}});
document.addEventListener('click',function(e){if(open()&&!box.contains(e.target))close(false)});
})()`

// Everything the page of one language needs, computed once by `portalFiles`.
type PortalContext = {
  propio: Propio | null
  profile: MastersProfile
  team: Team | null
  talent: TalentProfile | null
  base: string
  areas: { view: AreasPayload | null; evidence: Record<string, string[]> } | null
  stamp: number
  main: Idioma
  x100: boolean
  company: boolean
  omitted: number
  equipos: ReturnType<typeof equiposGlobal> | null
  frame: (of: Team) => object
  peopleFiles: PortalFile[]
  orgFiles: PortalFile[]
}

// The page, in the language in force (`conIdioma` sets it for the siblings). Every visible text comes from the dictionary.
const renderPortal = (cx: PortalContext, lang: Idioma): string => {
  const { profile, team, talent, base, areas, stamp, main, x100, company, omitted, equipos, frame, peopleFiles, orgFiles, propio } = cx
  const real = profile.potential
  const PG = P().page
  const rankName = team?.ranking ?? W().ranking
  const people = team?.personas ?? []
  // `omitOpen` is the mark up to its number: the page script closes it when it changes dataset (0.7.1).
  const omitOpen = `<span class="omit" role="img" data-tip="${esc(PG.omitTip)}" aria-label="${esc(PG.omitTip)}">${candadoIcon(14)}`
  const omitMark = omitted > 0 ? `${omitOpen}<b>${omitted}</b></span>` : ''
  // The first script of the page: `?lang=xx` opens that language's page when it is registered (query and hash travel along).
  const langScript = `(()=>{try{const m=/[?&]lang=([a-z]{2})/.exec(location.search),K='x100.lang',L=${JSON.stringify(lang)},M=${JSON.stringify(main)},R=${JSON.stringify(registrados())};let w=m?m[1]:null;if(w){try{localStorage.setItem(K,w)}catch(e){}}else{try{w=localStorage.getItem(K)}catch(e){}}if(!w||R.indexOf(w)<0)return;if(w===L){if(!m&&R.length>1)try{history.replaceState(null,'','?lang='+L+location.hash)}catch(e){}return}location.replace((w===M?${JSON.stringify(`${base}.html`)}:${JSON.stringify(`${base}.`)}+w+'.html')+'?lang='+w+location.hash)}catch(e){}})()`
  // The language selector: a flag button at the top right and a floating list. Choosing a language opens the page of that language.
  const langs = registrados()
  const langBox = langs.length < 2 ? '' : `<div class="lang" id="lang"><button type="button" class="lb" id="langB" aria-haspopup="listbox" aria-expanded="false" aria-controls="langM" aria-label="${esc(`${W().langAria}: ${NOMBRE_IDIOMA[lang]}`)}" title="${esc(NOMBRE_IDIOMA[lang])}">${banderaDe(lang)}</button><div class="lm" id="langM" role="listbox" tabindex="-1" aria-label="${esc(W().langAria)}" hidden>${langs.map(id => `<div class="lo" role="option" tabindex="-1" data-l="${id}" data-h="${esc(id === main ? `${base}.html` : `${base}.${id}.html`)}" aria-selected="${id === lang}">${banderaDe(id)}<span>${esc(NOMBRE_IDIOMA[id])}</span></div>`).join('')}</div></div><script>${LANG_JS}</script>`
  const filterTeam = team ?? equipos?.raiz ?? null
  const filters = filterTeam === null ? [] : PORTAL_FILTERS.map(filter => ({ id: filter.id, label: filter.label, all: filter.all, info: filter.info ?? '', measure: filter.measure === true, unit: filter.unit ?? '', options: filter.options(filterTeam) }))
  const teamMeta = team === null ? null : { ...team, personas: [], n: people.length }
  const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')
  const metricNames = json(Object.fromEntries(ALL_METRICS.map(metric => [metric.id, [nameOf(metric.id), metric.category]])))
  const catNames = json(Object.fromEntries(CATEGORIES.map(category => [category, [catName(category), catAbout(category)]])))
  const guideJson = json(Object.fromEntries(ALL_METRICS.map(metric => { const g = guideOf(metric.id); return [metric.id, [c().guiaAjena[metric.id] ?? g.measure, g.how, g.examples]] })))
  const archJson = json(Object.fromEntries(ARCHETYPES.map(item => { const a = arch(item.id); return [item.id, [a.nombre, a.alias, ARCHETYPE_COLOR[item.id], archetypeIcon(item.id, 18), a.them.talent, a.them.genius, a.them.kryptonite, a.gives, a.roles, a.them.xray]] })))
  const pairsJson = json(Object.fromEntries(Object.entries(c().pares).map(([key, pair]) => [key, pair.name])))
  const mineJson = json({ h: propio?.historia ?? people.find(person => person.yo)?.historia ?? null, metricas: Object.fromEntries(profile.metrics.map(metric => [metric.id, [metric.level, metric.potential ?? metric.level]])), talento: talent !== null && talent.ready ? talent.scores : null })
  const sections = CATEGORIES.map(category => {
    const tips = improvements(profile, category)
    // The advice was written in the language of the day it was generated: say so when it is not the page's.
    const foreign = idiomasDeTextos(profile.recommendations.filter(rec => rec.category === category).map(rec => rec.text).slice(0, 3)).filter(id => id !== lang)
    const note = foreign.length === 0 ? '' : `<p class="gen">${esc(fmt(foreign.some(id => id !== main) ? W().genNote : W().genNoteShort, { lang: foreign.map(id => W().langNames[id]).join(' / '), now: W().langNames[main] }))}</p>`
    const group = team?.categorias[category]
    return `<section id="cat-${category}" class="cat"><div class="viz" data-evb="${category}"><div class="spot">${spider(profile, category, 600, team)}</div>${evoSwitch(category)}</div><aside>
<div class="kicker">${esc(fmt(PG.kicker, { days: profile.days }))}</div>${sparkline(profile.trend[category] ?? [])}
${group === undefined ? '' : `<div class="mates"><span>${esc(PG.teamAvg)} <b>${group.media ?? '–'}</b></span><span>${esc(PG.master)} <b>${esc(group.master ?? '–')}</b></span></div>`}
${tips.length === 0 ? '' : `<h3>${esc(PG.climb)}</h3><ul>${tips.map(tip => `<li>${esc(tip)}</li>`).join('')}</ul>`}${note}</aside></section>`
  }).join('')
  const teamJson = json(teamMeta)
  const flow = `<div class="flow" id="flow" aria-hidden="true"><div class="lane r">${[0, 1, 2, 3, 4].map(k => `<i style="--k:${k}"></i>`).join('')}</div><div class="lane l">${[0, 1, 2, 3, 4].map(k => `<i style="--k:${k + 0.5}"></i>`).join('')}</div></div>`
  const head = real === null
    ? `<div class="score one"><div class="big now"><small>${esc(nowName())}</small><b class="count" data-to="${profile.score}">0</b><span class="tier">${esc(levelLabel(profile.score))}</span><p>${esc(nowAbout())}</p></div></div>`
    : `<div class="score"><div class="big real"><small>${esc(realName())}</small><b class="count" data-to="${real.score}">0</b><span class="tier">${esc(levelLabel(real.score))}</span><p>${esc(real.confidence < 0.5 ? realUnsure() : realAbout())}</p></div>${flow}
<div class="big now"><small>${esc(nowName())}</small><b class="count" data-to="${profile.score}">0</b><span class="tier">${esc(levelLabel(profile.score))}</span><p>${esc(nowAbout())}</p></div></div>`
  const chevron = (d: string) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`
  const bubble = bubbleOf
  const areasKit = areasAssets()
  // A color control: the main groupings as buttons and the rest in a list (the page script wires both).
  const paintSwitch = (cls: string, main: [string, string][], more: [string, string][]) =>
    `<span class="pctl ${cls}"><span class="switch" role="group" aria-label="${esc(PG.color)}">${main.map(([id, name], i) => `<button data-pf="${id}"${i === 0 ? ' class="on"' : ''}>${esc(name)}</button>`).join('')}</span><select data-pf aria-label="${esc(PG.moreColors)}"><option value="">${esc(PG.moreColors)}</option>${more.map(([id, name]) => `<option value="${id}">${esc(name)}</option>`).join('')}</select></span>`

  const page = `<!doctype html><html lang="${localeDe(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark">
<script>${langScript}</script>
<title>${esc(title())} ${esc(byline())}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Geist+Mono&family=Host+Grotesk:wght@300..600&display=swap" rel="stylesheet">
<style>
:root{--paper:${PAPER};--ink:${INK};--ink2:${INK_2};--ink3:${INK_3};--hair:${HAIR};--hair2:${HAIR_2};--accent:${ACCENT};--warm:${WARM};color-scheme:dark}
*{box-sizing:border-box}[hidden]{display:none!important}html{scroll-padding-top:calc(var(--tabs-h,78px) + 12px)}body{margin:0;background:var(--paper);color:var(--ink);font:380 16px/1.5 ${SANS};overflow-x:hidden}
canvas#field{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;opacity:.5}
.tabs{position:sticky;top:0;z-index:20;display:flex;gap:10px;justify-content:flex-start;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;padding:16px 16px 22px;background:linear-gradient(var(--paper) 75%,transparent)}
.tabs::-webkit-scrollbar{display:none}.tabs a:first-child{margin-left:auto}.tabs a:last-child{margin-right:auto}.tabs a{flex:none;white-space:nowrap;color:var(--ink3);text-decoration:none;font-size:clamp(17px,2.2vw,22px);font-weight:470;letter-spacing:-.01em;padding:14px clamp(22px,4vw,44px);border:1px solid var(--hair);border-radius:99px;transition:color 180ms,border-color 180ms,background 180ms}
.tabs a:hover{color:var(--ink)}.tabs a.on{color:var(--ink);border-color:var(--hair2);background:#15171A}
.tabs{padding-right:76px}.lang{--tabh:calc(clamp(17px,2.2vw,22px) * 1.5 + 30px);position:fixed;top:16px;right:16px;z-index:30}.lang .lb{width:var(--tabh);height:var(--tabh)}.solo .lang{top:16px}.lang::before{content:"";position:absolute;right:100%;top:-10px;bottom:-10px;width:18px;background:linear-gradient(90deg,transparent,var(--paper));pointer-events:none}
.lb{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;background:var(--paper);border:1px solid var(--hair2);border-radius:99px;font:inherit;color:inherit;cursor:pointer;transition:border-color 180ms cubic-bezier(.16,1,.30,1),background-color 180ms cubic-bezier(.16,1,.30,1)}.lb:hover,.lb[aria-expanded=true]{border-color:var(--ink3);background:#15171A}.lb svg,.lo svg{display:block;width:24px;height:16px;flex:none;border-radius:3px;overflow:hidden}
.lm{position:absolute;right:0;top:calc(100% + 6px);z-index:40;padding:4px;min-width:168px;background:#15171A;border:1px solid var(--hair2);border-radius:6px}.lo{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 12px;border-radius:4px;font-size:15px;color:var(--ink3);cursor:pointer;white-space:nowrap;transition:background-color 180ms cubic-bezier(.16,1,.30,1),color 180ms cubic-bezier(.16,1,.30,1)}.lo:hover,.lo:focus-visible{background:#1C1F24;color:var(--ink);outline:0}.lo[aria-selected=true]{color:var(--ink);font-weight:500}
.wrap{position:relative;max-width:1240px;margin:0 auto;padding:0 clamp(16px,3.2vw,48px) clamp(16px,3.2vw,48px)}
.hero{min-height:calc(100vh - 60px);display:flex;flex-direction:column;justify-content:center;gap:16px;padding-bottom:24px}
h1{font-weight:470;font-size:clamp(2.6rem,7.5vw,7rem);letter-spacing:-.045em;line-height:.9;margin:0}
h1 span{display:inline-block;opacity:0;transform:translateY(.4em);animation:rise .9s cubic-bezier(.16,1,.3,1) forwards}
.by{color:var(--ink3);font-size:15px;opacity:0;animation:fade 1s 560ms forwards}
.score{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(10px,2vw,28px);align-items:stretch;margin-top:10px;max-width:980px}
.score.one{grid-template-columns:minmax(0,480px)}
.big{display:flex;flex-direction:column;gap:4px;min-width:0;padding:6px 0;opacity:0;animation:fade 1s .9s forwards}
.big small{font:11px ${MONO};letter-spacing:.12em;text-transform:uppercase;color:var(--ink3)}
.big b{align-self:flex-start;font:400 clamp(4rem,10vw,8rem)/.9 ${MONO};letter-spacing:-.07em}
.big.real b{color:var(--warm)}.big.now b{color:var(--ink)}
.big .tier{font-size:clamp(1.2rem,2.4vw,2rem);color:var(--accent)}.big.real .tier{color:var(--warm)}
.big p{margin:6px 0 0;color:var(--ink3);font-size:13.5px;line-height:1.45}
.flow{position:absolute;left:0;top:0;width:0;height:8px;pointer-events:none;transform:translateY(-50%)}
.lane{position:absolute;left:0;right:0;top:0;height:8px}
.lane i{position:absolute;top:2px;left:0;width:4px;height:4px;border-radius:50%;opacity:0;animation:travel-r 5s cubic-bezier(.45,0,.25,1) infinite;animation-delay:calc(var(--k)*1s)}
.lane.r i{background:#E6E8EA}.lane.l i{background:#84888E;animation-name:travel-l}
@keyframes travel-r{0%{left:0;opacity:0}15%{opacity:.7}85%{opacity:.7}100%{left:calc(100% - 4px);opacity:0}}
@keyframes travel-l{0%{left:calc(100% - 4px);opacity:0}15%{opacity:.7}85%{opacity:.7}100%{left:0;opacity:0}}
@media (max-width:720px){.score{grid-template-columns:minmax(0,1fr)}.flow{display:none}}
.rings{display:flex;gap:clamp(16px,3vw,44px);flex-wrap:wrap;margin-top:24px}
.ring{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;color:var(--ink2);text-decoration:none;font-size:12.5px;max-width:120px;text-align:center;opacity:0;animation:fade .8s var(--d) forwards;transition:transform 320ms cubic-bezier(.16,1,.3,1)}
.ring:hover{transform:translateY(-4px)}
.ring .arc{transition:stroke-dashoffset 1.8s cubic-bezier(.16,1,.3,1) var(--d)}.loaded .ring .arc{stroke-dashoffset:var(--to)}
.ring:hover span{color:var(--ink)}
.bubble,.info em{display:none}
#gtip{position:fixed;z-index:100;padding:12px 14px;background:#15171A;border:1px solid var(--hair2);border-radius:4px;color:var(--ink2);font:380 13px/1.45 ${SANS};text-align:left;pointer-events:none;overflow:auto;overflow-wrap:anywhere;max-width:calc(100vw - 16px)}
#gtip em{font-style:normal}#gtip b{color:var(--ink);font-weight:500}
#gtip .tl{display:block;margin:10px 0 4px;font:500 11px ${MONO};letter-spacing:.1em;text-transform:uppercase;color:var(--ink3)}
#gtip .tb{margin:0;padding:0;list-style:none;counter-reset:none}
#gtip .tb li{counter-increment:none;border:0;padding:2px 0 2px 12px;font-size:12.5px;color:var(--ink2);position:relative}
#gtip .tb li::before{content:'';counter-increment:none;position:absolute;left:0;top:10px;width:4px;height:4px;border-radius:50%;background:var(--ink3);font:0 ${MONO}}
#gtip .tb.ex li{color:var(--accent)}
#gtip .tt{display:block;font-size:16px;color:var(--ink);font-weight:500;margin-bottom:8px}#gtip .sts{display:flex;gap:22px;margin:0 0 10px;padding-bottom:10px;border-bottom:1px solid var(--hair2)}
#gtip .st small{display:block;font:11px ${MONO};letter-spacing:.1em;text-transform:uppercase;color:var(--ink3)}#gtip .st b{font:400 18px ${MONO};color:var(--ink)}
#gtip .mst{display:block;color:${MINT};margin-bottom:8px}#gtip .gm{display:block;color:var(--ink)}
.cue{align-self:center;margin-top:36px;display:flex;flex-direction:column;align-items:center;gap:6px;color:var(--ink2);text-decoration:none;font:12px ${MONO};letter-spacing:.12em;text-transform:uppercase;opacity:0;animation:fade 1s 2.2s forwards;transition:opacity .4s}
.cue:hover{color:var(--ink)}.cue svg{animation:bob 1.6s ease-in-out infinite}.cue svg path:nth-child(2){animation:blink 1.6s ease-in-out infinite}
.scrolled .cue{opacity:0!important;pointer-events:none}
.cat{display:grid;grid-template-columns:minmax(0,640px) minmax(0,1fr);gap:40px;align-items:center;padding:64px 0;border-top:1px solid var(--hair);opacity:0;transform:translateY(48px) scale(.98);transition:opacity 1s cubic-bezier(.16,1,.3,1),transform 1.1s cubic-bezier(.16,1,.3,1)}
.cat.in{opacity:1;transform:none}
@media (max-width:960px){.cat{grid-template-columns:1fr}}
.viz svg{width:100%;height:auto;display:block}
.kicker{font:11px ${MONO};letter-spacing:.1em;color:var(--ink3);text-transform:uppercase;margin-bottom:6px}
.mates{display:flex;gap:22px;flex-wrap:wrap;margin-top:18px;color:var(--ink3);font-size:13px}.mates b{color:var(--ink);font-weight:500;margin-left:4px}
h3{font-weight:470;font-size:28px;letter-spacing:-.02em;margin:28px 0 10px}
ul{margin:0;padding:0;list-style:none;counter-reset:n}li{counter-increment:n;border-top:1px solid var(--hair);padding:12px 0 12px 34px;position:relative;color:var(--ink);font-size:15px}
li::before{content:counter(n,decimal-leading-zero);position:absolute;left:0;top:13px;font:11px ${MONO};color:var(--accent)}
footer{border-top:1px solid var(--hair);padding:28px 0 56px;color:var(--ink3);font:12px ${MONO};letter-spacing:.04em}
#pane-rank{padding-top:32px;min-height:80vh}
.rank h2{font-weight:470;font-size:clamp(2rem,5vw,3.6rem);letter-spacing:-.03em;margin:0}
.rank .sub{color:var(--ink3);font-size:14px;margin:8px 0 22px}
.switch,.seg-sw{display:inline-flex;border:1px solid var(--hair2);border-radius:99px;padding:3px}
.switch button,.seg-sw button{background:none;border:0;color:var(--ink3);font:inherit;font-size:13px;padding:6px 14px;border-radius:99px;cursor:pointer}
.switch button.on,.seg-sw button.on{background:#1C1F24;color:var(--ink)}
.fbar{position:sticky;top:var(--tabs-h,78px);z-index:15;display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin:22px 0 16px;padding:10px 0;background:var(--paper);border-bottom:1px solid var(--hair)}.fbar>*{flex:none}
.fb-m{display:flex;align-items:center;gap:8px;color:var(--ink3);font:11px ${MONO};letter-spacing:.1em;text-transform:uppercase}
select{appearance:none;-webkit-appearance:none;background:transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23A9ADB1' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 13px center;color:var(--ink);border:1px solid var(--hair2);border-radius:99px;padding:7px 34px 7px 15px;font:inherit;font-family:${SANS};font-size:13px;max-width:min(100%,340px);text-overflow:ellipsis;text-transform:none;letter-spacing:0;cursor:pointer;transition:border-color 180ms}select:hover,select:focus-visible{border-color:var(--ink3);outline:none}select option,select optgroup{background:#15171A;color:var(--ink)}
.f-th,.mono{font:12px ${MONO};color:var(--ink3)}
.fb-r{display:flex;gap:8px;margin-left:auto;align-items:center}.cp-wrap{position:relative}
.btn{background:none;border:1px solid var(--hair2);border-radius:99px;color:var(--ink2);font:inherit;font-size:13px;padding:7px 14px;cursor:pointer;transition:color 180ms,border-color 180ms}.btn:hover{color:var(--ink);border-color:var(--ink3)}
.cols-pop{position:absolute;right:0;top:calc(100% + 6px);z-index:40;width:min(360px,calc(100vw - 32px));max-height:min(70vh,520px);overflow:auto;background:#15171A;border:1px solid var(--hair2);border-radius:4px;padding:12px 14px}
.cp-g{margin-bottom:12px}.cp-g b{display:block;font:500 11px ${MONO};letter-spacing:.1em;text-transform:uppercase;color:var(--ink3);margin-bottom:4px}
.cp-g label{display:inline-block;width:48%;font-size:13px;color:var(--ink2);padding:2px 0;cursor:pointer}.cp-g input{accent-color:${ACCENT}}
.cp-reset{background:none;border:1px solid var(--hair2);border-radius:99px;color:var(--ink2);font:inherit;font-size:12px;padding:5px 12px;cursor:pointer}
.tbl-wrap{position:relative;--s0:40px;--s1:clamp(180px,20vw,270px);width:100%}
.scroller{overflow-x:auto;overflow-y:hidden;scrollbar-width:none}.scroller::-webkit-scrollbar{display:none}
.edge{position:absolute;top:0;bottom:0;z-index:6;width:34px;display:flex;align-items:flex-start;justify-content:center;background:linear-gradient(90deg,transparent,rgba(13,14,17,.92) 45%);border:0;color:var(--ink2);cursor:pointer;padding:0;transition:color 180ms}.edge.l{background:linear-gradient(270deg,transparent,rgba(13,14,17,.92) 45%)}.edge svg{position:sticky;top:46vh;margin-top:56px;animation:nudgeX 2.4s cubic-bezier(.16,1,.3,1) infinite}.edge.l svg{animation-name:nudgeXl}@keyframes nudgeX{0%,100%{transform:translateX(0)}50%{transform:translateX(3px)}}@keyframes nudgeXl{0%,100%{transform:translateX(0)}50%{transform:translateX(-3px)}}@media (prefers-reduced-motion:reduce){.edge svg{animation:none}}
.edge:hover{color:var(--ink)}.edge.l{left:calc(var(--s0) + var(--s1));border-radius:0 4px 4px 0}.edge.r{right:0;border-radius:4px 0 0 4px}
table{width:100%;border-collapse:separate;border-spacing:0}
th{font-size:12px;font-weight:500;color:var(--ink3);text-align:left;padding:8px 6px;position:relative;border-bottom:1px solid var(--hair2);vertical-align:top;white-space:nowrap}
td{padding:10px 8px;border-bottom:1px solid var(--hair);white-space:nowrap;font-size:14.5px}
th.s0,td.s0{position:sticky;left:0;z-index:3;width:var(--s0);min-width:var(--s0);max-width:var(--s0);background:var(--paper)}
th.s1,td.s1{position:sticky;left:var(--s0);z-index:3;width:var(--s1);min-width:var(--s1);max-width:var(--s1);background:var(--paper);border-right:1px solid var(--hair2);overflow:hidden}
.nm{display:inline-block;max-width:calc(100% - 8px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}td.s1{white-space:normal}
.seg{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:8px;vertical-align:middle}
.th-in{display:flex;align-items:center;gap:2px}.th-lab{cursor:pointer;user-select:none}.th-lab[draggable=true]{cursor:grab}
.th-f{background:none;border:0;color:var(--ink3);cursor:pointer;padding:2px 3px;margin-left:2px;opacity:.5;display:inline-flex}.th-f:hover{opacity:1}.th-f.on{color:var(--accent);opacity:1}
.ord{position:absolute;right:-9px;bottom:0;font-style:normal}.fi{position:absolute;left:0;top:100%;z-index:8;width:100%;min-width:92px;height:32px;box-sizing:border-box;background:#111316;border:1px solid var(--hair2);color:var(--ink);border-radius:3px;font:12px ${MONO};padding:3px 6px;text-transform:none;letter-spacing:0}
th.over{background:rgba(109,146,214,.12)}th.hl,td[data-hl]{background:rgba(109,146,214,.06)}
th.tn{text-align:left}
.th-lab{display:inline-flex;align-items:center;gap:6px;position:relative}.ci{display:inline-flex;color:var(--ink2)}.ci svg{width:16px;height:16px}#rank-table th:not(.s0):not(.s1) .th-lab{flex-direction:column;gap:3px}#rank-table th{vertical-align:bottom}
#rank-table td.n,#rank-table td.c,#rank-table th:not(.s0):not(.s1){text-align:center}#rank-table th:not(.s0):not(.s1) .th-in{justify-content:center}
td.c{padding:9px 4px;font-variant-numeric:tabular-nums}td.c.real{color:var(--warm);font-weight:560}td.c svg{width:18px;height:18px;vertical-align:-4px}td.ic svg{margin-right:5px}td.adn-m svg+svg{margin-left:3px}
.th-in .th-f{position:absolute;right:0;top:7px;margin:0;opacity:0;background:var(--paper)}th:hover .th-f,.th-f:focus-visible,.th-f.on{opacity:1}
.st{color:var(--accent);font-size:12px}
tbody tr.row{cursor:pointer}tbody tr.row:hover td{background:rgba(255,255,255,.025)}tbody tr.row:hover td.s0,tbody tr.row:hover td.s1{background:#14161A}
.info{position:relative;display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;margin-left:6px;border:1px solid var(--hair2);border-radius:50%;font:italic 600 10px Georgia,serif;color:var(--ink3);cursor:help;vertical-align:middle;text-transform:none;letter-spacing:0}
.info:hover,.info:focus{color:var(--ink);border-color:var(--ink3)}
.talent{padding:72px 0 24px;border-top:1px solid var(--hair)}
.adn{border:1px solid var(--hair2);border-radius:6px;padding:clamp(20px,3vw,40px);background:#15171A}
.adn-head{display:flex;align-items:center;gap:clamp(14px,2.4vw,30px);flex-wrap:wrap}
.adn-ic{display:flex;gap:10px}.adn-ic svg{width:clamp(56px,8vw,92px);height:auto}.adn-ic svg+svg{opacity:.8;width:clamp(40px,5.6vw,64px);align-self:flex-end}
.adn-k{font:11px ${MONO};letter-spacing:.12em;text-transform:uppercase;color:var(--ink3)}
.adn-title,.adn-name{font-weight:470;font-size:clamp(2.2rem,5.5vw,4rem);letter-spacing:-.035em;line-height:1.02;margin:6px 0 0}.adn-title{font-size:clamp(1.1rem,2.75vw,2rem);letter-spacing:-.02em}
.adn-duo{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px 40px;margin:28px 0 0}.adn-duo>div{border-top:1px solid var(--hair2);padding-top:14px}
.adn-duo b{font:500 11px ${MONO};letter-spacing:.1em;text-transform:uppercase;color:var(--ink3)}.adn-duo p{margin:8px 0 0;color:var(--ink);font-size:clamp(1.05rem,1.7vw,1.35rem);line-height:1.35}.adn-duo .kr p{color:var(--ink2)}
.adn-title{color:var(--ink)}.adn-name small{display:block;font:13px ${MONO};letter-spacing:.06em;color:var(--ink3);margin-top:8px}
.adn .viz{margin:24px 0 8px}
.adn-line{font-size:19px;color:var(--ink);margin:6px 0 22px;max-width:760px}
.adn-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px 32px;border-top:1px solid var(--hair);padding-top:22px}
.adn-grid b{font:500 11px ${MONO};letter-spacing:.1em;text-transform:uppercase;color:var(--ink3)}.adn-grid p{margin:6px 0 0;color:var(--ink);font-size:15px}
.adn-foot{margin:24px 0 0;color:var(--ink3);font-size:12.5px}
.buddies{margin-top:48px;padding-top:12px;border-top:1px solid var(--hair);display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:12px 56px}
.bd h3{margin:24px 0 10px;font-size:clamp(1.4rem,2.6vw,1.9rem)}
.pp{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:14px;align-items:start;padding:14px 0;border-top:1px solid var(--hair);color:inherit;text-decoration:none}
a.pp:hover .pp-n{color:var(--accent)}
.pp-i svg{width:36px;height:36px;display:block}
.pp-n{display:block;font-weight:480;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pp-b small{display:block;font-size:12.5px}
.pp-r{display:block;color:var(--ink2);font-size:13.5px;margin-top:4px;line-height:1.4}
.pp-s{font:14px ${MONO};color:var(--ink)}
.crown{font-size:12px;margin-left:6px;filter:saturate(.8)}
.teamweb{margin-top:56px;padding-top:36px;border-top:1px solid var(--hair);scroll-margin-top:150px}
.tw-k{font:11px ${MONO};letter-spacing:.12em;text-transform:uppercase;color:var(--ink3)}
.teamweb h3{margin:6px 0 4px}
.tw-chips{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}
.chip{display:inline-flex;align-items:center;gap:7px;max-width:240px;background:none;border:1px solid var(--hair2);border-radius:99px;color:var(--ink2);font:inherit;font-size:13px;padding:6px 12px;cursor:pointer;transition:all 180ms}
.chip .cn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.chip i{flex:none;width:9px;height:9px;border-radius:50%;background:var(--c,var(--ink))}.chip:hover{color:var(--ink)}.chip.on{color:var(--ink);border-color:var(--c,var(--ink));background:rgba(255,255,255,.04)}
.tw-svg{width:100%;max-width:1180px;height:auto;display:block;margin:0 auto}
.tw-sw{display:flex;gap:12px;flex-wrap:wrap;margin:10px 0 12px}.pctl{display:inline-flex;gap:8px;flex-wrap:wrap;align-items:center}.pctl select{padding-top:6px;padding-bottom:6px}
.switch{flex-wrap:wrap;border-radius:20px}.tw-ax{cursor:pointer}.tw-ax:hover{fill:var(--ink)}
.tw-lg{display:flex;gap:6px 8px;margin:0 0 8px;height:30px;overflow-x:auto;scrollbar-width:none;white-space:nowrap}.tw-lg>*{flex:none}.lg-b{display:inline-flex;align-items:center;gap:7px;background:none;border:1px solid var(--hair);border-radius:99px;color:var(--ink2);font:inherit;font-size:12.5px;padding:4px 11px;cursor:pointer}.lg-b i{width:8px;height:8px;border-radius:50%;background:var(--c)}.lg-b b{font:400 11.5px ${MONO};color:var(--ink3)}.lg-b:hover,.lg-b.on{color:var(--ink);border-color:var(--c)}
.g-lg b{font-weight:400;color:var(--ink3)}.chip-more{color:var(--ink3);font:12px ${MONO};align-self:center}a.chip{text-decoration:none}
.g-list .gl-h{display:flex;align-items:center;gap:14px;margin:16px 0 10px;color:var(--ink2);font-size:14px}.gl-b{display:flex;flex-wrap:wrap;gap:8px}.g-list .chip b{font-weight:400;color:var(--ink3);margin-left:4px}
.g-bin{cursor:pointer}.g-bin:hover{fill:rgba(109,146,214,.07)}
.omit{display:inline-flex;align-items:center;gap:5px;margin-left:12px;vertical-align:middle;color:var(--ink3);font:12px ${MONO}}.omit b{font-weight:400}.omit .lock{width:14px;height:14px}
.multi-w{display:inline-flex;margin-left:7px;vertical-align:middle;opacity:.85}.multi-w .multi{width:16px;height:16px}
.prem{display:inline-block;width:4px;height:4px;border-radius:50%;background:var(--warm);opacity:.8;margin-right:7px;vertical-align:middle}
.fx{display:inline-flex;align-items:center}.fbar .f-sel,.fbar #f-measure{max-width:205px}.fx-host{display:contents}select.on{border-color:var(--accent)}
.tw-p{cursor:pointer;transition:fill-opacity 320ms,stroke-opacity 320ms,stroke-width 320ms;transform-origin:50% 49%;animation:grow 1.1s cubic-bezier(.16,1,.3,1) both;animation-delay:var(--d)}
.tw-p:hover{stroke-opacity:1!important;stroke-width:2.6;fill-opacity:.12}
@keyframes grow{from{transform:scale(.05);opacity:0}to{transform:none;opacity:1}}
.g-svg{width:100%;max-width:1180px;height:auto;display:block;margin:0 auto}
.g-draw{stroke-dashoffset:1;animation:draw 1.8s cubic-bezier(.16,1,.3,1) forwards}@keyframes draw{to{stroke-dashoffset:0}}
.g-dot{cursor:pointer;transition:r .18s}.g-dot:hover{r:6.5}
.g-lg{display:flex;gap:18px;height:24px;overflow-x:auto;scrollbar-width:none;white-space:nowrap;color:var(--ink2);font-size:13px;margin:4px 0 10px;align-items:center}.g-lg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}
.open{display:inline-block;margin-top:14px;color:var(--accent);text-decoration:none;font-size:14px}.open:hover{color:var(--ink)}
.member h2{font-weight:470;font-size:clamp(2rem,5vw,3.6rem);letter-spacing:-.03em;margin:12px 0 0}.member .sub b{color:var(--ink);font-family:${MONO}}
.member .ax,.msc{cursor:help}.member .ax:hover .lbl{fill:var(--ink)}
.back{color:var(--ink3);text-decoration:none;font-size:14px}.back:hover{color:var(--ink)}.msum{max-width:760px;color:var(--ink2)}.gen{margin:10px 0 0;max-width:760px;color:var(--ink3);font-size:12.5px;line-height:1.4}
td.n{font-family:${MONO};text-align:left}
.lv-n{display:inline-block;min-width:2.1em;font-weight:560;font-variant-numeric:tabular-nums}.dia.old{color:var(--ink3)}.lv-c{white-space:nowrap;min-width:190px;color:var(--ink)}.lv-c.real{color:var(--warm)}.lv-c.dash,.pf-c.dash{color:var(--ink3)}.pf-c{white-space:normal;min-width:150px;max-width:195px;line-height:1.35;color:var(--ink2);font-size:13.5px}
tr.me td{background:rgba(233,210,91,.06)}tr.me td.s0,tr.me td.s1{background:#1A1A15}tr.me td.s0{border-left:2px solid var(--warm)}
tbody tr{opacity:0;transition:opacity 560ms}
.shown tbody tr{opacity:1}
.bar{display:inline-block;vertical-align:middle;width:120px;height:6px;border-radius:3px;background:var(--hair);overflow:hidden;margin-right:10px}
.bar i{display:block;height:100%;width:100%;border-radius:3px;transform:scaleX(0);transform-origin:left;transition:transform 1.2s cubic-bezier(.16,1,.3,1)}
.bar.real i{background:var(--warm)}.bar.now i{background:var(--accent)}
.pos{font-family:${MONO};color:var(--ink3)}
.lvn{display:inline-block;margin-left:10px;font-size:12.5px;color:var(--ink3);vertical-align:middle}.lvn.real{color:rgba(233,210,91,.75)}
.msub{display:flex;flex-wrap:wrap;gap:6px 26px}.lvs{color:var(--ink2);margin-left:4px}.lvs.r{color:rgba(233,210,91,.85)}
.adn-c{display:flex;align-items:center;gap:8px;min-width:200px}.adn-c.dash{color:var(--ink3);display:table-cell}.adn-i svg{width:20px;height:20px;display:block}.adn-t{font-size:13.5px;color:var(--ink2)}
td.adn-c{display:table-cell}td.adn-c .adn-i{display:inline-block;vertical-align:middle;margin-right:8px}td.adn-c .adn-t{vertical-align:middle}
.tag{font-size:11px;color:var(--warm);margin-left:8px;border:1px solid rgba(233,210,91,.4);border-radius:99px;padding:1px 7px}
.tag.crack{color:var(--accent);border-color:rgba(109,146,214,.5)}
.empty{color:var(--ink3);padding:40px 0;font-size:15px}
th.s1{overflow:visible!important}.more-b:disabled{opacity:.4;cursor:default}.g-t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.more{display:flex;justify-content:center;align-items:center;gap:12px;margin-top:14px;min-height:8px;flex-wrap:wrap}
.more-b{background:none;border:1px solid var(--hair2);border-radius:99px;color:var(--ink2);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;min-width:112px;font:inherit;font-size:13px;padding:6px 14px;transition:color 180ms,border-color 180ms}.more-b:hover{border-color:var(--ink3)}
.more-b:hover{color:var(--ink)}
@keyframes rise{to{opacity:1;transform:none}}@keyframes fade{to{opacity:1}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(8px)}}@keyframes blink{0%,100%{opacity:.3}50%{opacity:1}}
@keyframes nudge{0%,100%{transform:translateY(0);opacity:.55}50%{transform:translateY(5px);opacity:1}}
.f-tog{display:none}.f-tog.on{border-color:var(--accent);color:var(--ink)}@media (max-width:720px){.tbl-wrap{--s0:24px;--s1:92px;width:100%}td.c{padding:9px 1px;font-size:12px}td.c svg{width:13px;height:13px;vertical-align:-2px}td.ic svg{margin-right:2px}td.adn-m svg+svg{margin-left:0}th{padding:6px 1px}#rank-table th .ct{display:none}#rank-table th.s1 .ct{display:inline}.tbl-wrap td.s0,.tbl-wrap td.s1{padding-left:2px;padding-right:4px;font-size:12.5px}td.s1{white-space:normal}.nm{display:inline;max-width:none;overflow:visible;white-space:normal}.tag{display:block;width:fit-content;margin:4px 0 0}.fb-r{margin-left:0}.fbar{position:static;gap:8px}.f-tog{display:inline-flex}.fbar:not(.open)>:not(.f-tog):not(.fb-r){display:none}canvas#field{opacity:.12}.tabs{gap:8px;padding:10px 72px 12px 16px}.tabs a{font-size:16px;padding:10px 20px}.lang{--tabh:calc(16px * 1.5 + 22px);top:0;right:0;padding:10px 16px 12px 0;background:linear-gradient(var(--paper) 75%,transparent)}.lang::before{top:0;bottom:0}.lm{right:16px;top:calc(100% - 6px)}}
@media (prefers-reduced-motion:no-preference){ html{scroll-behavior:smooth}
@keyframes mi-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes mi-row{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
#pane-me.mi-enter,#pane-rank.mi-enter{animation:mi-in 180ms cubic-bezier(.16,1,.30,1) both}
.rank tbody tr.row{animation:mi-row 180ms cubic-bezier(.16,1,.30,1) both}
tbody tr.row td{transition:background-color 180ms cubic-bezier(.16,1,.30,1)}
.bd,.adn,.teamweb,.ring{transition:border-color 180ms cubic-bezier(.16,1,.30,1),background-color 180ms cubic-bezier(.16,1,.30,1),transform 180ms cubic-bezier(.16,1,.30,1)}
.bd:hover,.adn:hover,.teamweb:hover{border-color:var(--hair2)}
.ring:hover{transform:translateY(-2px)}
.f-sel{transition:border-color 180ms cubic-bezier(.16,1,.30,1),color 180ms cubic-bezier(.16,1,.30,1),background-color 180ms cubic-bezier(.16,1,.30,1)}
.tabs a{transition:color 180ms cubic-bezier(.16,1,.30,1),border-color 180ms cubic-bezier(.16,1,.30,1),background-color 180ms cubic-bezier(.16,1,.30,1)}
}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.g-draw{stroke-dashoffset:0}h1 span,.by,.big,.ring,.cat,.cue,tbody tr{opacity:1;transform:none}.lane i{opacity:.45;left:calc(var(--k)*20%)}.g-draw{stroke-dashoffset:0}}
.solo .hero{min-height:100vh;padding-top:clamp(28px,5vw,64px)}
${areasKit.css /* areas: */}
${LECTURAS_CSS}
${EVO_CSS}
.anon [data-ax=arch],.anon [data-ax=area],.anon button[data-pf=arch],.anon button[data-pf=area],.anon .tw-k{display:none}
</style></head><body${company || x100 ? '' : ' class="solo"'}><canvas id="field"></canvas><div id="gtip" role="tooltip" hidden></div>
${company || x100 ? `<nav class="tabs"><a href="#mi-nivel" data-tab="me" class="on">${esc(PG.tabMe)}</a>${company ? `<a href="#ranking" data-tab="rank">${esc(rankName)}</a>` : ''}${x100 ? `<a href="#${TAB_100X}" data-tab="x">100x</a>` : ''}</nav>` : ''}
${langBox}
<div class="wrap">
<div id="pane-me">
<header class="hero" id="mi-nivel">
<h1>${title().split(' ').map((word, i) => `<span style="animation-delay:${0.08 * i}s">${esc(word)}</span>`).join(' ')}</h1>
<div class="by">${esc(byline())}</div>
${head}
${propio === null ? '' : tiraLecturas(propio, id => c().subareas[id]?.nombre ?? id)}
<nav class="rings">${CATEGORIES.map((category, i) => ring(category, profile.categories[category], real?.categories[category] ?? null, i, howTo(profile, category))).join('')}</nav>
<a class="cue" href="#cat-herramienta">${esc(PG.cue)}<svg width="28" height="34" viewBox="0 0 28 34" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8l8 8 8-8"/><path d="M6 18l8 8 8-8"/></svg></a>
</header>
${sections}
${talent === null ? '' : `<section class="talent" id="talento">${talentBox(talent)}</section>`}
<section class="buddies" id="buddies" hidden><div class="bd"><h3>${esc(PG.mateTitle)}</h3><div id="bd-mate"></div></div><div class="bd"><h3>${esc(PG.masterTitle)}</h3><div id="bd-master"></div></div></section>
${areasSection(areas?.view ?? null, areas?.evidence ?? {}) /* areas: end of «Mi nivel» */}
${propio === null ? '' : seccionesPropias(propio)}
<footer>${esc(fmt(PG.footer, { version: VERSION, n: numero(profile.prompts), days: profile.days }))}${pieOtras(propio)}</footer>
</div>
${company || x100 ? `<section id="pane-rank" class="rank" hidden>
<div id="rank-main">
${x100 ? `<a class="back" id="rank-back" href="#${TAB_100X}" hidden></a>` : ''}<h2>${esc(company ? rankName : ranking100x())}${omitMark}</h2>
<div class="fbar" id="fbar"><button type="button" class="btn f-tog" id="f-tog" aria-expanded="false" aria-controls="fbar">${esc(PG.filters)}</button>
<span class="fx"><select id="f-measure" aria-label="${esc(PG.measureBy)}"></select><i class="info" id="f-info" tabindex="0">i<em></em></i></span>
<span class="fx"><span class="seg-sw" id="f-seg" role="group" aria-label="${esc(PG.performance)}"><button data-s="all" class="on">${esc(W().all)}</button><button data-s="top">${esc(W().seg.top)}</button><button data-s="mid">${esc(W().seg.mid)}</button><button data-s="low">${esc(W().seg.low)}</button></span>${bubble(PG.segInfo)}</span>
<span class="fx"><select id="f-lvl" class="f-sel" aria-label="${esc(PG.level)}"></select></span>
<span id="f-x" class="fx-host"></span>
<div class="switch" id="f-by" role="group" aria-label="${esc(PG.level)}"><button data-by="real" class="on">${esc(realName())}</button><button data-by="now">${esc(W().colNow)}</button></div>
<span id="evo-tabla">${evoSwitch('tabla')}</span>
<div class="fb-r"><div class="cp-wrap"><button class="btn" id="cols-btn">${esc(PG.columns)}</button><div class="cols-pop" id="cols-pop" hidden></div></div><button class="btn" id="f-clear">${esc(PG.clearFilters)}</button></div>
</div>
<p class="empty" id="rank-none" hidden></p>
<div class="tbl-wrap" id="rank-wrap"><button class="edge l" id="edge-l" hidden aria-label="${esc(PG.scrollLeft)}">${chevron('M15 6l-6 6 6 6')}</button><div class="scroller" id="rank-sc"><div id="rank-table"><table><thead id="rank-head"></thead><tbody id="rank-body"></tbody></table></div></div><button class="edge r" id="edge-r" hidden aria-label="${esc(PG.scrollRight)}">${chevron('M9 6l6 6-6 6')}</button></div>
<div class="more" id="rank-more"></div>
${team?.admin === true || x100 ? `<section id="team-web" class="teamweb adm"><div class="tw-k">${esc(PG.adminsOnly)}</div><h3>${esc(PG.teamWebTitle)}${bubble(PG.teamWebInfo)}</h3>
<div class="tw-sw"><div class="switch" role="group" aria-label="${esc(PG.axes)}"><button data-ax="cat" class="on">${esc(PG.axCat)}</button><button data-ax="dim">${esc(PG.axDim)}</button><button data-ax="arch">${esc(PG.axArch)}</button><button data-ax="area">${esc(PG.axArea)}</button></div>${paintSwitch('tw-paint', [['person', PG.byPerson], ['arch', PG.byArch], ['area', PG.byArea]], [['seg', PG.bySeg], ['cat', PG.byCat], ['dim', PG.byDim], ['sub', PG.bySub]])}${evoSwitch('equipo')}</div><div class="tw-lg"></div><div class="tw-body"></div></section>
<section id="gauss" class="teamweb adm"><div class="tw-k">${esc(PG.adminsOnly)}</div><h3>${esc(PG.bellTitle)}${bubble(PG.bellInfo)}</h3>
<p class="sub g-t"></p>
<div class="tw-sw"><div class="switch" role="group" aria-label="${esc(PG.view)}"><button data-gv="bell" class="on">${esc(PG.bell)}</button><button data-gv="bars">${esc(PG.bars)}</button><button data-gv="cats">${esc(PG.bellCats)}</button></div>${paintSwitch('g-paint', [['seg', PG.bySeg], ['arch', PG.byArch], ['area', PG.byArea]], [['cat', PG.byCat], ['dim', PG.byDim], ['sub', PG.bySub]])}${evoSwitch('campana')}</div>
<div class="g-lg"></div><div class="g-body"></div><div class="g-list"></div></section>${areasTeamSection(team) /* areas: admins only, under the bell */}` : ''}
</div>
<div id="members"></div>
</section>` : ''}
</div>
${equipos === null ? '' : `<script type="application/json" id="g100x">${json(frame(equipos.raiz))}</script>
`}<script type="application/json" id="team">${teamJson}</script>
<script type="application/json" id="names">${metricNames}</script>
<script type="application/json" id="cats">${catNames}</script>
<script type="application/json" id="guide">${guideJson}</script>
<script type="application/json" id="arch">${archJson}</script>
<script type="application/json" id="aicons">${json(Object.fromEntries(AREAS.map(area => [area.id, [c().areas[area.id]?.nombre ?? area.name, areaIcon(area.id, area.color, 16)]])))}</script>
<script type="application/json" id="pairs">${pairsJson}</script>
<script type="application/json" id="cicons">${json(Object.fromEntries(COLUMNAS_ICONO.map(id => [id, columnaIcon(id, 16)])))}</script>
<script type="application/json" id="evosw">${json(evoSwitch('@@'))}</script>
<script type="application/json" id="titlesme">${json(spiderTitles())}</script>
<script type="application/json" id="multi">${json(variasCuentasIcon(16))}</script>
<script type="application/json" id="lock">${json(omitted > 0 || (equipos?.raiz.omitidas ?? 0) > 0 ? omitOpen : '')}</script>
<script type="application/json" id="mine">${mineJson}</script>
<script type="application/json" id="filters">${json(filters)}</script>
<script type="application/json" id="heads">${json(P().headlinesThem)}</script>
<script type="application/json" id="titles">${json(P().spiderTitlesThem)}</script>
<script type="application/json" id="i18n">${json({ ...W(), locale: localeDe(), lang, main })}</script>
${areasKit.head /* areas: the page renderer (X100_AREAS), before PORTAL_JS */}
<script type="application/json" id="levels">${json(c().niveles)}</script>
<script type="application/json" id="perfildic">${json(diccionarioPerfil())}</script>
<script type="application/json" id="base">${json(baselineForPage())}</script>
${peopleFiles.map(file => `<script src="${file.name}?v=${stamp}" onerror="window.__x100x=1"></script>`).join('')}${orgFiles.map(file => `<script src="${file.name}?v=${stamp}"></script>`).join('')}
<script>
${noComments(PORTAL_JS.replace('__ACCENT__', ACCENT).replace('__CATC__', JSON.stringify(CATEGORY_TONE)).replace('__X100_DATA__', x100 ? `[J('g100x'), window.__x100g || []]` : '[null, []]'))}
</script></body></html>`
  return page
}

// ── Radiografía de talento ────────────────────────────────────────────────────────────────────────────
// The big Spiderweb Chart inside the single «Tu ADN de talento» box: 11 archetypes, informative only, never part of the score.
// 0.6.1: every hover is a short list (one line = one bullet), the same everywhere in the portal.
const bubbleOf = (text: string) => `<i class="info" tabindex="0">i<em>${tipList(text)}</em></i>`

export const talentWeb = (talent: TalentProfile, width = 1000) => {
  const w = 1000
  const cx = w / 2
  const cy = 430
  const r = 270
  const n = ARCHETYPES.length
  const at = (i: number, share: number) => {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2
    return [cx + Math.cos(angle) * r * share, cy + Math.sin(angle) * r * share] as const
  }
  const points = (shares: number[]) => shares.map((share, i) => at(i, share).map(f).join(',')).join(' ')
  const grid = [0.2, 0.4, 0.6, 0.8, 1]
    .map(share => `<polygon points="${points(ARCHETYPES.map(() => share))}" fill="none" stroke="${share === 1 ? HAIR_2 : HAIR}" stroke-width="${share === 1 ? 1 : 0.75}"${share === 1 ? ' stroke-dasharray="2 4"' : ''}/>`)
    .join('')
  const spokes = ARCHETYPES.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${f(at(i, 1)[0])}" y2="${f(at(i, 1)[1])}" stroke="${HAIR}" stroke-width=".75"/>`).join('')
  const shares = ARCHETYPES.map(item => Math.max(0.04, (talent.scores[item.id] ?? 0) / 100))
  const target = points(shares)
  const start = points(shares.map(() => 0.02))
  const lead = talent.top[0].id
  const tone = talent.ready ? ARCHETYPE_COLOR[lead] : INK_3
  const shape = `<polygon points="${target}" fill="${tone}" fill-opacity="${talent.ready ? 0.14 : 0.06}" stroke="${tone}" stroke-width="1.6" stroke-linejoin="round"${talent.ready ? '' : ' stroke-dasharray="4 4"'}>
<animate attributeName="points" values="${start};${target}" dur="2s" calcMode="spline" keyTimes="0;1" keySplines=".16 1 .3 1" fill="freeze"/></polygon>`
  const topIds = new Set(talent.ready ? [talent.top[0].id, talent.top[1].id] : [])
  const nodes = ARCHETYPES.map((item, i) => {
    const [x, y] = at(i, shares[i] ?? 0.04)
    const isTop = topIds.has(item.id)
    const color = talent.ready ? ARCHETYPE_COLOR[item.id] : INK_3
    return `<circle cx="${f(x)}" cy="${f(y)}" r="${isTop ? 5 : 3}" fill="${isTop ? WARM : color}" opacity="0"><animate attributeName="opacity" values="0;0;1" keyTimes="0;.75;1" dur=".56s" fill="freeze"/>${isTop ? `<animate attributeName="r" values="5;9;5" dur="2.6s" begin="2.2s" repeatCount="indefinite"/>` : ''}</circle>`
  }).join('')
  const ICON = 26
  const axes = ARCHETYPES.map((item, i) => {
    const [x, y] = at(i, 1.13)
    const [vx, vy] = at(i, 1)
    const anchor = x < cx - 12 ? 'end' : x > cx + 12 ? 'start' : 'middle'
    const isTop = topIds.has(item.id)
    const color = ARCHETYPE_COLOR[item.id]
    const tx = arch(item.id)
    const textW = Math.max(tx.nombre.length, tx.alias.length) * 8 + 40
    const hx = anchor === 'end' ? x - textW - ICON : anchor === 'middle' ? x - textW / 2 : x - ICON
    // The animated icon sits on the web side of its label: left of the text for the right half, right of it for the left half, above it at the top.
    const ix = anchor === 'start' ? x - ICON - 4 : anchor === 'end' ? x + 4 : x - ICON / 2
    const iy = anchor === 'middle' ? (y < cy ? y - ICON - 18 : y + 26) : y - 6
    return `<g class="ax" id="tal-ax-${i}"><line x1="${cx}" y1="${cy}" x2="${f(vx)}" y2="${f(vy)}" stroke="transparent" stroke-width="22"/><rect x="${f(hx)}" y="${f(Math.min(y - 16, iy))}" width="${textW + ICON}" height="${f(Math.abs(iy - y) + 50)}" fill="transparent"/>
${archetypeIcon(item.id, ICON, Number(f(ix)), Number(f(iy)))}
<text class="lbl" x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" font-size="16" font-weight="${isTop ? 600 : 450}" fill="${color}" fill-opacity="${isTop ? 1 : 0.82}" font-family="${SANS}">${esc(tx.nombre)}<tspan fill="${INK_3}" font-family="${MONO}" font-size="13"> ${talent.ready ? talent.scores[item.id] : '·'}</tspan></text>
<text x="${f(x)}" y="${f(y + 18)}" text-anchor="${anchor}" font-size="12" fill="${INK_3}" font-family="${SANS}">${esc(tx.alias)}</text></g>`
  }).join('')
  const cardW = 560
  const tips = ARCHETYPES.map((item, i) => {
    const seen = talent.evidence[item.id] ?? []
    const tx = arch(item.id)
    const PG = P().page
    const blocks: Block[] = [
      { kind: 'stats', items: [{ label: PG.intensity, value: talent.ready ? String(talent.scores[item.id]) : '–', tone: ARCHETYPE_COLOR[item.id] }, { label: PG.points, value: f(talent.points[item.id] ?? 0), tone: INK_2 }, { label: PG.archetype, value: tx.alias, tone: INK }] },
      { kind: 'text', text: tx.xray, tone: INK },
      { kind: 'label', text: PG.asks },
      { kind: 'text', text: tx.signal, tone: INK_2 },
      ...(seen.length === 0 ? [] : ([{ kind: 'label', text: PG.seenWhen }, { kind: 'bullets', items: seen.slice(0, 1).map(line => clip(line, 100)), tone: ARCHETYPE_COLOR[item.id] }] as Block[])),
      { kind: 'label', text: PG.edge },
      { kind: 'text', text: tx.genius, tone: WARM },
      { kind: 'label', text: PG.watch },
      { kind: 'text', text: tx.kryptonite, tone: INK_2 },
    ]
    return card(`tal-tip-${i}`, cx - cardW / 2, 120, cardW, `${tx.nombre} · ${tx.alias}`, blocks)
  })
  const h = Math.max(880, 120 + Math.max(...tips.map(tip => tip.h)) + 20)
  const hover = ARCHETYPES.map((_, i) => `svg:has(#tal-ax-${i}:hover) #tal-tip-${i}`).join(',')
  const style = `<style>.tip{opacity:0;transform:translateY(6px);transition:opacity .2s ease,transform .25s cubic-bezier(.16,1,.3,1);pointer-events:none}${hover}{opacity:1;transform:none}.ax{cursor:help}.ax:hover .lbl{fill-opacity:1}</style>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${width}" height="${Math.round((width * h) / w)}" role="img">${style}
<rect width="${w}" height="${h}" fill="${PAPER}"/>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" fill="none" stroke="${HAIR}"/>
${grid}${spokes}${shape}${nodes}${axes}${tips.map(tip => tip.svg).join('')}
</svg>`
}

// The content under the chart, inside the same box: references, ideal complement, a routine to take the talent to
// 100 % and the roles where it shines. Hover on each bubble for the why. Texts: the dictionary (`page`) and `c().arquetipos`.
export const talentCard = (talent: TalentProfile) => {
  if (!talent.ready) return ''
  const PG = P().page
  const [a, b] = talent.top
  const [x, y] = talent.low
  const ta = arch(a.id)
  const tb = arch(b.id)
  const tx = arch(x.id)
  const ty = arch(y.id)
  const pair = pairOf(a.id, b.id)
  const partner = pairOf(x.id, y.id)
  const roles = [...new Set([...ta.roles, ...tb.roles])].slice(0, 4)
  const bubble = bubbleOf
  // «El Ingeniero de Evidencia» -> «Ingeniero de Evidencia»: the article is grammar of the language (`partnerStrip`).
  const partnerName = partner.name.replace(new RegExp(PG.partnerStrip, 'i'), '')
  return `${talent.named ? `<p class="adn-line">${esc(pair.line)}</p>` : ''}
<div class="adn-grid">
${talent.named && pair.fiction !== '' ? `<div><b>${esc(PG.references)} ${bubble(PG.referencesInfo)}</b><p>${esc(pair.fiction)} · ${esc(pair.real)}</p></div>` : ''}
<div><b>${esc(PG.complement)} ${bubble(fmt(PG.complementInfo, { a: tx.nombre, b: ty.nombre }))}</b><p>${esc(fmt(PG.partnerLine, { name: partnerName, x: tx.nombre, y: ty.nombre, gx: tx.gives, gy: ty.gives }))}</p></div>
<div><b>${esc(PG.routine)} ${bubble(PG.routineInfo)}</b><p>${esc(ta.habit)}</p></div>
<div><b>${esc(PG.roles)} ${bubble(PG.rolesInfo)}</b><p>${roles.map(esc).join(' · ')}</p></div>
</div>
<p class="adn-foot">${esc(fmt(PG.adnFoot, { n: talent.cocreation }))}</p>`
}

// Side by side, where the chart's title was: the superpower (genius zone) and the kryptonite (blind spot) of the lead archetype.
const talentDuo = (talent: TalentProfile) => {
  const PG = P().page
  const [a] = talent.top
  if (!talent.ready)
    return `<div class="adn-duo"><div><b>${esc(PG.forming)}</b><p>${esc(fmt(PG.formingPoints, { points: Math.max(0, Math.ceil(30 - talent.weight)), days: Math.max(0, 5 - talent.days) }))}</p></div></div>`
  const ta = arch(a.id)
  return `<div class="adn-duo"><div><b>${esc(PG.superpower)} ${bubbleOf(ta.talent)}</b><p>${esc(ta.genius)}</p></div><div class="kr"><b>${esc(PG.kryptonite)} ${bubbleOf(PG.kryptoInfo)}</b><p>${esc(ta.kryptonite)}</p></div></div>`
}

// One single box: «Tu ADN de talento» (the main title), the pair's name, superpower and kryptonite, the talent Spiderweb Chart and the card content.
export const talentBox = (talent: TalentProfile) => {
  const PG = P().page
  const [a, b] = talent.top
  const ta = arch(a.id)
  const tb = arch(b.id)
  const color = talent.ready ? ARCHETYPE_COLOR[a.id] : INK_3
  const name = !talent.ready ? PG.forming : talent.named ? pairOf(a.id, b.id).name : `${ta.alias} + ${tb.alias}`
  return `<div class="adn">
<div class="adn-head">${talent.ready ? `<span class="adn-ic">${archetypeIcon(a.id, 92)}${archetypeIcon(b.id, 64)}</span>` : ''}<div>
<h2 class="adn-title">${esc(PG.adnTitle)} ${bubbleOf(PG.adnInfo)}</h2>
<h3 class="adn-name" style="color:${color}">${esc(name)}${talent.ready ? `<small>${esc(ta.nombre)} + ${esc(tb.nombre)}</small>` : ''}</h3>
</div></div>
${talentDuo(talent)}
<div class="viz" data-evb="adn"><div class="spot">${talentWeb(talent)}</div>${evoSwitch('adn')}</div>
${talentCard(talent)}
</div>`
}
