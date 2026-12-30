// 0.12 (Tomás, 2026-12-30): every chart of the portal has two views in the same place: «Actual» (as always) and «Evolución» (the same figures over
// time, from the first day on record). This is the page's script and styles for the second one; the figures come from historia.ts.
// Which charts show their evolution lives in the URL: `evo=herramienta,areas,tabla`.
import { HISTORIA_JS } from './historia'
import { t } from './i18n'

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// The selector of one chart. Hidden until the page finds at least two days on record.
export const evoSwitch = (id: string): string => {
  const w = t().portal.web

  return `<span class="switch evo-sw" role="group" aria-label="${esc(w.evoAria)}" data-evo="${id}" hidden><button type="button" data-e="0" class="on">${esc(w.evoHoy)}</button><button type="button" data-e="1">${esc(w.evoTiempo)}</button></span>`
}

export const EVO_CSS = `.viz{position:relative}.viz>.evo-sw{position:absolute;right:14px;bottom:14px;background:var(--paper);z-index:2}.adn .viz>.evo-sw{background:#15171A}.switch.evo-sw{flex-wrap:nowrap}.evo-sw button{padding:4px 11px;font-size:12.5px}
.viz.ev>.spot{display:none}.evo{border:1px solid var(--hair);padding:20px 20px 58px;display:flex;flex-direction:column;justify-content:space-between;gap:2px}
.evo-t{color:var(--ink3);font-size:12px;letter-spacing:.06em;margin-bottom:8px}.evo-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr));gap:0 48px}
.evo-r{display:grid;grid-template-columns:minmax(96px,170px) minmax(0,1fr) 38px 42px;gap:12px;align-items:center;min-height:36px;border-top:1px solid var(--hair);font-size:13px}.evo-r.hd{border-top:0;min-height:20px;color:var(--ink3);font-size:11.5px}.evo-r.all{font-weight:560}
.evo-r .en{color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.evo-r.all .en{color:var(--ink)}.evo-r>b,.evo-r>em{font-variant-numeric:tabular-nums;text-align:right;font-style:normal;font-weight:inherit}.evo-r .dx{display:flex;justify-content:space-between}
.evo-r .evl{height:28px}.evl{position:relative;display:block;height:22px}.evl svg,#rank-table .evl svg{position:absolute;inset:0;width:100%;height:100%;margin:0;overflow:visible}.evl path{fill:none;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}
.evl .pt{position:absolute;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;box-shadow:0 0 0 2px var(--paper);pointer-events:none}.evl .cur,.evl .sc{position:absolute;top:0;bottom:0;width:0;border-left:1px solid var(--ink3);pointer-events:none}.evl .cur{display:none}.evl:hover .cur{display:block}.evl .sc{border-left-style:dashed;opacity:.6}
.dl-u{color:#94B27E}.dl-d{color:#D67D5E}.dl-0{color:var(--ink3)}
.evo-lg{display:flex;gap:18px;flex-wrap:wrap;color:var(--ink2);font-size:12px;margin:0 0 6px}.evo-lg i{display:inline-block;width:18px;height:0;border-top:2px solid var(--c);margin-right:6px;vertical-align:middle}.evo-lg i.ds{border-top-style:dashed}
#rank-table td.evc{padding:6px 7px}.evc .evl{margin-right:3px}.evc .evv{display:flex;justify-content:center;align-items:center;gap:5px;font-size:12.5px;margin-top:3px;font-variant-numeric:tabular-nums}.evc .evv svg{width:14px;height:14px;margin:0;vertical-align:0}.evc .evv em{font-style:normal;font-size:11.5px}
.evs{display:flex;height:8px;border-radius:4px;overflow:hidden;gap:2px;margin:7px 0}.evs i{display:block;height:100%;min-width:2px}
.areas.ev .ar-bar,.areas.ev .ar-dist{display:none}.ar-ev:not(.ar-evh){display:grid;grid-template-columns:minmax(0,1fr) 40px;gap:14px;align-items:center;min-width:0}.ar-ev .evl{height:34px}.ar-sub .ar-ev .evl{height:24px}.ar-evh.ar-sub{grid-template-columns:minmax(0,260px) minmax(0,1fr) 104px 16px;padding:8px 0 0}.team .ar-evh.ar-sub{grid-template-columns:minmax(0,260px) minmax(0,1fr) 104px 92px 16px}.ar-ev em{font-style:normal;font-size:12px;text-align:right;font-variant-numeric:tabular-nums}.ar-sp{color:var(--ink3);font-size:12px;display:flex;justify-content:space-between;padding-right:54px}
.ar-ctl .evo-sw{margin-left:auto}@media (max-width:720px){.evo{padding:14px 10px 54px}.evo-r{grid-template-columns:92px minmax(0,1fr) 30px 34px;gap:8px;font-size:12px}#rank-table td.evc{padding:5px 0}.evc .evs{margin:5px 1px}.evc .evv b{letter-spacing:-.02em}.evc .evv{flex-direction:column;gap:0;font-size:11px}.evc .evv em{font-size:10px}.evc .evl{height:16px}.ar-evh.ar-sub,.team .ar-evh.ar-sub{grid-template-columns:minmax(0,1fr)}.ar-evh>span:first-child{display:none}.ar-row summary .ar-ev,.ar-sub .ar-ev{grid-column:1/-1;grid-row:2}}`

// Runs inside the portal's script: it uses its esc, T, fm, placeTip, hideTip, NAMES, CATS, ARCH, DIMS, MINE and people.
export const EVO_JS = String.raw`${HISTORIA_JS}
  const EVO = new Set(), EVO_IDS = ['herramienta', 'estructura', 'sistema', 'valor', 'adn', 'areas', 'tabla', 'equipo', 'campana']
  const evoOn = h => { const base = String(h).replace(/([?&])evo=[^&]*(&?)/, (m, a, b) => b ? a : ''); return EVO.size ? base + (base.indexOf('?') < 0 ? '?' : '&') + 'evo=' + EVO_IDS.filter(id => EVO.has(id)).join(',') : base }
  const evoRead = h => { const m = /[?&]evo=([a-z,]*)/.exec(String(h)); if (m) { EVO.clear(); m[1].split(',').forEach(id => { if (EVO_IDS.indexOf(id) >= 0) EVO.add(id) }) } }
  // A history as the drawings read it: the days and one line per figure.
  const histOf = h => { if (!h || !h.d || h.d.length < 2) return null; const memo = {}; return { d: h.d, x: h.x || [], get: k => memo[k] || (memo[k] = serieDe(h, k)) } }
  const HM = new WeakMap(), histP = p => { const h = p && p.historia; if (!h) return null; if (!HM.has(h)) HM.set(h, histOf(h)); return HM.get(h) }
  // Several people as one: the mean of the last known figure of each one on each day.
  const ejeDe = hs => { const all = Array.from(new Set([].concat.apply([], hs.map(h => h.d)))).sort(); if (all.length <= 24) return all; const out = []; for (let i = 0; i < 24; i++) out.push(all[Math.round(i * (all.length - 1) / 23)]); return Array.from(new Set(out)) }
  const histMean = hs => { if (!hs.length) return null; const d = ejeDe(hs), memo = {}; if (d.length < 2) return null; return { d, x: [], get: k => memo[k] || (memo[k] = d.map(x => { const v = hs.map(h => enDia(h.d, h.get(k), x)).filter(y => y !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null })) } }
  const msOf = d => Date.parse(d + 'T12:00:00Z')
  const dfEvo = new Intl.DateTimeFormat(LOC, { day: 'numeric', month: 'short', timeZone: 'UTC' }), dfYear = new Intl.DateTimeFormat(LOC, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  const dayText = d => dfEvo.format(new Date(msOf(d))), dayLong = d => dfYear.format(new Date(msOf(d)))
  const some = s => s.some(v => v !== null), lastOf = s => { for (let i = s.length - 1; i >= 0; i--) if (s[i] !== null) return s[i]; return null }, firstOfS = s => { const v = s.find(x => x !== null); return v === undefined ? null : v }
  const LN = []
  // One small chart: lines = [{ v: series, c: color, n: name, ds: dashed }]. Straight segments, a gap where there is no figure.
  const evoLine = (d, lines, lo, hi, x) => {
    const a = msOf(d[0]), z = msOf(d[d.length - 1]), X = k => z === a ? 100 : (msOf(d[k]) - a) / (z - a) * 100, Y = v => 100 - (Math.max(lo, Math.min(hi, v)) - lo) / ((hi - lo) || 1) * 100
    let svg = '', pts = ''
    lines.forEach(l => {
      let p = '', pen = false, at = -1
      l.v.forEach((v, i) => { if (v === null) return; p += (pen ? 'L' : 'M') + X(i).toFixed(2) + ' ' + Y(v).toFixed(2); pen = true; at = i })
      if (at < 0) return
      svg += '<path d="' + p + '" stroke="' + l.c + '"' + (l.ds ? ' stroke-dasharray="4 3"' : '') + '/>'
      pts += '<i class="pt" style="left:' + X(at).toFixed(2) + '%;top:' + Y(l.v[at]).toFixed(2) + '%;background:' + l.c + '"></i>'
    })
    const marks = (x || []).filter(k => k > d[0] && k <= d[d.length - 1]).map(k => '<u class="sc" style="left:' + ((msOf(k) - a) / (z - a) * 100).toFixed(2) + '%"></u>').join('')
    const m = lines[0], say = m && some(m.v) ? (m.n ? m.n + ': ' : '') + num1(firstOfS(m.v)) + ' → ' + num1(lastOf(m.v)) : ''
    LN.push({ d, lines, x: x || [] })
    return '<span class="evl" data-l="' + (LN.length - 1) + '" role="img" aria-label="' + esc(say) + '"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + svg + '</svg>' + marks + pts + '<u class="cur"></u></span>'
  }
  document.addEventListener('mousemove', e => {
    const el = e.target && e.target.closest ? e.target.closest('.evl') : null; if (!el) return
    const L = LN[+el.dataset.l]; if (!L) return
    const r = el.getBoundingClientRect(), a = msOf(L.d[0]), z = msOf(L.d[L.d.length - 1]), at = a + Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))) * (z - a)
    let k = 0; L.d.forEach((x, i) => { if (Math.abs(msOf(x) - at) < Math.abs(msOf(L.d[k]) - at)) k = i })
    el.querySelector('.cur').style.left = ((msOf(L.d[k]) - a) / ((z - a) || 1) * 100) + '%'
    placeTip('<b class="tt">' + esc(dayLong(L.d[k])) + '</b><ul class="tb">' + L.lines.filter(l => l.n !== undefined).map(l => '<li>' + esc(l.n ? l.n + ': ' : '') + '<b>' + num1(l.v[k]) + '</b></li>').join('') + (L.x.indexOf(L.d[k]) >= 0 ? '<li>' + esc(T('evoEscala')) + '</li>' : '') + '</ul>', el)
  })
  document.addEventListener('mouseout', e => { const el = e.target && e.target.closest ? e.target.closest('.evl') : null; if (el && !(e.relatedTarget && el.contains(e.relatedTarget))) hideTip() })
  // The change over the whole line.
  const delta = s => { const a = firstOfS(s), z = lastOf(s); return a === null || z === null || s.filter(v => v !== null).length < 2 ? null : Math.round((z - a) * 10) / 10 }
  const deltaHtml = v => v === null ? '<em class="dl-0">–</em>' : '<em class="' + (v > 0 ? 'dl-u' : v < 0 ? 'dl-d' : 'dl-0') + '">' + (v > 0 ? '+' : v < 0 ? '−' : '') + num1(Math.abs(v)) + '</em>'
  // One scale for all the lines of a chart, from its own lowest to its own highest figure: a change of three points is seen, and rows compare.
  const rango = (series, min) => { let lo = Infinity, hi = -Infinity; series.forEach(s => s.forEach(v => { if (v !== null) { lo = Math.min(lo, v); hi = Math.max(hi, v) } })); if (lo > hi) return [0, 1]; const m = Math.max((hi - lo) * .08, min); return [lo - m, hi + m] }
  const evoHead = d => '<div class="evo-r hd"><span></span><span class="dx"><span>' + esc(dayText(d[0])) + '</span><span>' + esc(dayText(d[d.length - 1])) + '</span></span><b>' + esc(T('evoHoyCol')) + '</b><em>' + esc(T('evoCambio')) + '</em></div>'
  const evoRow = (H, name, lines, lo, hi, cls) => '<div class="evo-r ' + (cls || '') + '"><span class="en" title="' + esc(name) + '">' + esc(name) + '</span>' + evoLine(H.d, lines, lo, hi, H.x) + '<b>' + num1(lastOf(lines[0].v)) + '</b>' + deltaHtml(delta(lines[0].v)) + '</div>'
  const NOWC = '#E6E8EA', REALC = '#E9D25B'
  const pairLines = (H, a, b) => { const r = H.get(b); return [{ v: H.get(a), c: NOWC, n: T('nowName') }].concat(some(r) ? [{ v: r, c: REALC, n: T('realName'), ds: true }] : []) }
  const evoLegend = '<div class="evo-lg"><span><i style="--c:' + NOWC + '"></i>' + esc(T('nowName')) + '</span><span><i class="ds" style="--c:' + REALC + '"></i>' + esc(T('realName')) + '</span></div>'
  // The same axes of a category's Spiderweb Chart, one line each; first, the whole category.
  const evoCat = (H, c, title) => '<div class="evo-t">' + esc(title) + '</div>' + evoLegend + evoHead(H.d) + evoRow(H, (CATS[c] || [c])[0], pairLines(H, 'c:' + c, 'C:' + c), rango([H.get('c:' + c), H.get('C:' + c)], 3)[0], rango([H.get('c:' + c), H.get('C:' + c)], 3)[1], 'all') + ((ids, R) => ids.map(id => evoRow(H, NAMES[id][0], pairLines(H, 'm:' + id, 'M:' + id), R[0], R[1])).join(''))(DIMS.filter(id => NAMES[id][1] === c), rango([].concat.apply([], DIMS.filter(id => NAMES[id][1] === c).map(id => [H.get('m:' + id), H.get('M:' + id)])), .2))
  const evoAdn = H => evoHead(H.d) + Object.keys(ARCH).map(id => evoRow(H, ARCH[id][0], [{ v: H.get('t:' + id), c: ARCH[id][2], n: ARCH[id][0] }], 0, 100)).join('')
  const setSw = (sw, has, on) => { sw.hidden = !has; sw.querySelectorAll('button').forEach(b => { const o = (b.dataset.e === '1') === on; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o ? 'true' : 'false') }) }
  // One chart of a person, in its own place and at its own height.
  const paintViz = (box, H) => {
    const id = box.dataset.evb, sw = box.querySelector('.evo-sw'), has = !!H && some(id === 'adn' ? H.get('a') : H.get('c:' + id)), on = has && EVO.has(id)
    if (sw) setSw(sw, has, on)
    let ev = box.querySelector('.evo')
    if (!on) { box.classList.remove('ev'); if (ev) ev.remove(); return }
    if (!ev) { ev = document.createElement('div'); ev.className = 'evo'; ev.style.minHeight = box.offsetHeight + 'px'; box.appendChild(ev) }
    ev.innerHTML = id === 'adn' ? evoAdn(H) : evoCat(H, id, (box.closest('#pane-me') ? J('titlesme') : TITLES)[id] || '')
    box.classList.add('ev')
  }
  // The business areas: the same rows; each bar becomes its line.
  const paintAreas = (sec, H) => {
    const sw = sec.querySelector('.evo-sw'), ids = (window.X100_AREAS && window.X100_AREAS.ids) || { a: [], s: [] }, has = !!H && ids.a.some(a => some(H.get('o:' + a.id))), on = has && EVO.has('areas')
    if (sw) setSw(sw, has, on)
    sec.querySelectorAll('.ar-ev').forEach(x => x.remove()); sec.classList.toggle('ev', on)
    if (!on) return
    const both = l => rango([].concat.apply([], l.map(k => [H.get(k[0]), H.get(k[1])])), 3), RA = both(ids.a.map(a => ['o:' + a.id, 'e:' + a.id])), RS = both(ids.s.map(s => ['O:' + s.id, 'E:' + s.id]))
    const list = sec.querySelector('.ar-list'); if (list) { const h = document.createElement('div'); h.className = 'ar-sub ar-ev ar-evh'; h.innerHTML = '<span></span><span class="ar-sp"><span>' + esc(dayText(H.d[0])) + '</span><span>' + esc(dayText(H.d[H.d.length - 1])) + '</span></span>'; list.prepend(h) }
    const put = (host, k, color, R) => { const bar = host.querySelector('.ar-bar,.ar-dist'); if (!bar) return; const e = H.get(k[1]); const el = document.createElement('span'); el.className = 'ar-ev'; el.innerHTML = evoLine(H.d, [{ v: H.get(k[0]), c: color, n: ids.o }].concat(some(e) ? [{ v: e, c: NOWC, n: ids.e, ds: true }] : []), R[0], R[1], H.x) + deltaHtml(delta(H.get(k[0]))); bar.after(el) }
    sec.querySelectorAll('details.ar-row').forEach(r => { const a = ids.a.find(x => x.id === r.dataset.area); if (!a) return; put(r.querySelector('summary'), ['o:' + a.id, 'e:' + a.id], a.color, RA); r.querySelectorAll('.ar-sub[data-sub]').forEach(s => put(s, ['O:' + s.dataset.sub, 'E:' + s.dataset.sub], a.color, RS)) })
  }
  const paintPerson = (root, H) => { root.querySelectorAll('.viz[data-evb]').forEach(b => paintViz(b, H)); root.querySelectorAll('.areas:not(.team)').forEach(s => paintAreas(s, H)) }
  const MEH = histOf(MINE.h)
  // The history keys behind a measure or a column: [figure, highest value].
  const evoKey = m => m === 'total' ? (by === 'real' ? 'r' : 'n') : m === 'real' ? 'r' : m === 'now' ? 'n' : m === 'impacto' ? 'i' : m.indexOf('cat:') === 0 ? (by === 'real' ? 'C:' : 'c:') + m.slice(4) : m.indexOf('dim:') === 0 ? (by === 'real' ? 'M:' : 'm:') + m.slice(4) : m.indexOf('fx:arquetipo:') === 0 ? 't:' + m.slice(13) : m.indexOf('fx:area:') === 0 ? (m.indexOf('/') < 0 ? 'o:' + m.slice(8) : 'O:' + m.slice(m.indexOf('/') + 1)) : null
  // A copy with no real level per category or dimension reads today's.
  const serP = (p, k) => { const H = histP(p); if (!H || !k) return null; let s = H.get(k); if (!some(s) && /^[CM]:/.test(k)) s = H.get(k.toLowerCase().slice(0, 2) + k.slice(2)); if (!some(s) && k === 'r') s = H.get('n'); return some(s) ? s : null }
  const colKey = (p, k) => { if (k === 'ocupa' || k === 'conoce') { const b = areaTop(p, k === 'ocupa' ? 0 : 1); return b ? (k === 'ocupa' ? 'o:' : 'e:') + b[0] : null } return k === 'adn' ? 'a' : evoKey(k) }
  // One scale per column, the same for every row on it: lines compare between people.
  const scaleOf = (k, ps) => { let lo = Infinity, hi = -Infinity; ps.forEach(p => { const s = k === 'adn' ? null : serP(p, colKey(p, k)); if (s) s.forEach(v => { if (v !== null) { lo = Math.min(lo, v); hi = Math.max(hi, v) } }) }); if (lo > hi) return [0, 1]; const m = Math.max((hi - lo) * .12, k.indexOf('dim:') === 0 ? .25 : 3); return [lo - m, hi + m] }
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
    return '<td class="c evc">' + evoLine(H.d, [{ v: s, c, n: name }], sc[0], sc[1], H.x) + '<span class="evv">' + icon + '<b>' + (k.indexOf('dim:') === 0 ? num1(v) : Math.round(v)) + '</b>' + deltaHtml(delta(s)) + '</span></td>'
  }
  // The team's web over time: the mean of the filtered people on each axis; a lit person adds their own line.
  const evoTeam = (idx, axes, mode, label) => {
    const hs = idx.map(k => histP(people[k])).filter(Boolean), H = histMean(hs); if (!H) return ''
    const key = a => mode === 'cat' ? evoKey('cat:' + a) : mode === 'dim' ? evoKey('dim:' + a) : (mode === 'arch' ? 't:' : 'o:') + a
    const mean = a => { const s = H.get(key(a)); return some(s) || !/^[CM]:/.test(key(a)) ? s : H.get(key(a).toLowerCase().slice(0, 2) + key(a).slice(2)) }
    const lit = Array.from(picked).filter(k => histP(people[k])).slice(0, 8)
    const shownAxes = axes.filter(a => some(mean(a))), R = rango(shownAxes.map(mean).concat([].concat.apply([], lit.map(k => shownAxes.map(a => serP(people[k], key(a)) || [])))), mode === 'dim' ? .2 : 3), half = Math.ceil(shownAxes.length / 2)
    const row = a => evoRow(H, label(a), [{ v: mean(a), c: NOWC, n: T('twAvg') }].concat(lit.map(k => { const h = histP(people[k]), s = serP(people[k], key(a)); return { v: H.d.map(x => s ? enDia(h.d, s, x) : null), c: paint(k), n: people[k].nombre } })), R[0], R[1])
    return '<div class="evo" style="border:0;padding:12px 0">' + '<div class="evo-g">' + [shownAxes.slice(0, half), shownAxes.slice(half)].filter(l => l.length).map(l => '<div>' + evoHead(H.d) + l.map(row).join('') + '</div>').join('') + '</div></div>'
  }
  // The bell over time: where the middle half and the middle 80 % of the people were on each day.
  const evoFan = (scoped, key, hi, o) => {
    const ps = scoped.filter(x => histP(x.p)).map(x => ({ h: histP(x.p), s: serP(x.p, key) })).filter(x => x.s); if (ps.length < 3) return ''
    const d = ejeDe(ps.map(x => x.h)), q = (l, f) => { const at = (l.length - 1) * f, i = Math.floor(at); return l[i] + (l[Math.min(l.length - 1, i + 1)] - l[i]) * (at - i) }
    const C = d.map(x => { const l = ps.map(y => enDia(y.h.d, y.s, x)).filter(v => v !== null).sort((a, b) => a - b); return l.length < 3 ? null : { x, n: l.length, a: q(l, .1), b: q(l, .25), m: q(l, .5), c: q(l, .75), e: q(l, .9) } }).filter(Boolean); if (C.length < 2) return ''
    const pl = o.x0 + 54, pr = o.x0 + o.w - 96, top = o.y0 + 56, ay = o.y0 + o.h - 48, a = msOf(C[0].x), z = msOf(C[C.length - 1].x), X = c => pl + (msOf(c.x) - a) / ((z - a) || 1) * (pr - pl), Y = v => ay - v / hi * (ay - top)
    const band = (u, l, f) => '<path d="' + C.map((c, i) => (i ? 'L' : 'M') + X(c).toFixed(1) + ' ' + Y(c[u]).toFixed(1)).join('') + C.slice().reverse().map(c => 'L' + X(c).toFixed(1) + ' ' + Y(c[l]).toFixed(1)).join('') + 'Z" fill="#6D92D6" fill-opacity="' + f + '"/>'
    const tx = (x, y, s, an, c) => '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (an || 'start') + '" font-size="13" fill="' + (c || '#84888E') + '" font-family="' + SVG_FONT + '">' + esc(s) + '</text>'
    let g = o.title ? '<text x="' + (o.x0 + 16) + '" y="' + (o.y0 + 28) + '" font-size="17" fill="#A9ADB1" font-family="' + SVG_FONT + '">' + esc(o.title) + '</text>' : ''
    for (let v = 0; v <= hi; v += hi === 5 ? 1 : 20) g += '<line x1="' + pl + '" x2="' + pr + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="#24272A"/>' + tx(pl - 10, Y(v) + 4, String(v), 'end')
    g += band('e', 'a', .12) + band('c', 'b', .22) + '<path d="' + C.map((c, i) => (i ? 'L' : 'M') + X(c).toFixed(1) + ' ' + Y(c.m).toFixed(1)).join('') + '" fill="none" stroke="#E6E8EA" stroke-width="2" stroke-linejoin="round"/>'
    const Z = C[C.length - 1]; g += tx(pr + 10, Y(Z.m) + 4, T('evoMediana') + ' ' + num1(Z.m), 'start', '#E6E8EA') + tx(pl, ay + 24, dayText(C[0].x)) + tx(pr, ay + 24, dayText(Z.x), 'end')
    C.forEach((c, i) => { const l = i ? (X(C[i - 1]) + X(c)) / 2 : pl, r = i < C.length - 1 ? (X(c) + X(C[i + 1])) / 2 : pr; g += '<rect class="g-bin" x="' + l.toFixed(1) + '" y="' + top + '" width="' + Math.max(1, r - l).toFixed(1) + '" height="' + (ay - top) + '" fill="transparent" data-tip="' + esc(dayLong(c.x) + ' · ' + c.n + ' ' + unit(c.n) + NL + T('evoMediana') + ': ' + num1(c.m) + NL + T('evoMitad') + ': ' + num1(c.b) + ' – ' + num1(c.c) + NL + T('evoOchenta') + ': ' + num1(c.a) + ' – ' + num1(c.e)) + '"/>' })
    return g
  }
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('.evo-sw button') : null; if (!b) return
    e.preventDefault(); const id = b.parentNode.dataset.evo
    if (b.dataset.e === '1') EVO.add(id); else EVO.delete(id)
    const h = location.hash, mine = document.getElementById('pane-rank') === null || document.getElementById('pane-rank').hidden
    history.replaceState(null, '', evoOn(mine ? '#mi-nivel' : h || '#ranking')); paintEvo()
  })
`
