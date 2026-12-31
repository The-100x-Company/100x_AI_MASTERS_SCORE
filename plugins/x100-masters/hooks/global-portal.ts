// The «100x» tab of the portal (0.7.1): the company's ranking one level up. The global figures (global.ts) are put in
// the very shape the company's ranking draws (`Team`): once with every client organization as a row, and once per
// organization with its people («Usuario NN»). The page paints them with the ranking's own pane and script, so the
// three levels (organizations → an organization's ranking → a person's sheet) are the ranking itself.
// It exists only when the caller passes a computed `Global`, i.e. on a computer that holds 100x's private key; without
// it the page carries neither the tab nor one byte of global data. Pure: no `$`, no clock, no key.
import type { Team, TeamPerson } from '../types'
import { calculaMedias } from './equipo'
import { fmt, t } from './i18n'
import type { Global, Organizacion, Persona } from './global'
import { etiquetaPerfil } from './perfil'
import { levelName } from './rubric'

export const TAB_100X = '100x'
// The title of the organizations' ranking, in the language in force (read when drawn, never at import).
export const ranking100x = () => t().global.ranking100x

// The tab's state lives in the URL hash: `#100x?org=<id>&persona=<NN>&orden=<column>&dir=asc|desc`. The level is what
// the hash names: nothing = the organizations, `org` = that organization's ranking, `org` + `persona` = that person's
// sheet. These two pure functions are the only source: the page gets their own text (HASH_JS) and the test runs them
// here. `orden` is a column key of the ranking's table («now», «nombre», «cat:valor», «dim:criterios»); empty = the
// ranking's own order (the measure, from the highest). A name column starts A to Z and a number from the highest; a
// state at its default leaves the hash short.
// 0.8.0: `nivel` = the level filter, the number 1-10 of a rank («Todos» = absent). The company's own ranking keeps its
// state the same way: `#ranking?nivel=7&orden=real&dir=desc`, and a person's sheet `#ranking/m-3?nivel=7`.
export type Estado100x = { tab: string; org: string | null; persona: string | null; orden: string | null; dir: string; nivel: string | null }
const xDirOf = (col: string | null) => (col === 'nombre' ? 'asc' : 'desc')
export const parseHash = (hash: string): Estado100x => {
  const raw = String(hash || '').replace(/^#/, '')
  const q = raw.indexOf('?')
  const params = new URLSearchParams(q < 0 ? '' : raw.slice(q + 1))
  const col = params.get('orden')
  const orden = col !== null && /^[a-z]+(:[a-z0-9_/-]+){0,2}$/i.test(col) ? col : null
  const dir = params.get('dir')
  const org = params.get('org') || null
  const who = params.get('persona')
  const lvl = params.get('nivel')

  return { tab: q < 0 ? raw : raw.slice(0, q), org, persona: org !== null && who !== null && /^[0-9]{1,6}$/.test(who) ? who : null, orden, dir: dir === 'asc' || dir === 'desc' ? dir : xDirOf(orden), nivel: lvl !== null && /^([1-9]|10)$/.test(lvl) ? lvl : null }
}
export const serHash = (state: Estado100x): string => {
  const params = new URLSearchParams()
  if (state.org) params.set('org', state.org)
  if (state.org && state.persona) params.set('persona', state.persona)
  if (state.nivel) params.set('nivel', state.nivel)
  if (state.orden) params.set('orden', state.orden)
  if (state.dir && state.dir !== xDirOf(state.orden)) params.set('dir', state.dir)
  const text = params.toString()

  return '#' + state.tab + (text === '' ? '' : '?' + text)
}
// The company ranking's own hash: `member` = the index of the person whose sheet is open (null = the table).
export type EstadoRanking = { member: string | null; nivel: string | null; orden: string | null; dir: string }
export const parseRank = (hash: string): EstadoRanking | null => {
  const raw = String(hash || '').replace(/^#/, '')
  const q = raw.indexOf('?')
  const head = q < 0 ? raw : raw.slice(0, q)
  const found = /^ranking(?:[/]m-([0-9]{1,6}))?$/.exec(head)
  if (found === null) return null
  const params = new URLSearchParams(q < 0 ? '' : raw.slice(q + 1))
  const col = params.get('orden')
  const orden = col !== null && /^[a-z]+(:[a-z0-9_/-]+){0,2}$/i.test(col) ? col : null
  const dir = params.get('dir')
  const lvl = params.get('nivel')

  return { member: found[1] === undefined ? null : found[1], nivel: lvl !== null && /^([1-9]|10)$/.test(lvl) ? lvl : null, orden, dir: dir === 'asc' || dir === 'desc' ? dir : xDirOf(orden) }
}
export const serRank = (state: EstadoRanking): string => {
  const params = new URLSearchParams()
  if (state.nivel) params.set('nivel', state.nivel)
  if (state.orden) params.set('orden', state.orden)
  if (state.dir && state.dir !== xDirOf(state.orden)) params.set('dir', state.dir)
  const text = params.toString()

  return '#ranking' + (state.member === null ? '' : '/m-' + state.member) + (text === '' ? '' : '?' + text)
}
// Page JavaScript. The helper is named here so the functions' text finds it by the same name.
export const HASH_JS = `const xDirOf = ${xDirOf.toString()}
const parseHash = ${parseHash.toString()}
const serHash = ${serHash.toString()}
const parseRank = ${parseRank.toString()}
const serRank = ${serRank.toString()}
const etiquetaPerfil = ${etiquetaPerfil.toString()}`

// A row of the organizations' ranking: the organization where the company's ranking has a person. `org` = the id the
// URL names, `activos` = how many people stand behind the figures.
export type FilaOrg = TeamPerson & { org: string; activos: number }
// A person of an organization's ranking. `nn` = the digits of «Usuario NN», what the URL names.
// 0.10: `nom` = the person's own name when their copy carries it (shown instead of «Usuario NN»).
export type Usuario = TeamPerson & { nn: string; nom?: string }
export type Equipos100x = { raiz: Team; orgs: { id: string; fila: FilaOrg; team: Team }[] }

const round1 = (value: number) => Math.round(value * 10) / 10
// The copy carries one level per metric (today's): the pair's real level stays empty and is not drawn.
const pairs = (niveles: Record<string, number>): Record<string, [number | null, number | null]> => Object.fromEntries(Object.entries(niveles).map(([id, level]) => [id, [round1(level), null]]))
// What the anonymous copy never carries stays empty: days and license. Since schema /6 it carries the real level, the DNA
// column and the profile; from a copy /5 those arrive null and the page draws «—».
const blank = { dias: null as unknown as number, yo: false }

const usuarioDe = (person: Persona): Usuario => ({
  ...blank,
  ...(person.historia === undefined ? {} : { historia: person.historia }),
  nombre: person.nombre ?? person.usuario,
  dia: person.dia,
  nn: person.usuario.replace(/[^0-9]/g, ''),
  ...(person.nombre === undefined ? {} : { nom: person.nombre }),
  ...(person.combinado === undefined ? {} : { combinado: person.combinado }),
  puntaje: person.puntaje,
  nivel: person.nivel,
  categorias: person.categorias,
  metricas: pairs(person.niveles),
  potencial: person.potencial === null ? null : { puntaje: person.potencial.puntaje, confianza: person.potencial.confianza },
  talento: person.talento === null ? null : { listo: true, par: person.talento.par, top: person.talento.top, puntajes: {} },
  perfil: person.perfil,
})

const filaDe = (org: Organizacion): FilaOrg => {
  const puntaje = round1(org.media ?? 0)

  return { ...blank, ...(org.historia === undefined ? {} : { historia: org.historia }), potencial: org.real === null ? null : { puntaje: round1(org.real) }, nombre: org.org, org: org.id, activos: org.activos, puntaje, nivel: levelName(puntaje), categorias: org.categorias, metricas: pairs(org.niveles) }
}

const byScore = (a: TeamPerson, b: TeamPerson) => b.puntaje - a.puntaje || (a.nombre < b.nombre ? -1 : a.nombre > b.nombre ? 1 : 0)

// Both levels count the same people: whoever scored in the last 30 days (global.ts «active»). An organization with
// nobody active has no figure to rank and is left out. Means and «master» come from the company ranking's own function.
export const equiposGlobal = (global: Global): Equipos100x => {
  const orgs = global.organizaciones
    .filter(org => org.activos > 0 && org.media !== null)
    .map(org => {
      const personas = org.personas.filter(person => person.activa).map(usuarioDe).sort(byScore)
      const team: Team = { empresa: org.org, ranking: fmt(t().global.rankingOrg, { org: org.org }), admin: true, anonimo: true, corte: '', personas, ...calculaMedias(personas) }

      return { id: org.id, fila: filaDe(org), team }
    })
    .sort((a, b) => byScore(a.fila, b.fila))
  const filas = orgs.map(item => item.fila)
  const raiz: Team = { empresa: '100x', ranking: ranking100x(), admin: true, anonimo: true, organizaciones: true, corte: '', personas: filas, ...calculaMedias(filas), ...(global.omitidas > 0 ? { omitidas: global.omitidas } : {}) }

  return { raiz, orgs }
}
