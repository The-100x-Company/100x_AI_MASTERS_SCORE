// The «100x» tab of the portal (0.7.1): the same figures as the side panel's tab (global.ts), drawn into the page.
// It exists only when the caller passes a computed `Global`, i.e. on a computer that holds 100x's private key; without
// it the page carries neither the tab nor one byte of global data. Pure strings: no `$`, no clock, no key.
import type { Category, MastersProfile } from '../types'
import { CATEGORIES, CATEGORY_NAMES, levelLabel } from './rubric'
import type { Global, Organizacion } from './global'
import { cambio, decimal, entero, distribucionSvg, evolucion, histogramaSvg, miniLinea, perfilPromedio } from './global-view'
import { candadoIcon } from './icons'

export const TAB_100X = '100x'

// The tab's state lives in the URL hash: `#100x?org=<id>&orden=media&dir=desc`. These two pure functions are the only
// source: the page gets their own text (HASH_JS) and the test runs them here. A column starts «A to Z» for names and
// from the highest for numbers; a state at its default leaves the hash short.
export type Estado100x = { tab: string; org: string | null; orden: string; dir: string }
const X_COLS = ['org', 'activos', 'media', 'mediana', 'mejor', 'cambio']
const xDirOf = (col: string) => (col === 'org' ? 'asc' : 'desc')
export const parseHash = (hash: string): Estado100x => {
  const raw = String(hash || '').replace(/^#/, '')
  const q = raw.indexOf('?')
  const params = new URLSearchParams(q < 0 ? '' : raw.slice(q + 1))
  const col = params.get('orden')
  const orden = col !== null && X_COLS.indexOf(col) >= 0 ? col : 'org'
  const dir = params.get('dir')

  return { tab: q < 0 ? raw : raw.slice(0, q), org: params.get('org') || null, orden, dir: dir === 'asc' || dir === 'desc' ? dir : xDirOf(orden) }
}
export const serHash = (state: Estado100x): string => {
  const params = new URLSearchParams()
  if (state.org) params.set('org', state.org)
  if (state.orden && state.orden !== 'org') params.set('orden', state.orden)
  if (state.dir && state.dir !== xDirOf(state.orden || 'org')) params.set('dir', state.dir)
  const text = params.toString()

  return '#' + state.tab + (text === '' ? '' : '?' + text)
}
// Page JavaScript. The helpers are named here so the functions' text finds them by the same names.
export const HASH_JS = `const X_COLS = ${JSON.stringify(X_COLS)}
const xDirOf = ${xDirOf.toString()}
const parseHash = ${parseHash.toString()}
const serHash = ${serHash.toString()}`

// What the page's script needs of one organization: the table row, its tiny line and its whole detail, already drawn.
export type FilaOrg = { id: string; org: string; activos: number; media: number | null; mediana: number | null; mejor: number | null; cambio: number | null; mini: string; detalle: string }

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
type Draw = { spider: (profile: MastersProfile, category: Category, width?: number, team?: null) => string }

const detalleDe = (org: Organizacion, draw: Draw): string => {
  const profile = perfilPromedio(org)
  const spiders = CATEGORIES.map(category => `<div class="viz" role="img" aria-label="${esc(CATEGORY_NAMES[category])}: ${entero(org.categorias[category])}">${draw.spider(profile, category, 600, null)}</div>`).join('')
  const people = org.personas
    .map(person => `<tr${person.activa ? '' : ' class="off"'}><td>${esc(person.usuario)}</td><td class="n">${entero(person.puntaje)}</td><td>${esc(levelLabel(person.puntaje))}</td>${CATEGORIES.map(category => `<td class="n">${entero(person.categorias[category])}</td>`).join('')}<td class="n">${person.dia.slice(5).split('-').reverse().map(Number).join('/')}</td></tr>`)
    .join('')

  return (
    `<div class="gx-k">Personas por nivel 1 a 10</div>${distribucionSvg(org)}` +
    `<div class="gx-sp">${spiders}</div>` +
    `<div class="gx-k">Media diaria · escala 0 a 100</div>${evolucion(org.serie)}` +
    `<div class="gx-k">Personas · puntaje 0 a 100</div><div class="gx-sc"><table><thead><tr><th>Persona</th><th>Puntaje</th><th>Nivel</th>${CATEGORIES.map(category => `<th>${esc(CATEGORY_NAMES[category])}</th>`).join('')}<th>Día</th></tr></thead><tbody>${people}</tbody></table></div>`
  )
}

export const filasOrg = (global: Global, draw: Draw): FilaOrg[] =>
  global.organizaciones.map(org => ({ id: org.id, org: org.org, activos: org.activos, media: org.media, mediana: org.mediana, mejor: org.mejor, cambio: org.cambio, mini: miniLinea(org.serie), detalle: detalleDe(org, draw) }))

// The page-level data (small): the totals, the global histogram and the discreet counter of rows that did not open.
export const metaGlobal = (global: Global) => ({
  // With no rows nothing is measured: the four totals read «–» (a zero would claim there are no people).
  t: global.organizaciones.length === 0 ? { o: '–', p: '–', m: '–', md: '–' } : { o: entero(global.totales.organizaciones), p: entero(global.totales.personas), m: decimal(global.totales.media), md: entero(global.totales.mediana) },
  h: global.organizaciones.length === 0 ? '' : histogramaSvg(global.histograma),
  om: global.omitidas,
  lock: global.omitidas > 0 ? candadoIcon(14) : '',
})

export const CSS_100X = `
.gx{padding-top:32px;min-height:80vh}
.gx-tot{display:flex;flex-wrap:wrap;gap:18px clamp(28px,6vw,72px);align-items:flex-end;margin:0 0 28px}
.gx-tot div{display:flex;flex-direction:column;gap:2px}
.gx-tot small,.gx-k{font:11px var(--mono,'Geist Mono',ui-monospace,Consolas,monospace);letter-spacing:.12em;text-transform:uppercase;color:var(--ink3)}
.gx-tot b{font:400 clamp(2rem,5vw,3.4rem)/1 'Geist Mono',ui-monospace,Consolas,monospace;letter-spacing:-.05em}
.gx-tot .omit{margin:0 0 6px}
.gx-k{margin:26px 0 8px}
.gx table a{color:inherit;text-decoration:none;display:inline-block;width:100%}
.gx th a{color:var(--ink3)}.gx th a:hover,.gx th.on a{color:var(--accent)}
.gx tbody tr:hover td{background:rgba(255,255,255,.025)}.gx td a:hover{color:var(--accent)}
.gx td.n,.gx th.n{text-align:right}.gx tr.off td{color:var(--ink3)}
.gx svg{max-width:100%;height:auto;display:block}
.gx-sc{overflow-x:auto}
.gx-sp{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:8px 24px;margin-top:22px}
.gx-x{display:flex;justify-content:space-between;align-items:baseline;gap:16px}.gx-x h3{margin:0}
.gx-x a{color:var(--ink3);text-decoration:none;font-size:22px;line-height:1;padding:4px 8px}.gx-x a:hover{color:var(--ink)}
`

// The page script of the tab. Plain JavaScript, no escapes; it reads `#g100x` (totals, histogram) and `window.__x100g`
// (the organizations, loaded from data files). Every control is a link: the URL is the state.
export const JS_100X = String.raw`(() => {
  const root = document.getElementById('pane-x')
  if (!root) return
  const J = id => { try { return JSON.parse(document.getElementById(id).textContent || 'null') } catch (e) { return null } }
  const G = J('g100x') || { t: {}, h: '', om: 0, lock: '' }
  const ORGS = window.__x100g || []
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const nf = new Intl.NumberFormat('es-MX'), n1 = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const ok = v => typeof v === 'number' && isFinite(v)
  const ent = v => (ok(v) ? nf.format(Math.round(v)) : '–')
  const dec = v => (ok(v) ? n1.format(v) : '–')
  const chg = v => { if (!ok(v)) return '–'; const w = Math.round(v); return w === 0 ? '0' : (w > 0 ? '+' : String.fromCharCode(8722)) + nf.format(Math.abs(w)) }
  ${HASH_JS}
  const LABELS = { org: 'Organización', activos: 'Activos', media: 'Media', mediana: 'Mediana', mejor: 'Mejor', cambio: 'Cambio 30 días' }
  const val = (o, col) => (col === 'org' ? String(o.org).toLocaleLowerCase('es-MX') : ok(o[col]) ? o[col] : null)
  const sorted = st => ORGS.slice().sort((a, b) => {
    const x = val(a, st.orden), y = val(b, st.orden), s = st.dir === 'desc' ? -1 : 1
    if (x === null && y === null) return 0
    if (x === null) return 1
    if (y === null) return -1
    return (x < y ? -1 : x > y ? 1 : 0) * s
  })
  const totals = () => '<div class="gx-tot"><div><small>Organizaciones</small><b>' + esc(G.t.o || '–') + '</b></div><div><small>Personas</small><b>' + esc(G.t.p || '–') + '</b></div><div><small>Media</small><b>' + esc(G.t.m || '–') + '</b></div><div><small>Mediana</small><b>' + esc(G.t.md || '–') + '</b></div>' +
    (G.om > 0 ? '<span class="omit" role="img" data-tip="Filas que no abren con la llave de este equipo" aria-label="Filas que no abren con la llave de este equipo">' + G.lock + '<b>' + ent(G.om) + '</b></span>' : '') + '</div>'
  const table = st => {
    const head = Object.keys(LABELS).map(col => {
      const on = st.orden === col, next = on ? { orden: col, dir: st.dir === 'desc' ? 'asc' : 'desc' } : { orden: col, dir: xDirOf(col) }
      return '<th class="' + (col === 'org' ? '' : 'n') + (on ? ' on' : '') + '" aria-sort="' + (on ? (st.dir === 'desc' ? 'descending' : 'ascending') : 'none') + '"><a href="' + serHash({ tab: '100x', org: null, orden: next.orden, dir: next.dir }) + '">' + LABELS[col] + '</a></th>'
    }).join('')
    const rows = sorted(st).map(o => '<tr><td><a href="' + serHash({ tab: '100x', org: o.id, orden: st.orden, dir: st.dir }) + '">' + esc(o.org) + '</a></td><td class="n">' + ent(o.activos) + '</td><td class="n">' + dec(o.media) + '</td><td class="n">' + ent(o.mediana) + '</td><td class="n">' + ent(o.mejor) + '</td><td class="n">' + chg(o.cambio) + '</td><td>' + (o.mini || '–') + '</td></tr>').join('')
    return '<div class="gx-k">Organizaciones · puntaje 0 a 100 · cambio en puntos a 30 días</div><div class="gx-sc"><table><thead><tr>' + head + '<th>30 días</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
  }
  const render = () => {
    const st = parseHash(location.hash)
    const open = st.org ? ORGS.find(o => o.id === st.org) : null
    let html = totals()
    if (ORGS.length > 0) {
      html += open
        ? '<div class="gx-x"><h3>' + esc(open.org) + ' · ' + ent(open.activos) + ' activos</h3><a href="' + serHash({ tab: '100x', org: null, orden: st.orden, dir: st.dir }) + '" aria-label="Cerrar">×</a></div>' + open.detalle
        : table(st)
      html += '<div class="gx-k">Personas por tramo de puntaje</div>' + G.h
    }
    root.innerHTML = html
  }
  addEventListener('hashchange', () => { if (parseHash(location.hash).tab === root.dataset.id) { render(); scrollTo(0, 0) } })
  render()
})()`
