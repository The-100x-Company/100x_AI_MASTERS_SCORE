// 0.12 (Tomás, 2026-12-30): every chart of the portal has two views in the same place: «Actual» (as always) and «Evolución» (the same figures over
// time, from the first day on record). This is the page's script and styles for the second one; the figures come from historia.ts.
// Which charts show their evolution, and which area is open, live in the URL: `evo=herramienta,areas.ventas,tabla`.
// Every evolution is a stacked area (pila.ts); the bell's is a surface in three dimensions that turns when dragged.
import { HISTORIA_JS } from './historia'
import { t } from './i18n'
import { capas } from './pila'
import { WEIGHTS } from './rubric'

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// The selector of one chart: always in its place; «Evolución» is off until the page finds at least two days on record.
export const evoSwitch = (id: string): string => {
  const w = t().portal.web

  return `<span class="switch evo-sw" role="group" aria-label="${esc(w.evoAria)}" data-evo="${id}"><button type="button" data-e="0" class="on">${esc(w.evoHoy)}</button><button type="button" data-e="1" aria-disabled="true" data-tip="${esc(w.evoFalta)}">${esc(w.evoTiempo)}</button></span>`
}

// Pressing a selector changes the drawing and nothing else (Tomás, 2026-12-30): what was there keeps its place, invisible, and the new drawing lies over
// it. So no box ever grows, shrinks or pushes a button. The one exception is the ranking's rows, which grow smoothly to hold their small charts.
export const EVO_CSS = `.viz{position:relative}.viz>.evo-sw{position:absolute;right:14px;bottom:14px;background:var(--paper);z-index:3}.adn .viz>.evo-sw{background:#15171A}.switch.evo-sw{flex-wrap:nowrap}.evo-sw button{padding:4px 11px;font-size:12.5px}.evo-sw button[aria-disabled=true]{opacity:.45;cursor:default}
.ev-box{position:relative}.evo{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;animation:ev-in 320ms cubic-bezier(.16,1,.30,1) both}@keyframes ev-in{from{opacity:0}}
.viz>.evo{inset:17% 4% 60px}.viz[data-evb=adn]>.evo{inset:26px 26px 64px}.viz .sp{transition:opacity 180ms}.viz.ev .sp,.viz[data-evb=adn].ev>.spot,.ev-box.ev>svg,.areas.ev .ar-list>details{visibility:hidden;opacity:0}.viz:has(.msc:hover)>.evo{opacity:0}
.tw-body .evo{padding:44px 8px 8px}.areas .ar-list{position:relative}.ar-list>.evo>.pl{position:sticky;top:96px;height:min(100%,600px);padding:52px 0 14px}
.areas.ev .ar-lg,.areas.ev .ar-tools,#gauss.ev .g-lg,#gauss.ev .g-paint{visibility:hidden}
.pl{position:relative;flex:1;min-height:0;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:clamp(12px,2vw,28px)}.pl>div{display:flex;flex-direction:column;min-height:0;min-width:0}
.pl-c{position:absolute;left:0;top:8px;z-index:2;display:flex;align-items:center;gap:10px;font-size:14px}.tw-body .pl-c{top:-36px}.pl-c .btn{padding:4px 12px;font-size:12.5px;background:var(--paper)}
.pl-g{position:relative;flex:1;min-height:0;border-bottom:1px solid var(--ink3);cursor:crosshair}.pl-g svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.pl-g path{vector-effect:non-scaling-stroke;stroke-linejoin:round}.pl-g path[data-dr]{cursor:pointer;transition:filter 180ms;outline:none}.pl-g path[data-dr]:hover,.pl-g path[data-dr]:focus-visible{filter:brightness(1.18)}
.pl-g .ls{fill:none;stroke:#F2F3F4;stroke-width:1.1;pointer-events:none}.pl-g .lt{fill:none;stroke:var(--ink);stroke-width:2;pointer-events:none}.pl-g .lr{fill:none;stroke:#E9D25B;stroke-width:2;stroke-dasharray:6 4;pointer-events:none}
.pl-d{position:absolute;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;background:#E5383B;box-shadow:0 0 0 2px var(--paper);pointer-events:none}.pl-v{position:absolute;right:0;transform:translateY(-100%);padding-bottom:9px;font-size:16px;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums;pointer-events:none}.pl-v{text-shadow:0 0 3px var(--paper),0 0 3px var(--paper),0 0 5px var(--paper)}.pl-v em{font-style:normal;color:#E9D25B;margin-right:12px}
.pl-b{position:absolute;right:0;width:62%;container-type:size;pointer-events:none}.pl-b span{position:absolute;right:12px;top:50%;max-width:calc(100% - 12px);transform:translateY(-50%);font-size:12.5px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--t);padding:1px 4px;border-radius:3px;background:var(--c)}@container (max-height:15px){.pl-b span{display:none}}
.pl-n{display:flex;justify-content:space-between;align-items:baseline;gap:2px 10px;margin-top:7px;font-size:15px;white-space:nowrap}.pl-n small{color:var(--ink3);font-size:12px;overflow:hidden;text-overflow:ellipsis}
.evl .cur,.pl-g .cur,.pl-g .sc{position:absolute;top:0;bottom:0;width:0;border-left:1px solid var(--ink);pointer-events:none}.evl .cur,.pl-g .cur{display:none}.evl:hover .cur,.pl-g:hover .cur{display:block}.pl-g .sc{border-left:1px dashed var(--ink3)}
.evl{position:relative;display:block;height:26px}.evl svg,#rank-table .evl svg{position:absolute;inset:0;width:100%;height:100%;margin:0;overflow:visible}.evl path{vector-effect:non-scaling-stroke}
.dl-u{color:#94B27E}.dl-d{color:#D67D5E}.dl-0{color:var(--ink3)}
#rank-table td.evc{padding:6px 7px}.evc .evl{margin-right:3px}.evc .evv{display:flex;justify-content:center;align-items:center;gap:5px;font-size:12.5px;margin-top:3px;font-variant-numeric:tabular-nums}.evc .evv svg{width:14px;height:14px;margin:0;vertical-align:0}.evc .evv em{font-style:normal;font-size:11.5px}
.evs{display:flex;height:8px;border-radius:4px;overflow:hidden;gap:2px;margin:9px 0}.evs i{display:block;height:100%;min-width:2px}
#rank-table.fijo table{table-layout:fixed}#rank-table.quieto tbody tr.row{animation:none;transition:none!important}#rank-table.abre .evl,#rank-table.abre .evs{animation:ev-abre 420ms cubic-bezier(.16,1,.30,1) both}#rank-table.cierra .evl,#rank-table.cierra .evs{animation:ev-abre 320ms cubic-bezier(.16,1,.30,1) reverse both}@keyframes ev-abre{from{height:0;margin-top:0;margin-bottom:0;opacity:0}}
.g3{cursor:grab;outline:none;touch-action:pan-y}.g3:active{cursor:grabbing}.g3:focus-visible .g3-h{stroke:var(--ink3)}
@media (max-width:720px){.pl-v{font-size:13.5px}.pl-n{font-size:13px}.pl-n small{display:none}.pl-b span{font-size:11px;right:6px}#rank-table td.evc{padding:5px 0}.evc .evs{margin:5px 1px}.evc .evv b{letter-spacing:-.02em}.evc .evv{flex-direction:column;gap:0;font-size:11px}.evc .evv em{font-size:11px}.evc .evl{height:18px}}`

// Runs inside the portal's script: it uses its esc, T, fm, placeTip, hideTip, NAMES, CATS, ARCH, DIMS, MINE and people.
export const EVO_JS = String.raw`${HISTORIA_JS}
  const capas = ${capas.toString()}
  const PESO = ${JSON.stringify(WEIGHTS)}
  // The charts in «Evolución»; the value is the area or category open in it ('' = all of them).
  const EVO = new Map(), EVO_IDS = ['herramienta', 'estructura', 'sistema', 'valor', 'adn', 'areas', 'tabla', 'equipo', 'campana']
  const evoOn = h => { const base = String(h).replace(/([?&])evo=[^&]*(&?)/, (m, a, b) => b ? a : ''); return EVO.size ? base + (base.indexOf('?') < 0 ? '?' : '&') + 'evo=' + EVO_IDS.filter(id => EVO.has(id)).map(id => id + (EVO.get(id) ? '.' + EVO.get(id) : '')).join(',') : base }
  const evoRead = h => { const m = /[?&]evo=([a-z0-9_.,]*)/.exec(String(h)); if (m) { EVO.clear(); m[1].split(',').forEach(x => { const [id, in_] = x.split('.'); if (EVO_IDS.indexOf(id) >= 0) EVO.set(id, in_ || '') }) } }
  // A history as the drawings read it: the days and one line per figure.
  const histOf = h => { if (!h || !h.d || h.d.length < 2) return null; const memo = {}; return { d: h.d, x: h.x || [], get: k => memo[k] || (memo[k] = serieDe(h, k)) } }
  const HM = new WeakMap(), histP = p => { const h = p && p.historia; if (!h) return null; if (!HM.has(h)) HM.set(h, histOf(h)); return HM.get(h) }
  // Several people as one: the mean of the last known figure of each one on each day.
  const ejeDe = hs => { const all = hs.length === 1 ? hs[0].d : Array.from(new Set([].concat.apply([], hs.map(h => h.d)))).sort(); if (hs.length === 1 || all.length <= 24) return all; const out = []; for (let i = 0; i < 24; i++) out.push(all[Math.round(i * (all.length - 1) / 23)]); return Array.from(new Set(out)) }
  const msOf = d => Date.parse(d + 'T12:00:00Z')
  const dfEvo = new Intl.DateTimeFormat(LOC, { day: 'numeric', month: 'short', timeZone: 'UTC' }), dfYear = new Intl.DateTimeFormat(LOC, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  const dayText = d => dfEvo.format(new Date(msOf(d))), dayLong = d => dfYear.format(new Date(msOf(d)))
  const some = s => s.some(v => v !== null), lastOf = s => { for (let i = s.length - 1; i >= 0; i--) if (s[i] !== null) return s[i]; return null }, firstOfS = s => { const v = s.find(x => x !== null); return v === undefined ? null : v }
  const LN = []
  // Where the pointer is on a chart over time: the nearest day, its line and its figures.
  document.addEventListener('mousemove', e => {
    const el = e.target && e.target.closest ? e.target.closest('[data-l]') : null; if (!el) return
    const L = LN[+el.dataset.l]; if (!L) return
    const r = el.getBoundingClientRect(), a = msOf(L.d[0]), z = msOf(L.d[L.d.length - 1]), at = a + Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))) * (z - a)
    let k = 0; L.d.forEach((x, i) => { if (Math.abs(msOf(x) - at) < Math.abs(msOf(L.d[k]) - at)) k = i })
    el.querySelector('.cur').style.left = ((msOf(L.d[k]) - a) / ((z - a) || 1) * 100) + '%'
    placeTip('<b class="tt">' + esc(dayLong(L.d[k])) + '</b><ul class="tb">' + L.tip(k).map(l => '<li>' + esc(l[0] ? l[0] + ': ' : '') + '<b>' + esc(l[1]) + '</b></li>').join('') + ((L.x || []).indexOf(L.d[k]) >= 0 ? '<li>' + esc(T('evoEscala')) + '</li>' : '') + '</ul>', el)
  })
  document.addEventListener('mouseout', e => { const el = e.target && e.target.closest ? e.target.closest('[data-l]') : null; if (el && !(e.relatedTarget && el.contains(e.relatedTarget))) hideTip() })
  // The change over the whole line.
  const delta = s => { const a = firstOfS(s), z = lastOf(s); return a === null || z === null || s.filter(v => v !== null).length < 2 ? null : Math.round((z - a) * 10) / 10 }
  const deltaHtml = v => v === null ? '<em class="dl-0">–</em>' : '<em class="' + (v > 0 ? 'dl-u' : v < 0 ? 'dl-d' : 'dl-0') + '">' + (v > 0 ? '+' : v < 0 ? '−' : '') + num1(Math.abs(v)) + '</em>'
  const REALC = '#E9D25B', NOWC = '#E6E8EA'
  const mezcla = (a, b, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('')
  // The parts of one color: from its dark to its light.
  const tono = (c, i, n) => { const f = n < 2 ? 0 : i / (n - 1) * 1.1 - .5; return f < 0 ? mezcla(c, '#101214', -f) : mezcla(c, '#FFFFFF', f) }
  // A copy with no real level per category or dimension reads today's.
  const cae = H => ({ d: H.d, x: H.x, raw: H.get, get: k => { const s = H.get(k); if (some(s)) return s; return /^[CM]:/.test(k) ? H.get(k.toLowerCase().slice(0, 2) + k.slice(2)) : k === 'r' ? H.get('n') : s } })
  const pct1 = v => Math.round(v) + ' %'
  const dimsOf = c => DIMS.filter(id => NAMES[id][1] === c)
  // 100x's copies carry the dimensions of the latest day only: a category opens where its dimensions were measured over time too.
  const cuantos = s => s.filter(v => v !== null).length, conDims = (h, c) => { const n = Math.max.apply(null, dimsOf(c).map(id => cuantos(h.get('m:' + id)))); return n > 1 && n * 2 >= cuantos(h.get('c:' + c)) }
  const META = () => (window.X100_AREAS && window.X100_AREAS.ids) || { a: [], s: [], o: '', e: '' }
  // What each chart stacks: { items: [{ id, n, c, dr }], panels: [{ n, S, fin: v => text, own: (S, day, band) => text, real }], crumb }.
  // The bands are today's level; the real level is one line over them (Tomás, 2026-12-30), where somebody's was measured.
  const nowReal = (gente, eje, keyN, keyR, items, topN, topR, op, own) => ({ items, fijo: keyN === 'm:', deReal: () => capas(gente, eje, items.map(x => keyR + x.id), Object.assign({ tope: topR }, op)),
    panels: [{ n: T('nowName'), S: capas(gente, eje, items.map(x => keyN + x.id), Object.assign({ tope: topN }, op)), fin: num1, own, real: gente.some(h => some(h.raw(topR))) ? capas(gente, eje, [topR], { tope: topR }).top : null }] })
  const ownRaw = (S, i, k) => num1(S.raw[i][k])
  const pilaCat = (g, eje, c) => { const ids = dimsOf(c); return nowReal(g, eje, 'm:', 'M:', ids.map((id, i) => ({ id, n: NAMES[id][0], c: tono(CATC[c], i, ids.length) })), 'c:' + c, 'C:' + c, { resta: 1 }, ownRaw) }
  const pilaScore = (g, eje, abre) => nowReal(g, eje, 'c:', 'C:', CAT_IDS.map(c => ({ id: c, n: (CATS[c] || [c])[0], c: CATC[c], dr: !!abre && abre(c) })), 'n', 'r', { pesos: CAT_IDS.map(c => PESO[c]) }, ownRaw)
  const pilaDims = (g, eje) => nowReal(g, eje, 'm:', 'M:', [].concat.apply([], CAT_IDS.map(c => dimsOf(c).map((id, i, l) => ({ id, n: NAMES[id][0], c: tono(CATC[c], i, l.length) })))), 'n', 'r', { resta: 1, pesos: [].concat.apply([], CAT_IDS.map(c => dimsOf(c).map((id, i, l) => PESO[c] / l.length))) }, ownRaw)
  const pilaAdn = (g, eje) => { const ids = Object.keys(ARCH), S = capas(g, eje, ids.map(id => 't:' + id), { tope: 100 }); return { items: ids.map(id => ({ id, n: ARCH[id][0], c: ARCH[id][2] })), panels: [{ n: T('evoAdn'), S, fin: pct1, own: (s, i, k) => pct1(s.v[i][k]) }] } }
  // Ocupación: a person's work is 100 %; of a team, each person is one, so the top is how many are measured. Expertise: the points of every area
  // added up (Tomás, 2026-12-30): it has no ceiling of 100 and grows as the person learns; inside an area, the points of its subareas.
  const pilaAreas = (g, eje, sub, team) => {
    const M = META(), area = M.a.find(a => a.id === sub), subs = area ? M.s.filter(s => s.area === sub) : []
    const items = area ? subs.map((s, i) => ({ id: s.id, n: s.name, c: tono(area.color, i, subs.length) })) : M.a.map(a => ({ id: a.id, n: a.name, c: a.color, dr: true }))
    const uno = team ? 1 : 100, occ = area ? { tope: uno, suma: team, grupo: M.a.map(a => 'o:' + a.id), cual: 'o:' + sub } : { tope: uno, suma: team }
    const O = capas(g, eje, items.map(x => (area ? 'O:' : 'o:') + x.id), occ), E = capas(g, eje, items.map(x => (area ? 'E:' : 'e:') + x.id), { tope: 'suma', suma: team })
    const gentes = (v, S, i) => num1(v) + ' ' + unit(Math.round(v * 10) / 10) + (area ? ' · ' + pct1(v / S.n[i] * 100) : '')
    return { items, fijo: !!area, crumb: area ? area.name : '', todas: T('evoTodas'), panels: [{ n: M.o, S: O, fin: team ? gentes : pct1, own: (S, i, k) => pct1(team ? S.v[i][k] / S.n[i] * 100 : S.v[i][k]) }, { n: M.e, S: E, fin: v => fm(T('evoPuntos'), { n: num1(Math.round(v)) }), own: (S, i, k) => num1(Math.round(S.v[i][k])) }] }
  }
  // Where each day falls and the outline of a band between two heights, in per cent of the drawing.
  const trazo = (d, S, hi) => {
    const a = msOf(d[0]), z = msOf(d[d.length - 1]), at = d.map((x, i) => i).filter(i => S.v[i] !== null), X = i => z === a ? 100 : (msOf(d[i]) - a) / (z - a) * 100, Y = v => 100 - v / (hi || 1) * 100
    const line = f => at.map((i, j) => (j ? 'L' : 'M') + X(i).toFixed(2) + ' ' + Y(f(i)).toFixed(2)).join('')
    const back = f => at.slice().reverse().map(i => 'L' + X(i).toFixed(2) + ' ' + Y(f(i)).toFixed(2)).join('')
    return { at, X, Y, line, back }
  }
  // Dark or light ink over a band, whichever reads better.
  const tinta = c => { const [r, g, b] = [1, 3, 5].map(i => Math.pow(parseInt(c.slice(i, i + 2), 16) / 255, 2.2)); return .2126 * r + .7152 * g + .0722 * b > .2 ? '#101214' : '#F2F3F4' }
  // One stacked area: the biggest band below, a light line between bands, each name inside its band, the total at its end and the real level as a line.
  const pilaPanel = (d, items, orden, p, x, cab) => {
    const hi = Math.max.apply(null, p.S.top.concat(p.real || [], 0).map(v => v || 0)), { at, X, Y, line, back } = trazo(d, p.S, hi), z = at[at.length - 1], uno = at.length === 1
    const pie = t => cab ? '' : '<div class="pl-n"><b>' + esc(p.n) + '</b><small>' + esc(t) + '</small></div>'
    if (!at.length) return '<div><div class="pl-g"></div>' + pie(T('evoNada')) + '</div>'
    const hasta = j => i => orden.slice(0, j).reduce((t, k) => t + p.S.v[i][k], 0)
    let svg = '', ls = '', nombres = ''
    orden.forEach((k, j) => {
      const it = items[k], dr = it.dr ? ' data-dr="' + it.id + '" tabindex="0" role="button" aria-label="' + esc(it.n) + '"' : '', c = ' fill="' + it.c + '" data-b="' + it.id + '"' + dr
      // One day on record is a column at its date, never a slope nobody measured.
      svg += uno ? '<path d="M' + (X(z) - 4).toFixed(2) + ' ' + Y(hasta(j)(z)).toFixed(2) + 'H' + X(z).toFixed(2) + 'V' + Y(hasta(j + 1)(z)).toFixed(2) + 'H' + (X(z) - 4).toFixed(2) + 'Z"' + c + '/>' : '<path d="' + line(hasta(j)) + back(hasta(j + 1)) + 'Z"' + c + '/>'
      if (j && !uno) ls += '<path class="ls" d="' + line(hasta(j)) + '"/>'
      if (!uno) nombres += '<div class="pl-b" style="top:' + Y(hasta(j + 1)(z)).toFixed(2) + '%;height:' + (p.S.v[z][k] / (hi || 1) * 100).toFixed(2) + '%;--c:' + it.c + ';--t:' + tinta(it.c) + '"><span>' + esc(it.n) + '</span></div>'
    })
    const a = msOf(d[0]), w = msOf(d[d.length - 1]) - a, marks = (x || []).filter(k => k > d[0] && k <= d[d.length - 1]).map(k => '<u class="sc" style="left:' + ((msOf(k) - a) / w * 100).toFixed(2) + '%"></u>').join('')
    const R = p.real && p.real[z] !== null && p.real[z] !== undefined ? p.real : null, rt = R ? esc(T('realName') + ' ' + num1(R[z])) : '', junto = R && Math.abs(R[z] - p.S.top[z]) / (hi || 1) < .1, y = Y(p.S.top[z]).toFixed(2), yr = R ? Y(Math.max(R[z], junto ? p.S.top[z] : 0)).toFixed(2) : 0
    LN.push({ d, x, tip: i => p.S.v[i] === null ? [['', '–']] : [[p.n, p.fin(p.S.top[i], p.S, i)]].concat(R && R[i] !== null ? [[T('realName'), num1(R[i])]] : [], orden.slice().reverse().filter(k => p.S.v[i][k] > 0).slice(0, 14).map(k => [items[k].n, p.own(p.S, i, k)])) })
    return '<div><div class="pl-g" data-l="' + (LN.length - 1) + '" role="group" aria-label="' + esc(p.n + ': ' + p.fin(p.S.top[at[0]], p.S, at[0]) + ' → ' + p.fin(p.S.top[z], p.S, z)) + '"><svg viewBox="0 0 100 100" preserveAspectRatio="none">' + svg + ls + (uno ? '' : '<path class="lt" d="' + line(i => p.S.top[i]) + '"/>' + (R ? '<path class="lr" d="' + trazo(d, { v: R }, hi).line(i => R[i]) + '"/>' : '')) + '</svg>' + nombres + marks +
      '<i class="pl-d" style="left:' + X(z).toFixed(2) + '%;top:' + y + '%"></i>' + (cab ? '' : R && !junto ? '<b class="pl-v" style="top:' + yr + '%"><em style="margin:0">' + rt + '</em></b><b class="pl-v" style="top:' + y + '%">' + esc(p.fin(p.S.top[z], p.S, z)) + '</b>' : '<b class="pl-v" style="top:' + (R ? yr : y) + '%">' + (R ? '<em>' + rt + '</em>' : '') + esc(p.fin(p.S.top[z], p.S, z)) + '</b>') + '<u class="cur"></u></div>' + pie(uno ? fm(T('evoDesde'), { d: dayText(d[z]) }) : dayText(d[at[0]]) + ' – ' + dayText(d[z])) + '</div>'
  }
  // The charts of one stack side by side: a click on a band opens what is inside. cab: the box already says its name and figures.
  const pilaHtml = (id, d, P, x, cab) => {
    if (!P.panels.some(p => p.S.v.filter(v => v !== null).length > 1)) return ''
    // The drawing starts on the first day with a figure, the same one for the charts side by side.
    const ini = Math.min.apply(null, P.panels.map(p => p.S.v.findIndex(v => v !== null)).filter(i => i >= 0)), corta = l => l.slice(ini)
    d = corta(d); P.panels.forEach(p => { p.S = { v: corta(p.S.v), top: corta(p.S.top), raw: corta(p.S.raw), n: corta(p.S.n) }; if (p.real) p.real = corta(p.real) })
    const fin = p => { for (let i = d.length - 1; i >= 0; i--) if (p.S.v[i] !== null) return i; return -1 }, ult = P.panels.map(fin)
    const peso = k => P.panels.reduce((t, p, j) => t || (ult[j] < 0 ? 0 : p.S.v[ult[j]][k]), 0), usados = P.items.map((it, k) => k).filter(k => P.panels.some(p => p.S.v.some(v => v !== null && v[k] > 0)))
    // The biggest below; the parts of one color keep their order, from dark to light.
    const orden = P.fijo ? usados : usados.sort((a, b) => peso(b) - peso(a))
    return '<div class="pl" data-pila="' + id + '">' + (P.crumb ? '<div class="pl-c"><button type="button" class="btn" data-dr="">' + esc(P.todas) + '</button><b>' + esc(P.crumb) + '</b></div>' : '') + P.panels.map(p => pilaPanel(d, P.items, orden, p, x, cab)).join('') + '</div>'
  }
  // Lays the new drawing over a box, whose own size never changes; '' takes it away.
  const encima = (box, html) => { const ev = box.querySelector(':scope>.evo'); if (ev) ev.remove(); if (html) { const n = document.createElement('div'); n.className = 'evo'; n.innerHTML = html; box.appendChild(n) } }
  // A chart with no history keeps its selector in place, with «Evolución» off: nothing appears later and pushes what is beside it.
  const setSw = (sw, has, on) => { sw.querySelectorAll('button').forEach(b => { const o = (b.dataset.e === '1') === on; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o ? 'true' : 'false'); if (b.dataset.e === '1') { b.setAttribute('aria-disabled', has ? 'false' : 'true'); if (has) b.removeAttribute('data-tip'); else b.dataset.tip = T('evoFalta') } }) }
  // One chart of a person: its frame, title, figures and legend stay; only the drawing changes.
  const paintViz = (box, H) => {
    const id = box.dataset.evb, sw = box.querySelector('.evo-sw'), g = H ? [cae(H)] : [], html = !H || (id !== 'adn' && !conDims(g[0], id)) ? '' : pilaHtml(id, H.d, id === 'adn' ? pilaAdn(g, H.d) : pilaCat(g, H.d, id), H.x, id !== 'adn'), on = html !== '' && EVO.has(id)
    if (sw) setSw(sw, html !== '', on)
    box.classList.toggle('ev', on); encima(box, on ? html : '')
  }
  // The business areas, over their rows: Ocupación and Expertise; a click on an area opens its subareas.
  const paintAreas = (sec, hs, team) => {
    const d = hs.length ? ejeDe(hs) : [], html = hs.some(H => META().a.some(a => some(H.get('o:' + a.id)))) && d.length > 1 ? pilaHtml('areas', d, pilaAreas(hs, d, EVO.get('areas') || '', team), hs.length === 1 ? hs[0].x : []) : '', on = html !== '' && EVO.has('areas')
    const sw = sec.querySelector('.evo-sw'), box = sec.querySelector('.ar-list'); if (sw) setSw(sw, html !== '', on)
    sec.classList.toggle('ev', on); if (box) encima(box, on ? html : '')
  }
  const paintPerson = (root, H) => { root.querySelectorAll('.viz[data-evb]').forEach(b => paintViz(b, H)); root.querySelectorAll('.areas:not(.team)').forEach(s => paintAreas(s, H ? [H] : [], false)) }
  const MEH = histOf(MINE.h)
  // The history keys behind a measure or a column: [figure, highest value].
  const evoKey = m => m === 'total' ? (by === 'real' ? 'r' : 'n') : m === 'real' ? 'r' : m === 'now' ? 'n' : m === 'impacto' ? 'i' : m.indexOf('cat:') === 0 ? (by === 'real' ? 'C:' : 'c:') + m.slice(4) : m.indexOf('dim:') === 0 ? (by === 'real' ? 'M:' : 'm:') + m.slice(4) : m.indexOf('fx:arquetipo:') === 0 ? 't:' + m.slice(13) : m.indexOf('fx:area:') === 0 ? (m.indexOf('/') < 0 ? 'o:' + m.slice(8) : 'O:' + m.slice(m.indexOf('/') + 1)) : null
  const serP = (p, k) => { const H = histP(p); if (!H || !k) return null; const s = cae(H).get(k); return some(s) ? s : null }
  const colKey = (p, k) => { if (k === 'ocupa' || k === 'conoce') { const b = areaTop(p, k === 'ocupa' ? 0 : 1); return b ? (k === 'ocupa' ? 'o:' : 'e:') + b[0] : null } return k === 'adn' ? 'a' : evoKey(k) }
  // One scale per column, from zero: the areas compare between people.
  const scaleOf = (k, ps) => { let hi = 0; ps.forEach(p => { const s = k === 'adn' ? null : serP(p, colKey(p, k)); if (s) s.forEach(v => { if (v !== null) hi = Math.max(hi, v) }) }); return (hi || 1) * 1.04 }
  // What a column's figure is made of: the score, of its categories; a category, of its dimensions; anything else, one band.
  const cellPila = (H, k, key, color) => {
    const g = [cae(H)], cat = k.indexOf('cat:') === 0 ? k.slice(4) : '', real = /^[rC]/.test(key), P = key === 'n' || (key === 'r' && CAT_IDS.some(c => some(H.get('C:' + c)))) ? pilaScore(g, H.d) : cat && conDims(g[0], cat) ? pilaCat(g, H.d, cat) : null
    if (P) return { items: P.items, S: real ? P.deReal() : P.panels[0].S }
    return { items: [{ n: '', c: color }], S: capas(g, H.d, [key], { tope: key }) }
  }
  const adnOfKey = n => { const o = Object.keys(ARCH), a = Math.floor(n / o.length), b = n % o.length; return [o[a], o[b]].filter((id, i) => ARCH[id] && (i === 0 || b !== a)) }
  const pairName = ids => ids.length > 1 ? (PAIRS[ids[0] + '+' + ids[1]] || ids.map(id => ARCH[id][0]).join(' + ')) : ids.length ? ARCH[ids[0]][0] : ''
  // The table's cell over time; null: this column or this person has no history, and the cell stays as it is.
  const evoCell = (p, k, sc) => {
    const H = histP(p), s = serP(p, colKey(p, k)); if (!s || s.filter(v => v !== null).length < 2) return null
    if (k === 'adn') {
      const runs = []; s.forEach((v, i) => { if (v === null) return; const l = runs[runs.length - 1]; if (l && l.v === v) l.z = i; else runs.push({ v, a: i, z: i }) })
      const a = msOf(H.d[runs[0].a]), z = msOf(H.d[H.d.length - 1])
      return '<td class="c evc"><span class="evs">' + runs.map((r, i) => { const ids = adnOfKey(r.v), to = i + 1 < runs.length ? msOf(H.d[runs[i + 1].a]) : z, two = ids.map(id => ARCH[id][2]); return '<i style="flex:' + Math.max(.02, (to - msOf(H.d[r.a])) / ((z - a) || 1)).toFixed(3) + ';background:linear-gradient(90deg,' + two[0] + ' 50%,' + (two[1] || two[0]) + ' 50%)" data-tip="' + esc(pairName(ids) + NL + dayText(H.d[r.a]) + ' – ' + dayText(H.d[i + 1 < runs.length ? runs[i + 1].a : H.d.length - 1])) + '"></i>' }).join('') + '</span><span class="evv">' + adnIds(p).map(id => ARCH[id][3]).join('') + '</span></td>'
    }
    const ar = k === 'ocupa' || k === 'conoce' ? areaTop(p, k === 'ocupa' ? 0 : 1) : null, icon = ar ? AIC[ar[0]][1] : '', name = ar ? AIC[ar[0]][0] : colBy[k].label
    const c = k === 'real' ? REALC : ar && AREA_BY[ar[0]] ? AREA_BY[ar[0]].color : k.indexOf('cat:') === 0 ? CATC[k.slice(4)] : NOWC, v = lastOf(s)
    const C = cellPila(H, k, colKey(p, k), c), Z = trazo(H.d, C.S, sc), hasta = j => i => C.S.v[i].slice(0, j).reduce((t, x) => t + x, 0)
    LN.push({ d: H.d, x: H.x, tip: i => [[name, num1(s[i])]].concat(C.items.length > 1 && C.S.v[i] ? C.items.map((it, j) => [it.n, num1(C.S.raw[i][j])]) : []) })
    return '<td class="c evc"><span class="evl" data-l="' + (LN.length - 1) + '" role="img" aria-label="' + esc(name + ': ' + num1(firstOfS(s)) + ' → ' + num1(v)) + '"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + (Z.at.length ? C.items.map((it, j) => '<path d="' + Z.line(hasta(j)) + Z.back(hasta(j + 1)) + 'Z" fill="' + it.c + '"/>').join('') + '<path d="' + Z.line(hasta(C.items.length)) + '" fill="none" stroke="#E6E8EA" stroke-width="1"/>' : '') + '</svg><u class="cur"></u></span>' + '<span class="evv">' + icon + '<b>' + (k.indexOf('dim:') === 0 ? num1(v) : Math.round(v)) + '</b>' + deltaHtml(delta(s)) + '</span></td>'
  }
  // The team's web over time: the same axes as bands. Lit people: only theirs.
  const evoTeam = (idx, mode) => {
    const lit = idx.filter(k => picked.has(k) && histP(people[k])), hs = (lit.length ? lit : idx).map(k => histP(people[k])).filter(Boolean); if (!hs.length) return ''
    const d = ejeDe(hs), g = hs.map(cae), abierta = EVO.get('equipo') || ''; if (d.length < 2) return ''
    const abre = c => g.some(h => conDims(h, c)), P = mode === 'cat' ? (CATS[abierta] && abre(abierta) ? Object.assign(pilaCat(g, d, abierta), { crumb: CATS[abierta][0], todas: T('evoTodasCat') }) : pilaScore(g, d, abre)) : mode === 'dim' ? (CAT_IDS.some(abre) ? pilaDims(g, d) : null) : mode === 'arch' ? pilaAdn(g, d) : pilaAreas(g, d, abierta, true)
    const html = P ? pilaHtml('equipo', d, P, []) : ''; return html
  }
  // The bell over time, in three dimensions: across, the figure; in depth, the days, today in front; in height, the people. Dragging (or the arrow
  // keys) turns it. The same normal curve as the bell of today, one per day, joined into a surface; in «Barras», the people counted.
  const GIRO = { y: -.6, p: .52 }, G3 = []
  const campana3d = (scoped, key, hi, o) => {
    const ps = scoped.filter(x => histP(x.p)).map(x => ({ h: histP(x.p), s: serP(x.p, key) })).filter(x => x.s); if (ps.length < 3) return ''
    const C = ejeDe(ps.map(x => x.h)).map(x => { const l = ps.map(y => enDia(y.h.d, y.s, x)).filter(v => v !== null), m = l.reduce((a, b) => a + b, 0) / l.length; return l.length < 3 ? null : { x, l, n: l.length, m, s: Math.max(Math.sqrt(l.reduce((a, b) => a + (b - m) * (b - m), 0) / l.length), hi * .02) } }).filter(Boolean)
    if (C.length < 2) return ''
    G3.push({ C, hi, o, bars: gview === 'bars' }); return '<g class="g3" data-g="' + (G3.length - 1) + '" tabindex="0" role="img" aria-label="' + esc((o.title ? o.title + ' · ' : '') + T('mean') + ' ' + num1(C[0].m) + ' → ' + num1(C[C.length - 1].m)) + '">' + pinta3d(G3[G3.length - 1]) + '</g>'
  }
  const pinta3d = B => {
    const { C, hi, o, bars } = B, nb = hi === 5 ? 10 : 12, bw = hi / nb, a = msOf(C[0].x), span = msOf(C[C.length - 1].x) - a, cy_ = Math.cos(GIRO.y), sy_ = Math.sin(GIRO.y), cp = Math.cos(GIRO.p), sp = Math.sin(GIRO.p)
    const S = Math.min(o.w / 4.3, o.h / 2.9), ox = o.x0 + o.w / 2, oy = o.y0 + o.h * .6
    // (figure 0-1, day 0-1, height 0-1) → the screen and how near it is.
    const P = (v, t, h) => { const x = (v * 2 - 1) * 1.3, z = (t * 2 - 1) * 1.05, x1 = x * cy_ + z * sy_, z1 = z * cy_ - x * sy_, y1 = h * 1.12, dp = z1 * cp + y1 * sp, f = 1 / (1 - dp * .1); return [ox + x1 * f * S, oy - (y1 * cp - z1 * sp) * f * S, dp] }
    const xy = q => q[0].toFixed(1) + ' ' + q[1].toFixed(1), pdf = (c, v) => c.n * bw * Math.exp(-((v - c.m) * (v - c.m)) / (2 * c.s * c.s)) / (c.s * Math.sqrt(2 * Math.PI))
    const tx = (q, s, an, c, w) => '<text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 4).toFixed(1) + '" text-anchor="' + an + '" font-size="13" fill="' + (c || '#84888E') + '"' + (w ? ' font-weight="600" stroke="#0E0F11" stroke-width="5" paint-order="stroke" stroke-linejoin="round"' : '') + ' font-family="' + SVG_FONT + '" pointer-events="none">' + esc(s) + '</text>'
    const T01 = c => (msOf(c.x) - a) / (span || 1), lado = GIRO.y <= 0 ? 1 : 0
    let g = '<rect class="g3-h" x="' + (o.x0 + 4) + '" y="' + (o.y0 + 4) + '" width="' + (o.w - 8) + '" height="' + (o.h - 8) + '" fill="transparent" stroke="transparent" rx="8"/>' + (o.title ? '<text x="' + (o.x0 + 16) + '" y="' + (o.y0 + 28) + '" font-size="17" fill="#A9ADB1" font-family="' + SVG_FONT + '">' + esc(o.title) + '</text>' : '')
    // The floor: the figure in front, the days on the side that is nearer.
    for (let v = 0; v <= hi; v += hi === 5 ? 1 : 20) g += '<path d="M' + xy(P(v / hi, 0, 0)) + 'L' + xy(P(v / hi, 1, 0)) + '" stroke="#2C3035"/>' + tx(P(v / hi, 1.09, 0), String(v), 'middle')
    const paso = Math.max(1, Math.ceil((C.length - 1) / (o.w < 300 ? 2 : 5))), fechas = C.filter((c, i) => i === C.length - 1 || (i % paso === 0 && 1 - T01(c) > .1))
    fechas.forEach(c => { g += '<path d="M' + xy(P(0, T01(c), 0)) + 'L' + xy(P(1, T01(c), 0)) + '" stroke="#2C3035"/>' + tx(P(lado ? 1.05 : -.05, T01(c), 0), dayText(c.x), lado ? 'start' : 'end') })
    const caras = [], cara = (pts, c, j, extra) => { caras.push({ z: pts.reduce((t, p) => t + p[2], 0) / pts.length, s: '<path d="M' + pts.map(xy).join('L') + 'Z" fill="' + c + '" data-q="' + j + '" ' + (extra || '') + '/>' }) }
    let pico = 0
    const post = m => { const e = lado ? 0 : 1; for (const f of [.5, 1]) { const n = Math.max(1, Math.round(m * f)), h = n / m; if (h > 1.02) continue; g += '<path d="M' + xy(P(e, 0, h)) + 'L' + xy(P(1 - e, 0, h)) + '" stroke="#24272A"/>' + tx(P(lado ? -.04 : 1.04, 0, h), n + ' ' + unit(n), lado ? 'end' : 'start') } }
    if (bars) {
      const D = C.length <= 9 ? C : Array.from(new Set(Array.from({ length: 9 }, (_, i) => C[Math.round(i * (C.length - 1) / 8)]))), H = D.map(c => { const k = Array(nb).fill(0); c.l.forEach(v => { k[Math.min(nb - 1, Math.max(0, Math.floor(v / bw)))]++ }); return k })
      pico = Math.max.apply(null, [].concat.apply([], H)); post(pico)
      const g2 = .36 / D.length, cajas = []
      D.forEach((c, j) => H[j].forEach((n, i) => { if (!n) return; const t = g2 + T01(c) * (1 - 2 * g2); cajas.push({ z: P((i + .5) / nb, t, 0)[2], n, j: C.indexOf(c), v0: (i + .1) / nb, v1: (i + .9) / nb, t0: t - g2, t1: t + g2, h: n / pico }) }))
      cajas.sort((p, q) => p.z - q.z).forEach(b => { const col = mezcla('#3C5688', '#A9C3F2', b.h), v = lado ? b.v1 : b.v0; caras.push({ z: b.z, s: [[[P(v, b.t0, 0), P(v, b.t1, 0), P(v, b.t1, b.h), P(v, b.t0, b.h)], mezcla(col, '#101214', .45)], [[P(b.v0, b.t1, 0), P(b.v1, b.t1, 0), P(b.v1, b.t1, b.h), P(b.v0, b.t1, b.h)], mezcla(col, '#101214', .2)], [[P(b.v0, b.t0, b.h), P(b.v1, b.t0, b.h), P(b.v1, b.t1, b.h), P(b.v0, b.t1, b.h)], col]].map(f => '<path d="M' + f[0].map(xy).join('L') + 'Z" fill="' + f[1] + '" data-q="' + b.j + '"/>').join('') }) })
    } else {
      // Days between two on record are drawn between both, so the depth keeps the true distance in time.
      const nz = o.w > 700 ? 26 : 14, nx = o.w > 700 ? 48 : 28, en = t => { const m = a + t * span; let i = 0; while (i < C.length - 2 && msOf(C[i + 1].x) < m) i++; const p = C[i], q = C[i + 1], f = Math.max(0, Math.min(1, (m - msOf(p.x)) / ((msOf(q.x) - msOf(p.x)) || 1))), k = r => p[r] * (1 - f) + q[r] * f; return { n: k('n'), m: k('m'), s: k('s'), j: f < .5 ? i : i + 1 } }
      const L = Array.from({ length: nz + 1 }, (_, j) => en(j / nz)); pico = Math.max.apply(null, L.map(c => pdf(c, Math.max(0, Math.min(hi, c.m))))); post(pico)
      const h = L.map(c => Array.from({ length: nx + 1 }, (_, i) => pdf(c, hi * i / nx) / pico))
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const m = (h[j][i] + h[j][i + 1] + h[j + 1][i] + h[j + 1][i + 1]) / 4, luz = Math.max(-.3, Math.min(.3, (h[j][i + 1] - h[j][i]) * nx * .06)); if (m < .004) continue; const col = mezcla('#22345A', '#A9C3F2', Math.pow(m, .8)); cara([P(i / nx, j / nz, h[j][i]), P((i + 1) / nx, j / nz, h[j][i + 1]), P((i + 1) / nx, (j + 1) / nz, h[j + 1][i + 1]), P(i / nx, (j + 1) / nz, h[j + 1][i])], luz < 0 ? mezcla(col, '#101214', -luz) : mezcla(col, '#FFFFFF', luz * .5), L[j].j, 'stroke="#15203A" stroke-width=".5" stroke-opacity=".55"') }
      // The mean of each day, along the crest; what is in front of it hides it, as with the rest of the surface.
      for (let j = 0; j < nz; j++) { const p = P(L[j].m / hi, j / nz, pdf(L[j], L[j].m) / pico + .006), q = P(L[j + 1].m / hi, (j + 1) / nz, pdf(L[j + 1], L[j + 1].m) / pico + .006); caras.push({ z: (p[2] + q[2]) / 2 + .05, s: '<path d="M' + xy(p) + 'L' + xy(q) + '" stroke="#E9D25B" stroke-width="2.4" stroke-linecap="round" pointer-events="none"/>' }) }
    }
    g += caras.sort((p, q) => p.z - q.z).map(c => c.s).join('')
    const Z = C[C.length - 1]
    if (!bars) {
      // Today, in front: its curve closed down to the floor; and the mean of each day, along the crest.
      const curva = Array.from({ length: 81 }, (_, i) => P(i / 80, 1, pdf(Z, hi * i / 80) / pico))
      g += '<path d="M' + xy(P(0, 1, 0)) + 'L' + curva.map(xy).join('L') + 'L' + xy(P(1, 1, 0)) + 'Z" fill="#2B4170" fill-opacity=".96" stroke="none" data-q="' + (C.length - 1) + '"/><path d="M' + curva.map(xy).join('L') + '" fill="none" stroke="#E6E8EA" stroke-width="2" pointer-events="none"/>'
      const q = P(Z.m / hi, 1, pdf(Z, Z.m) / pico); g += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="5" fill="#E5383B" stroke="#0E0F11" stroke-width="2" pointer-events="none"/><path d="M' + xy(q) + 'L' + xy(P(Z.m / hi, 1, 0)) + '" stroke="#E6E8EA" stroke-dasharray="4 4" stroke-opacity=".6" pointer-events="none"/>' + tx([q[0], q[1] - 20], T('mean') + ' ' + num1(Z.m), 'middle', '#FFFFFF', true)
    }
    return g + '<path class="g3-c" fill="none" stroke="#FFFFFF" stroke-width="2" pointer-events="none"/>' + (B.curva = bars ? null : j => { const c = C[j], t = T01(c); return 'M' + Array.from({ length: 61 }, (_, i) => xy(P(i / 60, t, pdf(c, hi * i / 60) / pico))).join('L') }, '')
  }
  document.addEventListener('mousemove', e => {
    const f = e.target && e.target.closest ? e.target.closest('.g3 [data-q]') : null; if (!f || gira) return
    const el = f.closest('.g3'), B = G3[+el.dataset.g], j = +f.dataset.q, c = B && B.C[j]; if (!c) return
    if (B.curva) el.querySelector('.g3-c').setAttribute('d', B.curva(j))
    placeTip('<b class="tt">' + esc(dayLong(c.x)) + '</b><ul class="tb"><li>' + c.n + ' ' + esc(unit(c.n)) + '</li><li>' + esc(T('mean')) + ': <b>' + num1(c.m) + '</b></li><li>±1σ: <b>' + num1(Math.max(0, c.m - c.s)) + ' – ' + num1(Math.min(B.hi, c.m + c.s)) + '</b></li></ul>', f)
  })
  document.addEventListener('mouseout', e => { const el = e.target && e.target.closest ? e.target.closest('.g3') : null; if (el && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.g3 [data-q]'))) { hideTip(); const c = el.querySelector('.g3-c'); if (c) c.removeAttribute('d') } })
  let gira = null, giraRaf = 0
  const otraVez = () => { giraRaf = 0; document.querySelectorAll('.g3').forEach(el => { el.innerHTML = pinta3d(G3[+el.dataset.g]) }) }
  const vuelta = (dx, dy) => { GIRO.y = Math.max(-1.2, Math.min(1.2, GIRO.y + dx)); GIRO.p = Math.max(.12, Math.min(1.1, GIRO.p + dy)); if (!giraRaf) giraRaf = requestAnimationFrame(otraVez) }
  document.addEventListener('pointerdown', e => { if (e.button === 0 && e.target && e.target.closest && e.target.closest('.g3')) { gira = [e.clientX, e.clientY]; hideTip(); if (e.pointerType === 'mouse') e.preventDefault() } })
  document.addEventListener('pointermove', e => { if (!gira) return; vuelta((e.clientX - gira[0]) * .008, e.pointerType === 'mouse' ? (e.clientY - gira[1]) * .006 : 0); gira = [e.clientX, e.clientY] })
  ;['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { gira = null }))
  document.addEventListener('keydown', e => { const d = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, -.08], ArrowDown: [0, .08] }[e.key]; if (d && e.target && e.target.closest && e.target.closest('.g3')) { e.preventDefault(); vuelta(d[0], d[1]) } })
  const guardaEvo = id => { const h = location.hash, mine = document.getElementById('pane-rank') === null || document.getElementById('pane-rank').hidden; history.replaceState(null, '', evoOn(mine ? '#mi-nivel' : h || '#ranking')); hideTip(); paintEvo(id) }
  // Opens what is inside a band, or goes back to all of them.
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-dr]') : null, box = b && b.closest('[data-pila]'); if (!box) return
    EVO.set(box.dataset.pila, b.dataset.dr); guardaEvo(box.dataset.pila)
  })
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.matches('path[data-dr]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })) } })
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('.evo-sw button') : null; if (!b || b.getAttribute('aria-disabled') === 'true') return
    e.preventDefault(); const id = b.parentNode.dataset.evo
    if (b.dataset.e === '1') EVO.set(id, ''); else EVO.delete(id)
    guardaEvo(id)
  })
`
