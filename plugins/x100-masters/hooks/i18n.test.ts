import { expect, test } from 'claude-code/testing'
import { LENGUAS, c, conIdioma, detectaIdioma, esIdioma, fmt, idiomaDeSenal, registrados, t } from './i18n'
import { contenidoEs } from './i18n/contenido.es'
import { portalFiles } from './visuals'
import { syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'

// 0.8.0 (trabajo 1): one dictionary per language, the same keys everywhere. These tests walk every registered language,
// so adding `pt` or `fr` to LENGUAS puts it under the same checks without touching this file.

type Hoja = { ruta: string; valor: string }
// Every string leaf of a dictionary with its path; an array adds its index, so equal paths mean equal shape.
const hojas = (valor: unknown, ruta = ''): Hoja[] => {
  if (typeof valor === 'string') return [{ ruta, valor }]
  if (Array.isArray(valor)) return valor.flatMap((item, i) => hojas(item, `${ruta}[${i}]`))
  if (valor !== null && typeof valor === 'object') return Object.entries(valor).flatMap(([clave, item]) => hojas(item, ruta === '' ? clave : `${ruta}.${clave}`))
  return [{ ruta: `${ruta}#${typeof valor}`, valor: String(valor) }]
}
const marcadores = (texto: string) => [...texto.matchAll(/\{(\w+)\}/g)].map(hit => hit[1]).sort().join(',')

// Same paths in any order (the key order of a dictionary is not part of its shape), paired with Spanish by path.
const pares = (base: Hoja[], otro: Hoja[]) => {
  const porRuta = new Map(otro.map(item => [item.ruta, item.valor]))
  expect([...porRuta.keys()].sort()).toEqual(base.map(item => item.ruta).sort())

  return base.map(item => ({ ruta: item.ruta, es: item.valor, otro: porRuta.get(item.ruta) ?? '' }))
}

// A Spanish word that is also an identifier of the code or of the data (a property, an id of a profile shape) is not text.
const IDENTIFICADORES = new Set(['Generalista'])
// The text as text: not inside an identifier (`.personas`, `variasPersonas`) nor as the key of an object (`"personas":`).
const aparece = (pagina: string, texto: string) => new RegExp(`(?<![\\w.])${texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w]|":)`).test(pagina)

const otros = () => registrados().filter(id => id !== 'es')

test('every registered language carries exactly the keys of Spanish in the interface, with the same placeholders', () => {
  const base = hojas(LENGUAS.es)
  expect(base.length).toBeGreaterThan(300)
  for (const id of otros()) {
    for (const item of pares(base, hojas(LENGUAS[id]))) {
      expect(item.otro.trim() === '' && item.es.trim() !== '' ? `${id}: ${item.ruta} vacío` : '').toBe('')
      expect(marcadores(item.otro) === marcadores(item.es) ? '' : `${id}: ${item.ruta} cambia los marcadores`).toBe('')
    }
  }
})

test('every registered language carries exactly the keys of Spanish in the long content, arrays of the same length', () => {
  const base = hojas(contenidoEs())
  expect(base.length).toBeGreaterThan(1000)
  for (const id of otros()) {
    for (const item of pares(base, hojas(conIdioma(id, () => c())))) {
      expect(item.otro.trim() === '' && item.es.trim() !== '' ? `${id}: ${item.ruta} vacío` : '').toBe('')
      expect(marcadores(item.otro) === marcadores(item.es) ? '' : `${id}: ${item.ruta} cambia los marcadores`).toBe('')
    }
  }
})

test('the portal in each other language has no Spanish left over from the dictionary', () => {
  const team = syntheticTeam(17, true)
  // The portal draws the portal, areas, global and profile dictionaries (the panel and the nudges are other screens).
  const espanol = hojas({ ...LENGUAS.es, panel: {}, nudge: {} }).filter(item => item.valor.length >= 8)
  // A handful of strings that must never appear in the page of another language.
  const conocidas = ['Mostrar más', 'Nivel real', 'Nivel momentáneo', 'Cómo hacerlo', 'Media equipo', 'Master del grupo', 'Mi nivel', 'Tus áreas de negocio', 'Tu ADN de talento', 'Tu superpoder', 'Tu kriptonita', 'Siguiente salto', 'Fortaleza', 'Ocupación', 'Sin datos']
  for (const id of otros()) {
    const page = conIdioma(id, () => portalFiles(syntheticProfile(team), team, syntheticTalent(), 'tu-ai-score', 1)[0]?.content ?? '')
    expect(page).toContain(`<html lang="${id}`)
    const propios = new Set(hojas({ ...LENGUAS[id], panel: {}, nudge: {} }).map(item => item.valor))
    // Exactly the Spanish text is a leak unless this language also writes it that way (brand names, cognates).
    const fugas = espanol.filter(item => !propios.has(item.valor) && !IDENTIFICADORES.has(item.valor) && aparece(page, JSON.stringify(item.valor).slice(1, -1))).map(item => `«${item.valor}» (${item.ruta})`)
    for (const texto of conocidas) if (!propios.has(texto) && aparece(page, texto)) fugas.push(`«${texto}»`)
    expect(fugas.length === 0 ? '' : `${id}: se colaron ${fugas.join(' · ')}`).toBe('')
  }
})

test('the page and its siblings: one file per registered language, the main one in the current language', () => {
  const team = syntheticTeam(5, true)
  const files = portalFiles(syntheticProfile(team), team, syntheticTalent(), 'tu-ai-score', 1)
  for (const id of otros()) expect(files.some(file => file.name === `tu-ai-score.${id}.html`)).toBe(true)
  expect(files[0]?.name).toBe('tu-ai-score.html')
})

test('detection: the Claude setting wins, then the environment, then the locale; an unregistered language falls to Spanish', () => {
  expect(detectaIdioma({})).toBe('es')
  expect(detectaIdioma({ ajuste: 'english' })).toBe('en')
  expect(detectaIdioma({ ajuste: 'English', entorno: ['es_MX.UTF-8'], locale: 'es-MX' })).toBe('en')
  expect(detectaIdioma({ ajuste: null, entorno: [undefined, '', 'en_US.UTF-8'], locale: 'es-MX' })).toBe('en')
  expect(detectaIdioma({ ajuste: '', entorno: [null, null, 'C'], locale: 'en-GB' })).toBe('en')
  expect(detectaIdioma({ ajuste: 'español', locale: 'en-US' })).toBe('es')
  expect(detectaIdioma({ ajuste: 'japanese', locale: 'en-US' })).toBe('es')
  expect(detectaIdioma({ locale: 'de-DE' })).toBe('es')
  expect(idiomaDeSenal('pt-BR')).toBe('pt')
  expect(idiomaDeSenal('Français')).toBe('fr')
  expect(idiomaDeSenal('POSIX')).toBe(null)
  // Portuguese and French are recognized but not registered yet: they read Spanish until their dictionaries land.
  expect(esIdioma('pt')).toBe(registrados().includes('pt'))
  expect(detectaIdioma({ ajuste: 'pt-BR' })).toBe(registrados().includes('pt') ? 'pt' : 'es')
})

test('fmt fills placeholders and leaves unknown ones; t() follows the current language', () => {
  expect(fmt('{n} días de {x}', { n: 3, x: 'uso' })).toBe('3 días de uso')
  expect(fmt('{n} y {z}', { n: 1 })).toBe('1 y {z}')
  expect(conIdioma('en', () => t().comun.sinDato)).toBe(LENGUAS.en?.comun.sinDato)
  expect(conIdioma('es', () => t().comun.sinDato)).toBe(LENGUAS.es?.comun.sinDato)
})
