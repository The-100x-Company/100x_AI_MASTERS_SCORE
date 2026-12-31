// 0.12: what «Mi nivel» draws of the person alone: the readings «Oficio» and «Impacto» beside the score, their results, and the
// second line of the footer: the other AI tools seen on this computer. Those never leave it: no envelope and no artifact carries them.
import type { Historia } from './historia'
import { fmt, t } from './i18n'
import type { Publicado } from './impacto'
import { mejoraDe } from './impacto'
import type { Oficio } from './lecturas'
import type { OtraIA } from './otras'
import { tipList } from './areas-view'

export type Propio = { oficio: Oficio | null; impacto: number | null; resultados: Publicado[]; otras: OtraIA[]; historia?: Historia | null }

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const L = () => t().portal.lecturas
const bubble = (text: string) => `<i class="info" tabindex="0">i<em>${tipList(text)}</em></i>`
const dia = (d: string | null) => (d === null ? '–' : `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}`)
const cifra = (n: number) => n.toLocaleString(t().portal.lecturas.local, { maximumFractionDigits: 2 })

export const LECTURAS_CSS = `.lec{display:flex;gap:clamp(20px,4vw,56px);flex-wrap:wrap;margin-top:6px}
.lec a{color:var(--ink2);text-decoration:none;font-size:14px}.lec a b{color:var(--ink);font-size:22px;font-weight:500;margin-right:8px;font-variant-numeric:tabular-nums}
.ent{margin-top:48px;padding-top:12px;border-top:1px solid var(--hair);display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:12px 56px}
.ent h3{margin:24px 0 10px;font-size:clamp(1.4rem,2.6vw,1.9rem)}
.ent table{width:100%;border-collapse:collapse;font-size:14px}.ent td,.ent th{padding:7px 0;border-bottom:1px solid var(--hair);text-align:left;font-weight:400;white-space:nowrap}.ent th{color:var(--ink3);font-size:12px}
.ent tbody tr{opacity:1}.ent td.n{font-family:inherit}.ent .n{text-align:right;font-variant-numeric:tabular-nums;padding-left:16px}.ent td:first-child{white-space:normal}.ent .no td{color:var(--ink3)}`

export const tiraLecturas = (propio: Propio, nombreSub: (id: string) => string): string => {
  const { oficio, impacto } = propio
  const parts = [
    ...(oficio === null ? [] : [`<a href="#areas"><b>${oficio.puntaje}</b>${esc(fmt(L().oficio, { area: nombreSub(oficio.sub) }))}</a>`]),
    ...(impacto === null ? [] : [`<a href="#impacto"><b>${impacto}</b>${esc(L().impacto)}</a>`]),
  ]

  return parts.length === 0 ? '' : `<div class="lec">${parts.join('')}</div>`
}

const tabla = (heads: string[], rows: { cells: string[]; no?: boolean }[]) =>
  `<table><thead><tr>${heads.map((h, i) => `<th${i === 0 ? '' : ' class="n"'}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr${row.no === true ? ' class="no"' : ''}>${row.cells.map((cell, i) => `<td${i === 0 ? '' : ' class="n"'}>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`

export const seccionesPropias = (propio: Propio): string => {
  const l = L()
  const resultados = propio.resultados.length === 0
    ? ''
    : `<section class="ent" id="impacto"><div><h3>${esc(l.resultados)}${bubble(l.resultadosInfo)}</h3>${tabla(
        [l.indicador, l.base, l.hoy, l.mejora, l.confirman],
        propio.resultados.map(r => {
          const mejora = mejoraDe(r)
          return { cells: [r.unidad === '' ? r.indicador : `${r.indicador} (${r.unidad})`, cifra(r.base), cifra(r.hoy), mejora === null ? '–' : `${mejora > 0 ? '+' : ''}${mejora} %`, String(r.confirmado)], no: r.confirmado === 0 }
        }),
      )}</div></section>`

  return resultados
}

// «Otras IA», under the line of the version: only the tools seen, with their days of the last 60 or, if unknown, the last use.
export const pieOtras = (propio: Propio | null): string => {
  const vistas = (propio?.otras ?? []).filter(otra => otra.estado !== 'no_vista')
  if (vistas.length === 0) return ''
  const una = (otra: OtraIA) => `${L().nombres[otra.id]} ${otra.dias !== null && otra.dias > 0 ? fmt(otra.dias === 1 ? L().unDia : L().variosDias, { n: otra.dias }) : otra.ultimo === null ? L().antes : fmt(L().ultimo, { d: dia(otra.ultimo) })}`

  return `<br>${esc(`${L().otras}: ${vistas.map(una).join(' · ')}`)}${bubble(L().otrasInfo)}`
}
