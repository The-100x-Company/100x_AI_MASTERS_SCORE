// Animated line icons and colors for the 11 talent archetypes («Tu AI Score by The 100x Co»).
// Pure strings: 24x24 viewBox, stroke-based, SMIL animation looping every 5 s. No ids, gradients or scripts,
// so an icon can repeat many times on one page. Usable standalone (HTML) or nested inside another <svg> (x, y).
import { t } from './i18n'
import type { ArchetypeId } from './talent'

// Matte family of the 100x design system (dark theme): soft, low-chroma hues, readable on #0D0E11.
// Taken from dataviz.categorica and the reserve family; violet, sage, orchid and aqua extend it in the same chroma.
export const ARCHETYPE_COLOR: Record<ArchetypeId, string> = {
  builder: '#C69356',
  data: '#84C0E4',
  investigator: '#A493D0',
  governance: '#5BB19B',
  architect: '#94B27E',
  planner: '#8E9DD6',
  strategist: '#DD9AB9',
  catalyst: '#D67D5E',
  creative: '#C48BC2',
  connector: '#6DB6B9',
  learner: '#E3B25A',
}

const LOOP = 'dur="5s" repeatCount="indefinite"'
const EASE = '0.37 0 0.25 1'

const keys = (n: number, kt?: number[]): number[] => kt ?? Array.from({ length: n }, (_, i) => i / (n - 1))

const spline = (n: number): string => `calcMode="spline" keySplines="${Array(n - 1).fill(EASE).join(';')}"`

// <animate> on one attribute, smooth between values.
const an = (attr: string, values: string[], kt?: number[]): string =>
  `<animate attributeName="${attr}" values="${values.join(';')}" keyTimes="${keys(values.length, kt).join(';')}" ${spline(values.length)} ${LOOP}/>`

// <animateTransform> with smooth easing.
const at = (type: string, values: string[], kt?: number[]): string =>
  `<animateTransform attributeName="transform" type="${type}" values="${values.join(';')}" keyTimes="${keys(values.length, kt).join(';')}" ${spline(values.length)} ${LOOP}/>`

const BODY: Record<ArchetypeId, (c: string) => string> = {
  // Gear: 8 teeth turn one tooth-step (45 deg) and hold; the jump back is visually identical.
  builder: () =>
    `<g><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/><circle cx="12" cy="12" r="6.4"/><circle cx="12" cy="12" r="2.2"/>` +
    `<animateTransform attributeName="transform" type="rotate" values="0 12 12;45 12 12;45 12 12" keyTimes="0;0.7;1" calcMode="spline" keySplines="${EASE};0 0 1 1" ${LOOP}/></g>`,

  // Three bars rising and falling out of phase.
  data: () =>
    `<path d="M3 21.5h18" stroke-width="1.2" opacity=".6"/><g stroke-width="3">` +
    `<line x1="6" y1="19" x2="6" y2="11">${an('y2', ['11', '8', '13', '11'])}</line>` +
    `<line x1="12" y1="19" x2="12" y2="7">${an('y2', ['7', '11', '6', '7'])}</line>` +
    `<line x1="18" y1="19" x2="18" y2="15">${an('y2', ['15', '11', '13', '15'])}</line></g>`,

  // Magnifying glass sweeping along a small arc.
  investigator: () =>
    `<g><circle cx="10" cy="10" r="5.6"/><path d="M14.2 14.2L20 20"/><path d="M7.6 9.6a2.8 2.8 0 0 1 2.2-2.2" opacity=".7"/>` +
    `${at('translate', ['0 0', '1.5 .5', '.5 2', '-1 1', '0 0'])}</g>`,

  // Shield; the check draws in, then pulses.
  governance: () =>
    `<path d="M12 3l7.5 3v5.5c0 4.5-3.2 7.9-7.5 9.5-4.3-1.6-7.5-5-7.5-9.5V6z"/>` +
    `<path d="M8.5 12.2l2.5 2.5 4.5-5.2" stroke-dasharray="12" stroke-dashoffset="12">` +
    `<animate attributeName="stroke-dashoffset" values="12;0;0;0;0;12" keyTimes="0;0.2;0.5;0.7;0.9;1" ${spline(6)} ${LOOP}/>` +
    `${an('stroke-width', ['1.6', '1.6', '2.2', '1.6', '1.6'], [0, 0.3, 0.5, 0.7, 1])}</path>`,

  // 2x2 grid: three blocks in place, the fourth slides in and snaps.
  architect: () =>
    `<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/>` +
    `<rect x="13.5" y="13.5" width="7" height="7" rx="1.5">${at('translate', ['4 0', '0 0', '0 0', '4 0'], [0, 0.35, 0.8, 1])}${an('opacity', ['0', '1', '1', '0'], [0, 0.3, 0.8, 1])}</rect>`,

  // Clock whose minute hand ticks 5 times (72 deg each) per loop.
  planner: () =>
    `<circle cx="12" cy="12" r="8.6"/><path d="M12 3.6v1.3M12 19.1v1.3M3.6 12h1.3M19.1 12h1.3" opacity=".7"/><path d="M12 12h3.2"/>` +
    `<path d="M12 12V6.8"><animateTransform attributeName="transform" type="rotate" values="0 12 12;360 12 12" keyTimes="0;1" calcMode="linear" ${LOOP}/></path>`,

  // Compass: the needle swings, then settles to north.
  strategist: () =>
    `<circle cx="12" cy="12" r="9"/><path d="M12 2.8v1.2M12 20v1.2" opacity=".7"/>` +
    `<path d="M12 6.2l2.3 5.8-2.3 5.8-2.3-5.8z">${at('rotate', ['0 12 12', '0 12 12', '28 12 12', '-12 12 12', '5 12 12', '-2 12 12', '0 12 12'], [0, 0.1, 0.3, 0.5, 0.65, 0.8, 1])}</path>` +
    `<circle cx="12" cy="12" r=".6"/>`,

  // Lightning bolt that lifts and flashes.
  catalyst: () =>
    `<g><path d="M13 2.5L5.5 13.5H11l-1 8 8.5-11.5H13z"/>` +
    `${an('opacity', ['0.8', '1', '0.8'])}` +
    `${at('translate', ['0 0', '0 -.8', '0 0'])}</g>`,

  // One big four-point star and two small ones, twinkling.
  creative: () => {
    const star = 'M0-6.5L1.6-1.6 6.5 0 1.6 1.6 0 6.5-1.6 1.6-6.5 0-1.6-1.6z'
    return (
      `<g transform="translate(11 13)"><path d="${star}">${at('scale', ['1', '0.9', '1.05', '1'], [0, 0.4, 0.7, 1])}</path></g>` +
      `<g transform="translate(19 5) scale(.4)" stroke-width="4.5"><path d="${star}">${an('opacity', ['0.35', '0.9', '0.35', '0.35'], [0, 0.3, 0.6, 1])}</path></g>` +
      `<g transform="translate(19 19) scale(.3)" stroke-width="6"><path d="${star}">${an('opacity', ['0.35', '0.35', '0.9', '0.35'], [0, 0.4, 0.75, 1])}</path></g>`
    )
  },

  // Two nodes joined by a link; a pulse travels back and forth.
  connector: (c) =>
    `<circle cx="5" cy="12" r="2.6"/><circle cx="19" cy="12" r="2.6"/><path d="M7.8 12h8.4" opacity=".6"/>` +
    `<circle cx="8" cy="12" r="1.5" fill="${c}" stroke="none">${an('cx', ['8', '16', '8'])}${an('opacity', ['0.9', '0.6', '0.9'])}</circle>`,

  // Light bulb whose glass and rays glow.
  learner: (c) =>
    `<path d="M12 3.5a5.5 5.5 0 0 0-3.2 10c.7.6 1.2 1.4 1.2 2.5v1.5h4V16c0-1.1.5-1.9 1.2-2.5A5.5 5.5 0 0 0 12 3.5z" fill="${c}" fill-opacity=".05">` +
    `${an('fill-opacity', ['0.05', '0.25', '0.05'])}</path><path d="M10 20.5h4"/>` +
    `<path d="M3.6 6.2l1.3.8M20.4 6.2l-1.3.8M2.5 11.5H4M20 11.5h1.5" opacity=".25">${an('opacity', ['0.25', '0.75', '0.25'])}</path>`,
}

export const archetypeIcon = (id: ArchetypeId, size: number, x?: number, y?: number): string => {
  const c = ARCHETYPE_COLOR[id]
  const pos = x !== undefined && y !== undefined ? ` x="${Number(x)}" y="${Number(y)}"` : ''
  const s = Number(size)
  const plane =
    `<circle cx="12" cy="12" r="11" fill="${c}" fill-opacity=".09" stroke="none">` +
    `${an('r', ['10.4', '11.4', '10.4'])}${an('fill-opacity', ['0.07', '0.13', '0.07'])}</circle>`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg"${pos} width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" ` +
    `stroke-width="1.6" stroke-opacity=".92" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${plane}${BODY[id](c)}</svg>`
  )
}

// 0.12: one still icon per business area, in the area's own color (areas.ts). The ranking draws it beside the number.
const AREA_BODY: Record<string, string> = {
  growth: '<path d="M4 14v-4l11-5v14L4 14z"/><path d="M7 15v4h3v-3M18 9.5a3.5 3.5 0 0 1 0 5"/>',
  ventas: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.5-1-1.5-1.5-2.8-1.5-1.600 0-2.800.8-2.800 2.100 0 2.900 5.800 1.400 5.800 4.300 0 1.300-1.300 2.200-3 2.200-1.500 0-2.600-.6-3-1.700M12 6v12"/>',
  producto: '<path d="M12 3.500l7.500 4.200v8.600L12 20.500l-7.500-4.200V7.700z"/><path d="M4.500 7.700L12 12l7.500-4.300M12 12v8.500"/>',
  ingenieria: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.500 5l-3 14"/>',
  operaciones: '<path d="M2.500 6.500h11v10h-11zM13.500 10h4l4 3.500v3h-8z"/><circle cx="7" cy="17.500" r="1.800"/><circle cx="17" cy="17.500" r="1.800"/>',
  talento: '<circle cx="9" cy="8" r="3.200"/><path d="M3 19c0-3.500 2.600-5.500 6-5.500s6 2 6 5.500M16 5.300a3.200 3.200 0 0 1 0 5.400M18 14c2 .8 3 2.600 3 5"/>',
  finanzas: '<path d="M3 9.500L12 4l9 5.500zM5.500 10v7M10 10v7M14 10v7M18.500 10v7M3.500 19.500h17"/>',
  rd: '<path d="M9.500 3.500h5M10.500 3.500v6L5 18.500c-.6 1.100.1 2 1.300 2h11.400c1.200 0 1.900-.9 1.300-2L13.500 9.500v-6M8 15h8"/>',
}
export const areaIcon = (id: string, color: string, size: number): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AREA_BODY[id] ?? ''}</svg>`

// 0.12: one icon per column of the ranking, all different; quiet line, in the text's own color.
const COLUMNA_BODY: Record<string, string> = {
  pos: '<path d="M9.5 4L7.500 20M16.500 4l-2 16M4.500 9h15.500M4 15h15.500"/>',
  persona: '<circle cx="12" cy="8" r="3.800"/><path d="M4.500 20c.5-4 3.500-6 7.500-6s7 2 7.500 6"/>',
  org: '<path d="M5 20.500v-16h9v16M14 9.500h5v11M3 20.500h18M8 8h3M8 12h3M8 16h3"/>',
  real: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H4a3.500 3.500 0 0 0 3.500 4.500M17 5.500h3a3.500 3.500 0 0 1-3.500 4.500M12 14v4M8.500 20.500h7"/>',
  now: '<path d="M3 12h4l2.500-7 5 14 2.500-7h4"/>',
  adn: '<path d="M7 3c0 6 10 6 10 12v6M17 3c0 6-10 6-10 12v6M8.500 6h7M8.500 18h7"/>',
  ocupa: '<rect x="3.500" y="8" width="17" height="11.500" rx="2"/><path d="M9 8V5.500h6V8M3.500 13h17"/>',
  conoce: '<path d="M2.500 9.500L12 5l9.500 4.500L12 14z"/><path d="M6.500 11.500V16c1.500 1.500 3.500 2.200 5.500 2.200s4-.7 5.500-2.200v-4.500M21.500 9.500V15"/>',
  'cat:herramienta': '<path d="M14.500 6.500a4 4 0 0 0 5 5L10 21l-4-4 9.500-9.500a4 4 0 0 1 4-4.500l-2.500 2.500.5 2 2 .5"/>',
  'cat:estructura': '<path d="M12 3.500l8.500 4.500-8.500 4.500L3.500 8zM3.500 12l8.500 4.500 8.500-4.500M3.500 16l8.500 4.500 8.500-4.500"/>',
  'cat:sistema': '<path d="M4 11a8 8 0 0 1 14-4.500L20 8.500M20 4v4.500h-4.500M20 13a8 8 0 0 1-14 4.500L4 15.500M4 20v-4.500h4.500"/>',
  'cat:valor': '<path d="M7 4h10l4 5.500L12 20.500 3 9.500zM3 9.500h18M9 9.500l3 11 3-11"/>',
  impacto: '<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="3.500"/><path d="M11 13L20.500 3.500M17 3.500h3.500V7"/>',
  perfil: '<path d="M5 20V9M12 20V4M19 20v-7M3 20.500h18"/>',
  dia: '<rect x="4" y="5.500" width="16" height="15" rx="2"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>',
  dias: '<path d="M12 3c1 4 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2.500 1.500-3.500 2-5.500 1.500.8 2 1.800 2.300 2.800C12 9 12.500 6 12 3z"/>',
  activos: '<circle cx="8.500" cy="9" r="3"/><circle cx="16.500" cy="10" r="2.400"/><path d="M3 19c.3-3.500 2.500-5 5.500-5s5.200 1.500 5.500 5M15.500 14.500c3 0 4.800 1.300 5.200 4.500"/>',
  consumo: '<ellipse cx="12" cy="6" rx="7.500" ry="2.800"/><path d="M4.500 6v6c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800V6M4.500 12v6c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800v-6"/>',
}
export const COLUMNAS_ICONO = Object.keys(COLUMNA_BODY)
export const columnaIcon = (id: string, size: number): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${COLUMNA_BODY[id] ?? ''}</svg>`

// 0.7.0: «Varias cuentas», two linked hexagons with no text. Marks a person whose profile combines several accounts
// (hooks/equipo.ts); the page puts it beside the name. Static, matte, `currentColor` unless a color is given.
export const variasCuentasIcon = (size: number, color = '#A9ADB1'): string => {
  const s = Number(size)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" class="multi" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${color}" ` +
    `stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${t().perfil.variasCuentas}">` +
    `<path d="M7 7.5l3.9 2.25v4.5L7 16.5l-3.9-2.25v-4.5z"/><path d="M17 7.5l3.9 2.25v4.5L17 16.5l-3.9-2.25v-4.5z"/><path d="M10.9 12h2.2"/></svg>`
  )
}

// 0.7.0: a closed padlock with no text. Beside the ranking's title it counts the rows that do not open with this computer's
// company key (the caller gives the `aria-label`). Static and matte, like «Varias cuentas».
export const candadoIcon = (size: number, color = '#84888E'): string => {
  const s = Number(size)
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" class="lock" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${color}" ` +
    `stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
    `<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`
  )
}
