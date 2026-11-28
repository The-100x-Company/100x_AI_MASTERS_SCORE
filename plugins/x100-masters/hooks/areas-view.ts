// The views of «Áreas de negocio»: horizontal bars per area that open into their subareas, for the person (end of
// «Mi nivel») and for the team (admins), plus the ranking's column and the hierarchical filter «Área › subárea».
// Dark and matte (100x design system): one matte color per area, no shadows, no gradients, no neon. Bars grow when
// they come into view or open; with prefers-reduced-motion they are drawn at once.
import type { Team } from '../types'
import { AREAS, SUBAREAS, areaOf, levelOf } from './areas'
import { ANCHOR_NAMES } from './areas-rubric'
import type { AreasPayload, Perfil } from './areas'

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const bubble = (text: string) => `<i class="info" tabindex="0">i<em>${esc(text)}</em></i>`
const pct = (n: number) => Math.max(0, Math.min(100, Math.round(n)))

export const AREAS_TITLE = 'Tus áreas de negocio'
export const AREAS_TEAM_TITLE = 'Las áreas de negocio del equipo'
export const AREAS_ABOUT = 'Dónde trabajas con Claude y dónde piensas como alguien de cada área, con todo tu historial. La barra llena es «hace este trabajo»: lo ejecutas o lo diriges. La barra clara y su marca son «piensa como esta área»: usas sus criterios, aunque la tarea sea de otra. Pocas pruebas no inflan el puntaje y muchas no lo disparan. Al modelo solo llegan frases cortas y anónimas; a la base, solo los puntajes.'
const HACE = 'Hace este trabajo'
const PIENSA = 'Piensa como esta área'
const PERFIL_NAME: Record<Perfil, string> = { especialista: 'Especialista', generalista: 'Generalista', 'en formación': 'En formación' }

const chevron = '<svg class="ar-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'

// One bar: the light one (apto) behind, the solid one (hace) in front, and a tick where apto ends.
const bar = (hace: number, apto: number, k: number) =>
  `<span class="ar-bar" style="--k:${k}" role="img" aria-label="${esc(`${HACE} ${hace}, ${PIENSA.toLowerCase()} ${apto}`)}"><i class="p" style="width:${pct(apto)}%"></i><i class="h" style="width:${pct(hace)}%"></i>${apto > 0 ? `<i class="t" style="left:${pct(apto)}%"></i>` : ''}</span>`

const values = (hace: number, apto: number) => `<span class="ar-v"><b>${pct(hace)}</b><em>${pct(apto)}</em></span>`

type Row = { id: string; name: string; hace: number; apto: number; tip?: string; extra?: string }

const subRows = (rows: readonly Row[]) =>
  rows
    .map((row, k) => `<div class="ar-sub${row.hace === 0 && row.apto === 0 ? ' z' : ''}"${row.tip === undefined ? '' : ` data-tip="${esc(row.tip)}"`}><span class="ar-n">${esc(row.name)}</span>${bar(row.hace, row.apto, k)}${values(row.hace, row.apto)}${row.extra ?? ''}</div>`)
    .join('')

const areaRow = (area: (typeof AREAS)[number], k: number, hace: number, apto: number, subs: readonly Row[], extra = '') =>
  `<details class="ar-row" style="--c:${area.color}" data-area="${area.id}"><summary><span class="ar-n">${esc(area.name)}</span>${bar(hace, apto, k)}${values(hace, apto)}${extra}${chevron}</summary><div class="ar-subs">${subRows(subs)}</div></details>`

const legend = `<div class="ar-lg"><span><i class="h"></i>${HACE}</span><span><i class="p"></i>${PIENSA}</span></div>`

const perfilLine = (perfil: Perfil, fuertes: readonly string[]) => {
  const names = fuertes.map(id => areaOf(id)?.name ?? id)
  const where = names.length === 0 ? '' : perfil === 'especialista' ? `en ${names.join(' y ')}` : `${names.length} áreas fuertes`
  return `<div class="ar-perfil"><small>Perfil</small><b>${PERFIL_NAME[perfil]}</b>${where === '' ? '' : `<span>${esc(where)}</span>`}</div>`
}

// ── The person ─────────────────────────────────────────────────────────────────────────────────────────
// `evidence` is the person's own local evidence (never sent): it shows only in their own portal, on hover.
export const areasSection = (view: AreasPayload | null, evidence: Record<string, string[]> = {}) => {
  const ready = view !== null && view.listo
  const a = view?.a ?? {}
  const s = view?.s ?? {}
  const order = [...AREAS].sort((x, y) => (a[y.id]?.[0] ?? 0) - (a[x.id]?.[0] ?? 0) || (a[y.id]?.[1] ?? 0) - (a[x.id]?.[1] ?? 0))
  const rows = order
    .map((area, k) => {
      const subs: Row[] = SUBAREAS.filter(sub => sub.area === area.id)
        .map(sub => {
          const [hace, apto] = s[sub.id] ?? [0, 0]
          const seen = evidence[sub.id] ?? []
          // The seniority level of «hace» and «apto», then the person's own evidence (local only).
          const tip = hace === 0 && apto === 0 ? undefined : [`${HACE}: ${ANCHOR_NAMES[levelOf(hace, sub.id)]} · ${PIENSA}: ${ANCHOR_NAMES[levelOf(apto, sub.id)]}`, ...seen.map(line => `«${line}»`)].join('\n')
          return { id: sub.id, name: sub.name, hace, apto, ...(tip === undefined ? {} : { tip }) }
        })
        .sort((x, y) => y.hace - x.hace || y.apto - x.apto)
      const [hace, apto] = a[area.id] ?? [0, 0]
      return areaRow(area, k, hace, apto, subs)
    })
    .join('')
  const head = ready && view !== null ? perfilLine(view.perfil, view.fuertes) : `<div class="ar-perfil calc"><small>Perfil</small><b>Calculando</b><span class="ar-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>`
  return `<section class="areas${ready ? '' : ' calc'}" id="areas"><div class="ar-head"><h3>${AREAS_TITLE}${bubble(AREAS_ABOUT)}</h3>${head}</div>${legend}<div class="ar-list">${rows}</div></section>`
}

// ── The team (owners and admins) ───────────────────────────────────────────────────────────────────────
// Same bars: the mean of the people whose calculation is ready, how many are strong in the area and its master.
type Person = { nombre: string; areas?: AreasPayload | null }

export const teamAreas = (team: Team | null) => {
  const people = ((team?.personas ?? []) as Person[]).filter(person => person.areas?.listo === true)
  const mean = (get: (x: AreasPayload) => [number, number] | undefined) => {
    if (people.length === 0) return [0, 0] as [number, number]
    const sum = people.reduce((t, person) => { const v = get(person.areas as AreasPayload) ?? [0, 0]; return [t[0] + v[0], t[1] + v[1]] as [number, number] }, [0, 0] as [number, number])
    return [Math.round(sum[0] / people.length), Math.round(sum[1] / people.length)] as [number, number]
  }
  const master = (get: (x: AreasPayload) => number) => {
    const best = [...people].sort((x, y) => get(y.areas as AreasPayload) - get(x.areas as AreasPayload))[0]
    return best === undefined || get(best.areas as AreasPayload) === 0 ? null : best.nombre
  }
  return {
    people: people.length,
    areas: AREAS.map(area => ({
      area,
      mean: mean(x => x.a[area.id]),
      strong: people.filter(person => person.areas?.fuertes.includes(area.id)).length,
      master: master(x => x.a[area.id]?.[0] ?? 0),
      subs: SUBAREAS.filter(sub => sub.area === area.id).map(sub => ({ sub, mean: mean(x => x.s[sub.id]), master: master(x => x.s[sub.id]?.[0] ?? 0) })),
    })),
    perfiles: {
      especialista: people.filter(person => person.areas?.perfil === 'especialista').length,
      generalista: people.filter(person => person.areas?.perfil === 'generalista').length,
    },
  }
}

export const areasTeamSection = (team: Team | null) => {
  if (team?.admin !== true) return ''
  const data = teamAreas(team)
  const rows = [...data.areas]
    .sort((x, y) => y.mean[0] - x.mean[0] || y.strong - x.strong)
    .map((item, k) => {
      const subs: Row[] = item.subs
        .map(({ sub, mean, master }) => ({ id: sub.id, name: sub.name, hace: mean[0], apto: mean[1], ...(master === null ? {} : { tip: `Master: ${master}` }) }))
        .sort((x, y) => y.hace - x.hace || y.apto - x.apto)
      const extra = `<span class="ar-who" data-tip="${esc(item.master === null ? 'Aún sin master' : `Master: ${item.master}`)}">${item.strong}<small> fuertes</small></span>`
      return areaRow(item.area, k, item.mean[0], item.mean[1], subs, extra)
    })
    .join('')
  const head = data.people === 0
    ? `<div class="ar-perfil calc"><small>Equipo</small><b>Calculando</b><span class="ar-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>`
    : `<div class="ar-perfil"><small>${data.people} personas</small><b>${data.perfiles.especialista} · ${data.perfiles.generalista}</b><span>especialistas · generalistas</span></div>`
  return `<section class="areas team${data.people === 0 ? ' calc' : ''}" id="areas-team"><div class="tw-k">Solo owners y admins</div><div class="ar-head"><h3>${AREAS_TEAM_TITLE}${bubble('El promedio del equipo en cada área y subárea, con las personas cuyo cálculo ya está listo. «Fuertes» cuenta a quienes tienen esa área entre sus fuertes; pasa el cursor para ver al master.')}</h3>${head}</div>${legend}<div class="ar-list">${rows}</div></section>`
}

// ── The ranking filter, in the shape of hilo A's registry (visuals.ts: registerPortalFilter) ──────────────────────
// Options: área › subárea (ids «growth» and «growth/demanda»). Values: «hace este trabajo» 0-100 per option, only for
// people whose deep calculation is done. Typed structurally so this file does not import visuals.ts (no cycle).
type FilterOption = { id: string; label: string; color?: string; children?: FilterOption[] }
export const areasPortalFilter = {
  id: 'area',
  label: 'Áreas de negocio',
  all: 'Todas las áreas',
  info: 'Filtra por el área o la subárea de negocio donde cada persona trabaja con Claude. Como medida, ordena por «hace este trabajo» (0 a 100) con todo su historial.',
  measure: true,
  options: (): FilterOption[] => AREAS.map(area => ({ id: area.id, label: area.name, color: area.color, children: SUBAREAS.filter(sub => sub.area === area.id).map(sub => ({ id: `${area.id}/${sub.id}`, label: sub.name })) })),
  values: (person: { areas?: AreasPayload | null }): Record<string, number> => {
    const x = person.areas
    if (x === null || x === undefined || !x.listo) return {}
    const out: Record<string, number> = {}
    for (const area of AREAS) if ((x.a[area.id]?.[0] ?? 0) > 0) out[area.id] = x.a[area.id]?.[0] ?? 0
    for (const sub of SUBAREAS) if ((x.s[sub.id]?.[0] ?? 0) > 0) out[`${sub.area}/${sub.id}`] = x.s[sub.id]?.[0] ?? 0
    return out
  },
}

// ── Styles and behavior ────────────────────────────────────────────────────────────────────────────────
export const AREAS_CSS = `
.areas{padding:64px 0 24px;border-top:1px solid var(--hair)}
.areas.team{margin-top:56px;padding-top:36px}
.ar-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px 32px;flex-wrap:wrap}
.ar-head h3{margin:0;font-weight:470;font-size:clamp(1.6rem,3.4vw,2.4rem);letter-spacing:-.025em}
.ar-perfil{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.ar-perfil small{font:11px 'Geist Mono',ui-monospace,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--ink3)}
.ar-perfil b{font-weight:470;font-size:clamp(1.3rem,2.6vw,1.8rem);letter-spacing:-.02em;color:var(--ink)}
.ar-perfil span{color:var(--ink2);font-size:14px}
.ar-dots{display:inline-flex;gap:5px}.ar-dots i{width:4px;height:4px;border-radius:50%;background:var(--ink3);animation:ar-blink 1.4s cubic-bezier(.45,0,.25,1) infinite}.ar-dots i:nth-child(2){animation-delay:.2s}.ar-dots i:nth-child(3){animation-delay:.4s}
.ar-lg{display:flex;gap:22px;flex-wrap:wrap;margin:14px 0 10px;color:var(--ink3);font-size:12.5px}
.ar-lg i{display:inline-block;width:18px;height:6px;border-radius:3px;margin-right:8px;vertical-align:middle}
.ar-lg i.h{background:var(--ink2)}.ar-lg i.p{background:rgba(169,173,177,.28);border-right:2px solid var(--ink)}
.ar-list{border-top:1px solid var(--hair)}
.ar-row{border-bottom:1px solid var(--hair)}
.ar-row summary{list-style:none;display:grid;grid-template-columns:minmax(0,260px) minmax(0,1fr) 78px 16px;gap:16px;align-items:center;padding:14px 0;cursor:pointer;color:var(--ink)}
.ar-row summary::-webkit-details-marker{display:none}
.ar-row summary:hover .ar-n,.ar-row summary:focus-visible .ar-n{color:var(--ink)}
.ar-row summary:focus-visible{outline:1px solid var(--hair2);outline-offset:2px}
.ar-row .ar-n{font-size:15.5px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;transition:color 180ms}
.ar-row summary .ar-n::before{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--c);margin-right:10px;vertical-align:middle;opacity:.85}
.ar-chev{color:var(--ink3);transition:transform 320ms cubic-bezier(.16,1,.30,1)}
.ar-row[open] .ar-chev{transform:rotate(90deg)}
.ar-bar{position:relative;display:block;height:10px;border-radius:5px;background:var(--hair);overflow:hidden}
.ar-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:5px;animation:ar-grow 560ms cubic-bezier(.16,1,.30,1) both;animation-delay:calc(var(--k,0)*45ms)}
.ar-bar i.p{background:var(--c);opacity:.26}
.ar-bar i.h{background:var(--c);opacity:.92}
.ar-bar i.t{width:2px;margin-left:-2px;background:var(--ink);opacity:.7;border-radius:1px;animation-name:ar-fade}
.ar-v{display:flex;gap:10px;justify-content:flex-end;font:400 14px 'Geist Mono',ui-monospace,Consolas,monospace}
.ar-v b{font-weight:400;color:var(--ink)}.ar-v em{font-style:normal;color:var(--ink3)}
.ar-who{font:13px 'Geist Mono',ui-monospace,Consolas,monospace;color:var(--ink2);white-space:nowrap}.ar-who small{color:var(--ink3);font-size:11px}
.ar-subs{padding:0 0 12px 18px}
.ar-sub{display:grid;grid-template-columns:minmax(0,242px) minmax(0,1fr) 78px 16px;gap:16px;align-items:center;padding:6px 0}
.ar-sub .ar-n{font-size:13.5px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ar-sub .ar-bar{height:6px}.ar-sub .ar-v{font-size:12.5px}
.ar-sub.z .ar-n,.ar-sub.z .ar-v{color:var(--ink3);opacity:.6}
.areas.team .ar-row summary{grid-template-columns:minmax(0,260px) minmax(0,1fr) 78px 92px 16px}
.areas.team .ar-sub{grid-template-columns:minmax(0,242px) minmax(0,1fr) 78px 92px 16px}
.areas:not(.in) .ar-list>.ar-row>summary .ar-bar i{animation-play-state:paused}
.areas.calc .ar-bar{animation:ar-wait 1.8s cubic-bezier(.45,0,.25,1) infinite;animation-delay:calc(var(--k,0)*120ms)}
@keyframes ar-grow{from{width:0}}
@keyframes ar-fade{from{opacity:0}}
@keyframes ar-blink{0%,100%{opacity:.25}50%{opacity:1}}
@keyframes ar-wait{0%,100%{opacity:.55}50%{opacity:1}}
@media (max-width:720px){.ar-row summary{grid-template-columns:minmax(0,1fr) 64px 16px;row-gap:8px}.ar-row summary .ar-bar{grid-column:1/-1;grid-row:2}.ar-sub{grid-template-columns:minmax(0,1fr) 64px 16px;row-gap:6px}.ar-sub .ar-bar{grid-column:1/-1;grid-row:2}.areas.team .ar-row summary{grid-template-columns:minmax(0,1fr) 64px 64px 16px}.areas.team .ar-sub{grid-template-columns:minmax(0,1fr) 64px 64px 16px}.ar-who small{display:none}}
@media (prefers-reduced-motion:reduce){.ar-bar i,.ar-dots i,.areas.calc .ar-bar{animation:none!important}.ar-chev{transition:none}}
`

// Names and colors for the browser side, as data.
export const areasNames = () => ({
  areas: Object.fromEntries(AREAS.map(area => [area.id, [area.name, area.short, area.color]])),
  subs: Object.fromEntries(SUBAREAS.map(sub => [sub.id, [sub.name, sub.area]])),
})

// Browser side, loaded BEFORE the portal script. It starts the bars when they come into view and registers the
// «Áreas de negocio» filter and the «Área» column in the portal's plug-in registry (window.X100_FILTERS):
//   { id, owns(key), value(person, key) → 0-100 | null, label(key), info(key) → html, options() → <optgroup>s, columns: [...] }
// Keys: «area:<id>» (the whole area) and «sub:<id>» (one subarea), both on «hace este trabajo».
export const AREAS_JS = String.raw`(() => {
  const N = (() => { try { return JSON.parse(document.getElementById('areas-names').textContent || '{}') } catch (e) { return {} } })()
  const A = N.areas || {}, S = N.subs || {}
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const start = () => {
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .15 }) : null
    document.querySelectorAll('.areas').forEach(el => io ? io.observe(el) : el.classList.add('in'))
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start()
  const pair = (p, key) => {
    const x = p && p.areas; if (!x || !x.listo) return null
    if (key.indexOf('area:') === 0) return (x.a || {})[key.slice(5)] || [0, 0]
    if (key.indexOf('sub:') === 0) return (x.s || {})[key.slice(4)] || [0, 0]
    return null
  }
  const label = key => key.indexOf('area:') === 0 ? (A[key.slice(5)] || [key])[0] : key.indexOf('sub:') === 0 ? (A[(S[key.slice(4)] || [])[1]] || [''])[1] + ' › ' + (S[key.slice(4)] || [key])[0] : key
  const top = p => { const x = p && p.areas; if (!x || !x.listo) return null; let best = null; for (const id in x.a || {}) if (!best || x.a[id][0] > x.a[best][0]) best = id; return best && x.a[best][0] > 0 ? best : null }
  const PERFIL = { especialista: 'Especialista', generalista: 'Generalista', 'en formación': 'En formación' }
  window.X100_FILTERS = window.X100_FILTERS || []
  window.X100_FILTERS.push({
    id: 'areas',
    name: 'Áreas de negocio',
    owns: key => key.indexOf('area:') === 0 || key.indexOf('sub:') === 0,
    value: (p, key) => { const v = pair(p, key); return v ? v[0] : null },
    label,
    info: key => esc(label(key)) + ': qué tanto la persona hace este trabajo con Claude, de 0 a 100, con todo su historial.',
    options: () => Object.keys(A).map(id => '<optgroup label="' + esc('Área · ' + A[id][0]) + '"><option value="area:' + id + '">' + esc(A[id][0]) + '</option>' + Object.keys(S).filter(s => S[s][1] === id).map(s => '<option value="sub:' + s + '">› ' + esc(S[s][0]) + '</option>').join('') + '</optgroup>').join(''),
    columns: [{
      key: 'area', label: 'Área', def: true, group: 'Áreas de negocio',
      info: 'Su área de negocio más fuerte (hace este trabajo, 0 a 100) y su perfil: especialista si es fuerte en una o dos áreas, generalista si en tres o más.',
      get: p => { const id = top(p); return id ? A[id][0] : '' },
      cell: p => { const id = top(p); if (!id) return '<td class="ar-c dash">—</td>'; const x = p.areas, v = x.a[id][0]; return '<td class="ar-c" data-tip="' + esc(A[id][0] + ': ' + v + ' · ' + (PERFIL[x.perfil] || '')) + '"><i style="background:' + A[id][2] + '"></i>' + esc(A[id][1]) + ' <span class="n">' + v + '</span></td>' },
    }],
  })
})()`

// The ranking column's own styles.
export const AREAS_TABLE_CSS = `td.ar-c{white-space:nowrap;font-size:13.5px;color:var(--ink2)}td.ar-c i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:8px;vertical-align:middle;opacity:.85}td.ar-c .n{font-family:'Geist Mono',ui-monospace,Consolas,monospace;color:var(--ink);margin-left:4px}td.ar-c.dash{color:var(--ink3)}`

// Everything the portal needs in one call: styles, the names as JSON and the script (before PORTAL_JS).
export const areasAssets = () => {
  const json = JSON.stringify(areasNames()).replace(/</g, '\\u003c')
  return { css: AREAS_CSS + AREAS_TABLE_CSS, head: `<script type="application/json" id="areas-names">${json}</script>\n<script>\n${AREAS_JS}\n</script>` }
}
