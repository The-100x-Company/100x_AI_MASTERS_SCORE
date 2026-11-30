// Drawing helpers of the «100x» tab: number formats (the language's locale, one scale per table, empty as «–»), the SVGs (mini line,
// evolution, bars) and the average profile the Spiderweb Chart is drawn from. Pure strings and numbers: no `$`.
import type { Category, MastersProfile } from '../types'
import { fmt, localeDe, numero, t } from './i18n'
import { ALL_METRICS, CATEGORIES, levelName } from './rubric'
import type { Bin, Organizacion, PuntoDia } from './global'

const PAPER = '#0D0E11'
const INK_2 = '#A9ADB1'
const INK_3 = '#84888E'
const HAIR = '#24272A'
const ACCENT = '#6D92D6'
const SANS = `'Host Grotesk','Segoe UI',system-ui,sans-serif`
const MONO = `'Geist Mono',ui-monospace,Consolas,monospace`
// Matte family for the four categories (decorative, never neon).
export const CATEGORY_TONE: Record<Category, string> = { herramienta: '#84888E', estructura: '#A9ADB1', sistema: '#4FD1A5', valor: '#B58F6A' }

const f = (n: number) => String(Math.round(n * 10) / 10)
const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Integers have no decimals; the mean has one; empty is «–».
export const entero = (value: number | null | undefined) => (value === null || value === undefined || !Number.isFinite(value) ? '–' : numero(Math.round(value)))
export const decimal = (value: number | null | undefined) => (value === null || value === undefined || !Number.isFinite(value) ? '–' : numero(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 }))
// A signed whole change: +3, −2, 0.
export const cambio = (value: number | null | undefined) => {
  if (value === null || value === undefined || !Number.isFinite(value)) return '–'
  const whole = Math.round(value)

  return whole === 0 ? '0' : `${whole > 0 ? '+' : '−'}${numero(Math.abs(whole))}`
}

const shortDay = (dia: string) => {
  const [, month, day] = dia.split('-')

  return `${Number(day)}/${Number(month)}`
}

// A line of points over a fixed 0-100 scale.
const path = (values: readonly (number | null)[], w: number, h: number, pad: number) => {
  const n = values.length
  const x = (i: number) => (n === 1 ? w / 2 : pad + (i * (w - pad * 2)) / (n - 1))
  const y = (value: number) => pad + (h - pad * 2) * (1 - Math.max(0, Math.min(100, value)) / 100)
  let d = ''
  let pen = false
  values.forEach((value, i) => {
    if (value === null) {
      pen = false
      return
    }
    d += `${pen ? 'L' : 'M'}${f(x(i))} ${f(y(value))}`
    pen = true
  })

  return { d, x, y }
}

// The tiny line of the table: the daily mean of the last 30 days. Empty string with fewer than two points.
export const miniLinea = (serie: readonly PuntoDia[], w = 72, h = 18): string => {
  if (serie.length < 2) return ''
  const { d, x, y } = path(serie.map(point => point.media), w, h, 2)
  const last = serie[serie.length - 1] as PuntoDia

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(t().global.mediaDiaria)}"><path d="${d}" fill="none" stroke="${ACCENT}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${f(x(serie.length - 1))}" cy="${f(y(last.media))}" r="2" fill="${ACCENT}"/></svg>`
}

// The organization's evolution: the daily mean and, thinner, each category's. Scale 0-100, declared in the title by the caller.
export const evolucion = (serie: readonly PuntoDia[], w = 560, h = 150): string => {
  if (serie.length === 0) return ''
  const grid = [0, 50, 100].map(level => {
    const y = 12 + (h - 36) * (1 - level / 100)

    return `<line x1="30" y1="${f(y)}" x2="${w - 8}" y2="${f(y)}" stroke="${HAIR}" stroke-width=".75"/><text x="24" y="${f(y + 3.5)}" text-anchor="end" font-size="10" fill="${INK_3}" font-family="${MONO}">${level}</text>`
  }).join('')
  const area = { w: w - 38, h: h - 24 }
  const shifted = (d: string) => `<g transform="translate(30 0)">${d}</g>`
  const line = (values: (number | null)[], color: string, width: number) => `<path d="${path(values, area.w, area.h, 2).d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
  const categories = CATEGORIES.map(category => line(serie.map(point => point.categorias[category]), CATEGORY_TONE[category], 1)).join('')
  const first = serie[0] as PuntoDia
  const last = serie[serie.length - 1] as PuntoDia
  // A change of scale is marked in place: a thin dashed line and its name, over the day it starts (point.escala).
  const marks = serie.flatMap((point, i) => (point.escala !== undefined && point.escala !== '' && point.escala !== serie[i - 1]?.escala ? [{ i, text: fmt(t().global.escala, { x: point.escala }) }] : [])).map(mark => {
    const x = 30 + path(serie.map(() => 0), area.w, area.h, 2).x(mark.i)
    const anchor = x > w - 70 ? 'end' : 'start'

    return `<line x1="${f(x)}" y1="12" x2="${f(x)}" y2="${h - 18}" stroke="${INK_3}" stroke-width=".75" stroke-dasharray="2 3"/><text x="${f(anchor === 'end' ? x - 4 : x + 4)}" y="10" text-anchor="${anchor}" font-size="9.5" fill="${INK_3}" font-family="${MONO}">${esc(mark.text)}</text>`
  }).join('')
  const dot = serie.length === 1 ? `<circle cx="${f(30 + area.w / 2)}" cy="${f(path([first.media], area.w, area.h, 2).y(first.media))}" r="2.5" fill="${ACCENT}"/>` : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(t().global.evolucion)}"><rect width="${w}" height="${h}" fill="${PAPER}"/>${grid}${shifted(categories + line(serie.map(point => point.media), ACCENT, 1.8))}${marks}${dot}<text x="30" y="${h - 4}" font-size="10" fill="${INK_3}" font-family="${SANS}">${shortDay(first.dia)}</text><text x="${w - 8}" y="${h - 4}" text-anchor="end" font-size="10" fill="${INK_3}" font-family="${SANS}">${shortDay(last.dia)}</text></svg>`
}

// Vertical bars with the count above each one.
export const barras = (items: readonly { label: string; n: number }[], w = 560, h = 130, aria = ''): string => {
  const top = Math.max(1, ...items.map(item => item.n))
  const slot = (w - 16) / items.length
  const bars = items.map((item, i) => {
    const height = Math.round(((h - 38) * item.n) / top)
    const x = 8 + i * slot + slot * 0.16

    return `<rect x="${f(x)}" y="${f(h - 22 - height)}" width="${f(slot * 0.68)}" height="${height}" rx="2" fill="${ACCENT}" fill-opacity=".55"/><text x="${f(x + slot * 0.34)}" y="${f(h - 26 - height)}" text-anchor="middle" font-size="10" fill="${INK_2}" font-family="${MONO}">${item.n === 0 ? '' : item.n}</text><text x="${f(x + slot * 0.34)}" y="${h - 6}" text-anchor="middle" font-size="10" fill="${INK_3}" font-family="${MONO}">${item.label}</text>`
  }).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${aria}"><rect width="${w}" height="${h}" fill="${PAPER}"/>${bars}</svg>`
}

export const histogramaSvg = (bins: readonly Bin[]) => barras(bins.map(bin => ({ label: String(bin.desde), n: bin.n })), 560, 130, t().global.histograma)
// People per level 1 to 10 (the names are in the table).
export const distribucionSvg = (org: Organizacion) => barras(org.distribucion.map((item, i) => ({ label: String(i + 1), n: item.n })), 560, 110, t().global.distribucion)

// The organization's average as a profile the Spiderweb Chart draws: each metric at its mean level over the active people.
export const perfilPromedio = (org: Organizacion): MastersProfile => {
  const at = ''
  const metrics = ALL_METRICS.map(metric => ({ id: metric.id, category: metric.category, level: org.niveles[metric.id] ?? null, evaluator: metric.evaluator, model: '', at }))
  const score = org.media === null ? 0 : Math.round(org.media)

  return {
    email: '',
    score,
    tier: levelName(score),
    categories: org.categorias,
    metrics,
    recommendations: [],
    summary: '',
    prompts: 0,
    days: 0,
    trend: Object.fromEntries(CATEGORIES.map(category => [category, []])) as unknown as MastersProfile['trend'],
    potential: null,
    realToday: {},
    updatedAt: at,
  }
}

// The organizations ordered by a column (names A to Z by default; a number column starts from the highest); empty values last.
export const orderedOrgs = (organizations: readonly Organizacion[], col: string, desc: boolean): Organizacion[] => {
  const value = (org: Organizacion): number | string | null => (col === 'org' ? org.org.toLocaleLowerCase(localeDe()) : ((org as unknown as Record<string, number | null>)[col] ?? null))
  const sign = desc ? -1 : 1

  return [...organizations].sort((a, b) => {
    const x = value(a)
    const y = value(b)
    if (x === null && y === null) return 0
    if (x === null) return 1
    if (y === null) return -1

    return (x < y ? -1 : x > y ? 1 : 0) * sign
  })
}
