// The views of «Áreas de negocio»: horizontal bars per area that open into their subareas, for the person (end of
// «Mi nivel») and for the team (admins), plus the ranking's column and the hierarchical filter «Área › subárea».
// Dark and matte (100x design system): one matte color per area, no shadows, no gradients, no neon. Bars grow when
// they come into view or open; with prefers-reduced-motion they are drawn at once.
import type { Team } from '../types'
import { AREAS, SUBAREAS, cutsFor, levelOf } from './areas'
import type { AreasPayload, Perfil } from './areas'
import type { SeniorityId } from './baseline'
import { evoSwitch } from './evolucion'
import { c, fmt, t } from './i18n'

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// 0.6.1: every hover is a short list, one idea per line (\n): the same <ul class="tb"> the portal uses.
export const tipList = (text: string) => `<ul class="tb">${text.split('\n').filter(line => line.trim() !== '').map(line => `<li>${esc(line)}</li>`).join('')}</ul>`
const bubble = (text: string) => `<i class="info" tabindex="0">i<em>${tipList(text)}</em></i>`
// The person's own phrases can be long: a hover line keeps at most 100 characters.
export const clip = (text: string, max = 100) => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`)
const pct = (n: number) => Math.max(0, Math.min(100, Math.round(n)))

// Every visible word comes from the dictionary `areas` (i18n/<lang>/areas.ts) and is read when used, never at import.
export const areasTitle = () => t().areas.titulo
export const areasTeamTitle = () => t().areas.tituloEquipo
export const areasTeamAbout = () => t().areas.acercaEquipo
export const areasAbout = () => t().areas.acerca
// 0.6.2: the two measures are read as «Ocupación» (the solid bar, field `hace`, [0]) and «Expertise» (◆ and light
// bar, field `apto`, [1]). Only the words changed: fields, payload and math stay as they were.
export const ocupacion = () => t().areas.ocupacion
export const expertise = () => t().areas.expertise
const words = () => ({ ocup: ocupacion(), expert: expertise(), escala: t().areas.escala })
// The legend's own hover: what each measure means. «Mi nivel» in the second person; another person's sheet and the
// team (the page script, through areasMeta) in the third.
export const areasLegendTip = () => fmt(t().areas.leyendaTip, words())
export const areasLegendTipThem = () => fmt(t().areas.leyendaTipEllos, words())
const perfilName = (perfil: Perfil) => ({ especialista: t().areas.perfil.especialista, generalista: t().areas.perfil.generalista, 'en formación': t().areas.perfil.enFormacion })[perfil]
// Names of areas, subareas and seniority bands: the content of the language in force (`c()`), by id.
const areaName = (id: string) => (c().areas as Record<string, { nombre: string; corto: string }>)[id]?.nombre ?? id
const areaShort = (id: string) => (c().areas as Record<string, { nombre: string; corto: string }>)[id]?.corto ?? id
const subName = (id: string) => c().subareas[id]?.nombre ?? id
const ANCHOR_IDS: readonly SeniorityId[] = ['sin_evidencia', 'junior', 'semi_senior', 'senior', 'referente']
const anchorNames = () => ANCHOR_IDS.map(id => c().senioridad[id].name)

const chevron = '<svg class="ar-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'

// One bar: the light one (apto) behind, the solid one (hace) in front, and a tall ◆ marker where apto ends.
const bar = (hace: number, apto: number, k: number) =>
  `<span class="ar-bar" style="--k:${k}" role="img" aria-label="${esc(fmt(t().areas.ariaBarra, { ocup: ocupacion(), expert: expertise(), h: hace, a: apto }))}"><i class="h" style="width:${pct(hace)}%"></i>${apto > 0 ? `<i class="t" style="left:${pct(apto)}%"></i>` : ''}</span>`

const values = (hace: number, apto: number) => `<span class="ar-v"><b data-tip="${esc(ocupacion())}">${pct(hace)}</b><em data-tip="${esc(expertise())}"><i class="dm"></i>${pct(apto)}</em></span>`

type Row = { id: string; name: string; hace: number; apto: number; tip?: string; extra?: string }

const subRows = (rows: readonly Row[]) =>
  rows
    .map((row, k) => `<div class="ar-sub${row.hace === 0 && row.apto === 0 ? ' z' : ''}" data-sub="${row.id}"${row.tip === undefined ? '' : ` data-tip="${esc(row.tip)}"`}><span class="ar-n">${esc(row.name)}</span>${bar(row.hace, row.apto, k)}${values(row.hace, row.apto)}${row.extra ?? ''}</div>`)
    .join('')

const areaRow = (area: (typeof AREAS)[number], k: number, hace: number, apto: number, subs: readonly Row[], extra = '') =>
  `<details class="ar-row" open style="--c:${area.color}" data-area="${area.id}"><summary><span class="ar-n">${esc(areaName(area.id))}</span>${bar(hace, apto, k)}${values(hace, apto)}${extra}${chevron}</summary><div class="ar-subs">${subRows(subs)}</div></details>`

// 0.6.1: every table opens expanded, with «Expandir todo» and «Colapsar todo» (delegated handler in AREAS_JS).
export const areasTools = () => `<div class="ar-tools"><button type="button" class="ar-all" data-ar="open">${t().areas.expandirTodo}</button><button type="button" class="ar-all" data-ar="close">${t().areas.colapsarTodo}</button></div>`
const legendHtml = (tip: string) => `<div class="ar-lg"><span class="lg-h"><i class="h"></i>${ocupacion()}</span><span class="lg-p"><i class="p"><i class="t"></i></i><b>◆</b> ${expertise()}</span>${bubble(tip)}</div>`
export const areasLegend = () => legendHtml(areasLegendTip())
export const areasLegendThem = () => legendHtml(areasLegendTipThem())
const legend = () => `<div class="ar-ctl">${areasLegend()}${evoSwitch('areas')}${areasTools()}</div>`
// 0.6.2: the team's rows show the whole population (AREAS_JS `dist`), so its legend reads the distribution.
export const areasDistNote = () => t().areas.notaDistribucion
export const areasLegendTipTeam = () => fmt(t().areas.leyendaTipEquipo, { ocup: ocupacion(), expert: expertise(), nota: areasDistNote(), ellos: areasLegendTipThem() })
export const areasLegendTeam = () => `<div class="ar-lg"><span class="lg-d"><i class="d"></i>${ocupacion()}<small>${areasDistNote()}</small></span><span class="lg-k"><i class="k"><i></i><i></i><i></i></i>${expertise()}</span><span class="lg-m"><i class="m"></i>${t().areas.promedio}</span>${bubble(areasLegendTipTeam())}</div>`
const legendTeam = () => `<div class="ar-ctl">${areasLegendTeam()}${evoSwitch('areas')}${areasTools()}</div>`

const perfilLine = (perfil: Perfil, fuertes: readonly string[]) => {
  const x = t().areas.perfil
  const names = fuertes.map(areaName)
  const where = names.length === 0 ? '' : perfil === 'especialista' ? fmt(x.en, { areas: names.join(x.y) }) : fmt(x.fuertes, { n: names.length })
  return `<div class="ar-perfil"><small>${x.titulo}</small><b>${perfilName(perfil)}</b>${where === '' ? '' : `<span>${esc(where)}</span>`}</div>`
}

// ── The person ─────────────────────────────────────────────────────────────────────────────────────────
// `evidence` is the person's own local evidence (never sent): it shows only in their own portal, on hover.
export const areasSection = (view: AreasPayload | null, evidence: Record<string, string[]> = {}) => {
  const ready = view !== null && view.listo
  const a = view?.a ?? {}
  const s = view?.s ?? {}
  const order = [...AREAS].sort((x, y) => (a[y.id]?.[0] ?? 0) - (a[x.id]?.[0] ?? 0) || (a[y.id]?.[1] ?? 0) - (a[x.id]?.[1] ?? 0))
  const anchors = anchorNames()
  const rows = order
    .map((area, k) => {
      const subs: Row[] = SUBAREAS.filter(sub => sub.area === area.id)
        .map(sub => {
          const [hace, apto] = s[sub.id] ?? [0, 0]
          const seen = evidence[sub.id] ?? []
          // The seniority level of «hace» and «apto», then the person's own evidence (local only).
          const tip = hace === 0 && apto === 0 ? undefined : [`${ocupacion()}: ${anchors[levelOf(hace, sub.id)]} (${pct(hace)})`, `${expertise()}: ${anchors[levelOf(apto, sub.id)]} (${pct(apto)})`, ...seen.slice(0, 2).map(line => `«${clip(line, 96)}»`)].join('\n')
          return { id: sub.id, name: subName(sub.id), hace, apto, ...(tip === undefined ? {} : { tip }) }
        })
        .sort((x, y) => y.hace - x.hace || y.apto - x.apto)
      const [hace, apto] = a[area.id] ?? [0, 0]
      return areaRow(area, k, hace, apto, subs)
    })
    .join('')
  const head = ready && view !== null ? perfilLine(view.perfil, view.fuertes) : `<div class="ar-perfil calc"><small>${t().areas.perfil.titulo}</small><b>${t().areas.perfil.calculando}</b><span class="ar-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>`
  return `<section class="areas${ready ? '' : ' calc'}" id="areas"><div class="ar-head"><h3>${areasTitle()}${bubble(areasAbout())}</h3>${head}</div>${legend()}<div class="ar-list">${rows}</div></section>`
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
        .map(({ sub, mean, master }) => ({ id: sub.id, name: subName(sub.id), hace: mean[0], apto: mean[1], ...(master === null ? {} : { tip: fmt(t().areas.equipo.master, { nombre: master }) }) }))
        .sort((x, y) => y.hace - x.hace || y.apto - x.apto)
      const extra = `<span class="ar-who" data-tip="${esc(item.master === null ? t().areas.equipo.sinMaster : fmt(t().areas.equipo.master, { nombre: item.master }))}">${item.strong}<small> ${t().areas.equipo.fuertes}</small></span>`
      return areaRow(item.area, k, item.mean[0], item.mean[1], subs, extra)
    })
    .join('')
  const head = data.people === 0
    ? `<div class="ar-perfil calc"><small>${t().areas.perfil.equipo}</small><b>${t().areas.perfil.calculando}</b><span class="ar-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>`
    : `<div class="ar-perfil"><small>${fmt(data.people === 1 ? t().areas.equipo.unaPersona : t().areas.equipo.variasPersonas, { n: data.people })}</small><b>${data.perfiles.especialista} · ${data.perfiles.generalista}</b><span>${t().areas.perfil.especialistasGeneralistas}</span></div>`
  return `<section class="areas team${data.people === 0 ? ' calc' : ''}" id="areas-team"><div class="tw-k">${t().areas.equipo.soloAdmins}</div><div class="ar-head"><h3>${areasTeamTitle()}${bubble(areasTeamAbout())}</h3>${head}</div>${legendTeam()}<div class="ar-list">${rows}</div></section>`
}

// ── The ranking filter, in the shape of hilo A's registry (visuals.ts: registerPortalFilter) ──────────────────────
// Options: área › subárea (ids «growth» and «growth/demanda»). Values: Ocupación (`hace`, 0-100) per option, only for
// people whose deep calculation is done. Typed structurally so this file does not import visuals.ts (no cycle).
type FilterOption = { id: string; label: string; color?: string; children?: FilterOption[] }
export const areasPortalFilter = {
  id: 'area',
  // Getters: the words are read in the language in force each time the portal draws, not when this file loads.
  get label() {
    return t().areas.filtro.etiqueta
  },
  get all() {
    return t().areas.filtro.todas
  },
  get info() {
    return fmt(t().areas.filtro.info, { ocup: ocupacion() })
  },
  measure: true,
  // 0.6.2: what «Medir por», the hidden columns and the team's Spiderweb call this filter's value.
  get unit() {
    return ocupacion()
  },
  options: (): FilterOption[] => AREAS.map(area => ({ id: area.id, label: areaName(area.id), color: area.color, children: SUBAREAS.filter(sub => sub.area === area.id).map(sub => ({ id: `${area.id}/${sub.id}`, label: subName(sub.id) })) })),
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
.ar-ctl{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px 18px;margin:14px 0 10px}
.ar-lg{display:flex;gap:22px;flex-wrap:wrap;color:var(--ink3);font-size:12.5px}
.ar-tools{display:flex;gap:8px;flex-wrap:wrap}
.ar-all{background:none;border:1px solid var(--hair2);border-radius:99px;color:var(--ink2);font:inherit;font-size:12.5px;padding:5px 12px;cursor:pointer;transition:color 180ms,border-color 180ms}.ar-all:hover,.ar-all:focus-visible{color:var(--ink);border-color:var(--ink3);outline:none}
.ar-lg{align-items:center}.ar-lg>span{display:inline-flex;align-items:center;gap:7px;color:var(--ink2)}.ar-lg b{font-weight:500;color:var(--ink)}
.ar-lg i.h,.ar-lg i.p{position:relative;display:inline-block;width:26px;height:8px;border-radius:4px}
.ar-lg i.h{background:var(--ink2)}.ar-lg i.p{width:8px;background:none}
.ar-lg i.p i.t{position:absolute;left:50%;margin-left:-1.5px;top:-4px;bottom:-4px;width:3px;border-radius:2px;background:var(--ink)}
.ar-lg i.p i.t::before{content:'';position:absolute;left:50%;top:-4px;width:7px;height:7px;margin-left:-3.5px;background:var(--ink);transform:rotate(45deg)}
.ar-list{border-top:1px solid var(--hair)}
.ar-row{border-bottom:1px solid var(--hair)}
.ar-row summary{list-style:none;display:grid;grid-template-columns:minmax(0,260px) minmax(0,1fr) 104px 16px;gap:16px;align-items:center;padding:14px 0;cursor:pointer;color:var(--ink)}
.ar-row summary::-webkit-details-marker{display:none}
.ar-row summary:hover .ar-n,.ar-row summary:focus-visible .ar-n{color:var(--ink)}
.ar-row summary:focus-visible{outline:1px solid var(--hair2);outline-offset:2px}
.ar-row .ar-n{font-size:15.5px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;transition:color 180ms}
.ar-row summary .ar-n::before{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--c);margin-right:10px;vertical-align:middle;opacity:.85}
.ar-chev{color:var(--ink3);transition:transform 320ms cubic-bezier(.16,1,.30,1)}
.ar-row[open] .ar-chev{transform:rotate(90deg)}
.ar-bar{position:relative;display:block;height:10px;border-radius:5px;background:var(--hair)}
.ar-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:5px;animation:ar-grow 560ms cubic-bezier(.16,1,.30,1) both;animation-delay:calc(var(--k,0)*45ms)}
.ar-bar i.h{background:var(--c);opacity:.92}
.ar-bar i.t{top:-5px;bottom:-5px;width:3px;margin-left:-1.5px;background:var(--ink);border-radius:2px;animation-name:ar-fade}
.ar-bar i.t::before{content:'';position:absolute;left:50%;top:-4px;width:8px;height:8px;margin-left:-4px;background:var(--ink);transform:rotate(45deg)}
.ar-v{display:flex;gap:12px;justify-content:flex-end;align-items:center;font:400 14px 'Geist Mono',ui-monospace,Consolas,monospace}
.ar-v b{font-weight:400;color:var(--ink)}.ar-v em{font-style:normal;color:var(--ink);display:inline-flex;align-items:center;gap:5px}
.ar-v .dm{display:inline-block;width:7px;height:7px;background:var(--ink);transform:rotate(45deg)}
.ar-who{font:13px 'Geist Mono',ui-monospace,Consolas,monospace;color:var(--ink2);white-space:nowrap}.ar-who small{color:var(--ink3);font-size:11px}
.ar-subs{padding:0 0 12px 18px}
.ar-sub{display:grid;grid-template-columns:minmax(0,242px) minmax(0,1fr) 104px 16px;gap:16px;align-items:center;padding:6px 0}
.ar-sub .ar-n{font-size:13.5px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ar-sub .ar-bar{height:6px}.ar-sub .ar-bar i.t{top:-4px;bottom:-4px;width:2px;margin-left:-1px}.ar-sub .ar-bar i.t::before{width:6px;height:6px;margin-left:-3px;top:-3px}.ar-sub .ar-v{font-size:12.5px}
.ar-sub.z .ar-n,.ar-sub.z .ar-v{color:var(--ink3);opacity:.6}
.areas.team .ar-row summary{grid-template-columns:minmax(0,260px) minmax(0,1fr) 104px 92px 16px}
.areas.team .ar-sub{grid-template-columns:minmax(0,242px) minmax(0,1fr) 104px 92px 16px}
.ar-dist{display:block;width:100%;overflow:visible;animation:ar-fade 480ms cubic-bezier(.16,1,.30,1) both}
.ar-dist .tr{fill:var(--hair)}
.ar-dist .ar-pk{stroke:var(--ink);stroke-width:2;cursor:pointer}
.ar-dist .ar-pk:hover{stroke-opacity:1;stroke-width:3.5}
.ar-dist .ar-mean{stroke:var(--ink);stroke-width:1.4;opacity:.9;pointer-events:none}
.ar-dist .ar-mean.e{stroke-dasharray:2 2;opacity:.7}
.ar-lg i.d{display:inline-block;width:26px;height:8px;border-radius:4px;background:linear-gradient(90deg,rgba(169,173,177,.95),rgba(169,173,177,.1))}
.ar-lg .lg-d small{color:var(--ink3);font-size:11.5px}
.ar-lg i.k{position:relative;display:inline-block;width:20px;height:12px}
.ar-lg i.k i{position:absolute;width:2px;height:7px;background:var(--ink)}
.ar-lg i.k i:nth-child(1){left:2px;top:0}.ar-lg i.k i:nth-child(2){left:9px;top:4px}.ar-lg i.k i:nth-child(3){left:15px;top:1px;opacity:.5}
.ar-lg i.m{display:inline-block;width:2px;height:14px;background:var(--ink)}
.areas.calc .ar-bar{animation:ar-wait 1.8s cubic-bezier(.45,0,.25,1) infinite;animation-delay:calc(var(--k,0)*120ms)}
@keyframes ar-grow{from{width:0}}
@keyframes ar-fade{from{opacity:0}}
@keyframes ar-blink{0%,100%{opacity:.25}50%{opacity:1}}
@keyframes ar-wait{0%,100%{opacity:.55}50%{opacity:1}}
@media (max-width:720px){.ar-row summary{grid-template-columns:minmax(0,1fr) 92px 16px;row-gap:8px}.ar-row summary .ar-bar{grid-column:1/-1;grid-row:2}.ar-sub{grid-template-columns:minmax(0,1fr) 92px 16px;row-gap:6px}.ar-sub .ar-bar{grid-column:1/-1;grid-row:2}.ar-row summary .ar-dist,.ar-sub .ar-dist{grid-column:1/-1;grid-row:2}.areas.team .ar-row summary{grid-template-columns:minmax(0,1fr) 92px 56px 16px}.areas.team .ar-sub{grid-template-columns:minmax(0,1fr) 92px 56px 16px}.ar-who small{display:none}}
@media (prefers-reduced-motion:reduce){.ar-bar i,.ar-dots i,.areas.calc .ar-bar,.ar-dist{animation:none!important}.ar-chev{transition:none}}
`

// ── 0.6.2: the whole population in one team row ─────────────────────────────────────────────────────────
//   Ocupación: one bar per person, all from 0, each with a low alpha a (see below). Where c people
//   reach, n overlapping bars read 1-(1-a)^c, so the row is drawn as at most 101 steps instead of n rectangles: more
//   intense = more people get there.
//   Expertise: one tick per person at their value (0 is left out); ticks on the same value stack in up to 5 levels,
//   then shift slightly right. Hover: name and value; click: their sheet (data-pk, handled by the portal script).
//   Thin lines: the means (Ocupación solid, Expertise dashed), over everyone in the scope.
// Self-contained on purpose: AREAS_JS copies its source with toString(), so it reads no outer name and has no named
// inner function (a bundler could wrap those in a helper the page does not have).
export type DistPerson = { h: number; p: number; name: string; k: number }
export function areasDist(list: readonly DistPerson[], color: string, big: boolean, ocup: string, expert: string, aria?: string): string {
  const n = list.length
  const bh = big ? 10 : 6, tk = big ? 7 : 6, y0 = bh + 4
  // Alpha per bar so that the whole scope stacked reaches 0.92 (ceiling 0.6 for one person, floor 0.004). 1/√n
  // saturates once about 2√n people overlap (37 of 300) and the gradient is lost; this keeps it proportional.
  const a = Math.max(0.004, Math.min(0.6, 1 - Math.pow(0.08, 1 / Math.max(1, n))))
  const ta = Math.max(0.35, Math.min(0.95, 2.5 / Math.sqrt(Math.max(1, n)))).toFixed(2)
  const hs = list.map(x => Math.max(0, Math.min(100, Math.round(x.h || 0)))).sort((x, y) => x - y)
  let occ = '', prev = 0, sumH = 0, sumP = 0
  hs.forEach((v, i) => {
    sumH += v
    if (v > prev) { occ += '<rect x="' + prev + '%" y="0" width="' + (v - prev) + '%" height="' + bh + '" fill="' + color + '" fill-opacity="' + (1 - Math.pow(1 - a, n - i)).toFixed(3) + '"/>'; prev = v }
  })
  const marks = list.map(x => ({ x, b: Math.max(0, Math.min(100, Math.round(x.p || 0))) })).sort((m, o) => m.b - o.b)
  marks.forEach(m => { sumP += m.b })
  const shown = marks.filter(m => m.b > 0)
  const count = new Map<number, number>()
  shown.forEach(m => { count.set(m.b, (count.get(m.b) ?? 0) + 1) })
  let levels = 1
  count.forEach(c => { levels = Math.max(levels, Math.min(5, c)) })
  const h = y0 + (levels - 1) * 3 + tk + 2
  const seen = new Map<number, number>()
  let ticks = ''
  shown.forEach(m => {
    const j = seen.get(m.b) ?? 0
    seen.set(m.b, j + 1)
    const xp = Math.min(100, m.b + Math.floor(j / levels) * 0.45).toFixed(2), y = y0 + (j % levels) * 3
    const tip = (m.x.name + '\n' + expert + ' ' + m.b + ' · ' + ocup + ' ' + Math.max(0, Math.min(100, Math.round(m.x.h || 0)))).replace(/[&<>"]/g, c => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&quot;'))
    ticks += '<line class="ar-pk" data-pk="' + m.x.k + '" data-tip="' + tip + '" x1="' + xp + '%" x2="' + xp + '%" y1="' + y + '" y2="' + (y + tk) + '" stroke-opacity="' + ta + '"/>'
  })
  const mh = n ? sumH / n : 0, mp = n ? sumP / n : 0
  const means = n === 0 ? '' : '<line class="ar-mean" x1="' + mh.toFixed(1) + '%" x2="' + mh.toFixed(1) + '%" y1="-3" y2="' + (bh + 3) + '"/>' + (shown.length ? '<line class="ar-mean e" x1="' + mp.toFixed(1) + '%" x2="' + mp.toFixed(1) + '%" y1="' + (y0 - 1) + '" y2="' + (h - 1) + '"/>' : '')
  // `aria` is the language's template ({n} {ocup} {a} {expert} {b}); without it the label is only numbers and the two names.
  const vals: Record<string, string | number> = { n, ocup, expert, a: Math.round(mh), b: Math.round(mp) }
  const label = aria ? aria.replace(/\{(\w+)\}/g, (hit: string, key: string) => (vals[key] === undefined ? hit : String(vals[key]))) : n + ' · ' + ocup + ' ' + Math.round(mh) + ' · ' + expert + ' ' + Math.round(mp)
  return '<svg class="ar-dist" height="' + h + '" role="img" aria-label="' + label + '"><rect class="tr" x="0" y="0" width="100%" height="' + bh + '"/>' + occ + means + ticks + '</svg>'
}

// Browser side, loaded BEFORE the portal script (0.6.1). It defines window.X100_AREAS:
//   person(view, title, about) → the same section as areasSection, without evidence (another person's sheet);
//   team(people, keyOf)        → the inside of areasTeamSection, over the people of the filtered scope; 0.6.2: every
//                                row shows the whole population (areasDist) and keyOf(person) gives the click target.
// It also handles «Expandir / Colapsar todo» for every table, also the ones injected later with innerHTML (one
// delegated listener on document). 0.6.1: the bars no longer wait for an observer (0.6.0 paused the area bars until
// a class that nobody set: only the subarea bars were drawn).
// The data (names, colors, seniority bands per subarea) comes from the JSON tag «areas-meta» (areasMeta()).
export const AREAS_JS = String.raw`(() => {
  const M = (() => { try { return JSON.parse(document.getElementById('areas-meta').textContent || '{}') } catch (e) { return {} } })()
  const A = M.areas || [], S = M.subs || [], ANC = M.anchors || [], BANDS = M.bands || {}, BAND = M.band || []
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const pct = n => Math.max(0, Math.min(100, Math.round(n || 0)))
  const HACE = M.ocup || '', PIENSA = M.expert || ''
  // The interface words of the language in force (areasMeta().txt): nothing visible is written in this script.
  const X = M.txt || {}, XP = X.perfil || {}, XE = X.equipo || {}
  const fmt = (s, v) => String(s == null ? '' : s).replace(/\{(\w+)\}/g, (m, k) => (v[k] === undefined ? m : String(v[k])))
  const PERFIL = { especialista: XP.especialista, generalista: XP.generalista, 'en formación': XP.enFormacion }
  const bubble = t => '<i class="info" tabindex="0">i<em><ul class="tb">' + String(t || '').split('\n').filter(Boolean).map(l => '<li>' + esc(l) + '</li>').join('') + '</ul></em></i>'
  const chev = '<svg class="ar-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
  const bar = (h, p, k) => '<span class="ar-bar" style="--k:' + k + '" role="img" aria-label="' + esc(HACE + ' ' + h + ', ' + PIENSA + ' ' + p) + '"><i class="h" style="width:' + pct(h) + '%"></i>' + (p > 0 ? '<i class="t" style="left:' + pct(p) + '%"></i>' : '') + '</span>'
  const vals = (h, p) => '<span class="ar-v"><b data-tip="' + HACE + '">' + pct(h) + '</b><em data-tip="' + PIENSA + '"><i class="dm"></i>' + pct(p) + '</em></span>'
  const lvl = (score, sub) => { const b = BANDS[sub] || BAND; const at = b.findIndex((x, i) => score >= x[0] && (score < x[1] || i === 4)); return at < 0 ? 0 : at }
  const subRows = rows => rows.map((r, k) => '<div class="ar-sub' + (r.h === 0 && r.p === 0 ? ' z' : '') + '"' + (r.id ? ' data-sub="' + r.id + '"' : '') + (r.tip ? ' data-tip="' + esc(r.tip) + '"' : '') + '><span class="ar-n">' + esc(r.name) + '</span>' + (r.viz || bar(r.h, r.p, k)) + vals(r.h, r.p) + (r.extra || '') + '</div>').join('')
  const row = (a, k, h, p, subs, extra, viz) => '<details class="ar-row" open style="--c:' + a.color + '" data-area="' + a.id + '"><summary><span class="ar-n">' + esc(a.name) + '</span>' + (viz || bar(h, p, k)) + vals(h, p) + (extra || '') + chev + '</summary><div class="ar-subs">' + subRows(subs) + '</div></details>'
  const ctl = '<div class="ar-ctl">' + (M.legend || '') + (M.evo || '') + (M.tools || '') + '</div>'
  const ctlTeam = '<div class="ar-ctl">' + (M.legendTeam || '') + (M.evo || '') + (M.tools || '') + '</div>'
  const calc = small => '<div class="ar-perfil calc"><small>' + small + '</small><b>' + XP.calculando + '</b><span class="ar-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>'
  const byPair = (x, y) => y.h - x.h || y.p - x.p
  const two = (o, id) => (o && o[id]) || [0, 0]
  const person = (view, title, about) => {
    const ready = !!(view && view.listo), a = (view && view.a) || {}, s = (view && view.s) || {}
    const order = A.slice().sort((x, y) => (two(a, y.id)[0] - two(a, x.id)[0]) || (two(a, y.id)[1] - two(a, x.id)[1]))
    const rows = order.map((area, k) => {
      const subs = S.filter(sub => sub.area === area.id).map(sub => {
        const v = two(s, sub.id), h = v[0], p = v[1]
        return { id: sub.id, name: sub.name, h, p, tip: h === 0 && p === 0 ? '' : HACE + ': ' + (ANC[lvl(h, sub.id)] || '') + ' (' + pct(h) + ')\n' + PIENSA + ': ' + (ANC[lvl(p, sub.id)] || '') + ' (' + pct(p) + ')' }
      }).sort(byPair)
      const v = two(a, area.id)
      return row(area, k, v[0], v[1], subs, '')
    }).join('')
    let head = calc(XP.titulo)
    if (ready) {
      const names = (view.fuertes || []).map(id => (A.find(x => x.id === id) || { name: id }).name)
      const where = names.length === 0 ? '' : view.perfil === 'especialista' ? fmt(XP.en, { areas: names.join(XP.y) }) : fmt(XP.fuertes, { n: names.length })
      head = '<div class="ar-perfil"><small>' + XP.titulo + '</small><b>' + (PERFIL[view.perfil] || '') + '</b>' + (where ? '<span>' + esc(where) + '</span>' : '') + '</div>'
    }
    return '<section class="areas in' + (ready ? '' : ' calc') + '"><div class="ar-head"><h3>' + esc(title) + bubble(about) + '</h3>' + head + '</div>' + ctl + '<div class="ar-list">' + rows + '</div></section>'
  }
  // 0.6.2: the whole population in every team row (areasDist, copied from hooks/areas-view.ts), drawn once per redraw.
  const areasDist = ${areasDist.toString()}
  const dist = (list, color, big) => areasDist(list, color, big, HACE, PIENSA, M.distAria)
  // Same math as teamAreas (hooks/areas-view.ts): the people whose calculation is ready, rounded means, strong and master.
  // keyOf(person) → its index in the portal (for the click); without it, no click.
  const team = (all, keyOf) => {
    const people = all.filter(p => p.areas && p.areas.listo)
    const keys = people.map(p => keyOf ? keyOf(p) : -1)
    const pop = get => people.map((p, i) => { const v = get(p.areas) || [0, 0]; return { h: v[0], p: v[1], name: p.nombre || '', k: keys[i] } })
    const mean = get => { if (!people.length) return [0, 0]; const t = people.reduce((acc, p) => { const v = get(p.areas) || [0, 0]; return [acc[0] + v[0], acc[1] + v[1]] }, [0, 0]); return [Math.round(t[0] / people.length), Math.round(t[1] / people.length)] }
    const master = get => { const best = people.slice().sort((x, y) => get(y.areas) - get(x.areas))[0]; return !best || get(best.areas) === 0 ? null : best.nombre }
    const items = A.map(area => ({ area, mean: mean(x => (x.a || {})[area.id]), strong: people.filter(p => (p.areas.fuertes || []).indexOf(area.id) >= 0).length, master: master(x => two(x.a, area.id)[0]),
      subs: S.filter(sub => sub.area === area.id).map(sub => ({ sub, mean: mean(x => (x.s || {})[sub.id]), master: master(x => two(x.s, sub.id)[0]) })) }))
    const rows = items.slice().sort((x, y) => y.mean[0] - x.mean[0] || y.strong - x.strong).map((it, k) => {
      const subs = it.subs.map(x => ({ id: x.sub.id, name: x.sub.name, h: x.mean[0], p: x.mean[1], viz: people.length ? dist(pop(y => (y.s || {})[x.sub.id]), it.area.color, false) : '', tip: x.master === null ? '' : fmt(XE.master, { nombre: x.master }) })).sort(byPair)
      const extra = '<span class="ar-who" data-tip="' + esc(it.master === null ? XE.sinMaster : fmt(XE.master, { nombre: it.master })) + '">' + it.strong + '<small> ' + XE.fuertes + '</small></span>'
      return row(it.area, k, it.mean[0], it.mean[1], subs, extra, people.length ? dist(pop(y => (y.a || {})[it.area.id]), it.area.color, true) : '')
    }).join('')
    const esp = people.filter(p => p.areas.perfil === 'especialista').length, gen = people.filter(p => p.areas.perfil === 'generalista').length
    const head = people.length === 0 ? calc(XP.equipo) : '<div class="ar-perfil"><small>' + fmt(people.length === 1 ? XE.unaPersona : XE.variasPersonas, { n: people.length }) + '</small><b>' + esp + ' · ' + gen + '</b><span>' + XP.especialistasGeneralistas + '</span></div>'
    return { calc: people.length === 0, html: '<div class="tw-k">' + XE.soloAdmins + '</div><div class="ar-head"><h3>' + esc(M.teamTitle || '') + bubble(M.teamAbout || '') + '</h3>' + head + '</div>' + ctlTeam + '<div class="ar-list">' + rows + '</div>' }
  }
  window.X100_AREAS = { person, team, ids: { a: A, s: S, o: HACE, e: PIENSA } }
  // «Expandir todo» / «Colapsar todo»: one listener for every table, present or injected later.
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('.ar-all') : null
    if (!b) return
    const box = b.closest('.areas'); if (!box) return
    box.querySelectorAll('details.ar-row').forEach(d => { d.open = b.dataset.ar === 'open' })
  })
})()`

// The ranking column's own styles.
export const AREAS_TABLE_CSS = `td.ar-c{white-space:nowrap;font-size:13.5px;color:var(--ink2)}td.ar-c i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:8px;vertical-align:middle;opacity:.85}td.ar-c .n{font-family:'Geist Mono',ui-monospace,Consolas,monospace;color:var(--ink);margin-left:4px}td.ar-c.dash{color:var(--ink3)}`

// What the page renderer needs: names, colors, the seniority bands per subarea (cuts in force) and the team texts.
export const areasMeta = () => ({
  areas: AREAS.map(area => ({ id: area.id, name: areaName(area.id), short: areaShort(area.id), color: area.color })),
  subs: SUBAREAS.map(sub => ({ id: sub.id, name: subName(sub.id), area: sub.area })),
  anchors: anchorNames(),
  band: cutsFor().bands,
  bands: Object.fromEntries(SUBAREAS.map(sub => [sub.id, cutsFor(sub.id).bands])),
  tools: areasTools(),
  evo: evoSwitch('areas'),
  legend: areasLegendThem(),
  legendTeam: areasLegendTeam(),
  ocup: ocupacion(),
  expert: expertise(),
  teamTitle: areasTeamTitle(),
  teamAbout: areasTeamAbout(),
  // What the page script writes itself: the aria-label template of the distribution and the profile / team words.
  distAria: t().areas.ariaDist,
  txt: { perfil: t().areas.perfil, equipo: t().areas.equipo },
})

// Everything the portal needs in one call: styles, the data as JSON and the script (before PORTAL_JS).
export const areasAssets = () => {
  const json = JSON.stringify(areasMeta()).replace(/</g, '\\u003c')
  return { css: AREAS_CSS + AREAS_TABLE_CSS, head: `<script type="application/json" id="areas-meta">${json}</script>\n<script>\n${AREAS_JS.replace(/^[ \t]*\/\/.*\r?\n/gm, '')}\n</script>` }
}
