// Idiomas del mod (0.8.0, trabajo 1): registro de lenguas, detección y acceso a los textos.
// Para agregar un idioma: ver hooks/i18n/0A_LEEME.md (una línea en LENGUAS y otra en CONTENIDOS).
import { contenidoEn } from './contenido.en'
import { contenidoEs } from './contenido.es'
import { en } from './en'
import { es } from './es'
import type { Contenido, Idioma, Textos } from './tipos'

export type { Contenido, Idioma, Textos } from './tipos'
export { IDIOMAS } from './tipos'

// El registro: agregar `pt` o `fr` es una línea aquí y otra en CONTENIDOS. Lo no registrado cae a español.
export const LENGUAS: Partial<Record<Idioma, Textos>> = { es, en }
// El contenido largo se arma al primer uso (el español se deriva de las fuentes: no hay que cargarlo al importar).
const CONTENIDOS: Partial<Record<Idioma, () => Contenido>> = { es: contenidoEs, en: contenidoEn }
const hechos: Partial<Record<Idioma, Contenido>> = {}

// Nombre de cada idioma en el idioma mismo, y en español (para pedirle al modelo que escriba en él).
export const NOMBRE_IDIOMA: Record<Idioma, string> = { es: 'Español', en: 'English', pt: 'Português', fr: 'Français' }
const NOMBRE_PARA_MODELO: Record<Idioma, string> = { es: 'español', en: 'English', pt: 'português', fr: 'français' }
const LOCALE: Record<Idioma, string> = { es: 'es-MX', en: 'en-US', pt: 'pt-BR', fr: 'fr-FR' }

export const registrados = (): Idioma[] => (Object.keys(LENGUAS) as Idioma[]).filter(id => LENGUAS[id] !== undefined && CONTENIDOS[id] !== undefined)
export const esIdioma = (valor: unknown): valor is Idioma => typeof valor === 'string' && registrados().includes(valor as Idioma)
export const localeDe = (idioma: Idioma = actual) => LOCALE[idioma]
// «English»: el nombre que se le da al modelo para que escriba en ese idioma lo que la persona lee.
export const nombreParaModelo = (idioma: Idioma = actual) => NOMBRE_PARA_MODELO[idioma]

// ── Detección ───────────────────────────────────────────────────────────────────────────────────────────────────
// Un código («es», «pt-BR», «fr_CA.UTF-8») o un nombre («spanish», «português», «Français») a un idioma del mod.
// `undefined` si no se reconoce o es el locale neutro (C, POSIX); `null` si la señal viene vacía.
const ALIAS: Record<string, Idioma | 'otro'> = {
  es: 'es', spanish: 'es', español: 'es', espanol: 'es', castellano: 'es', castellà: 'es',
  en: 'en', english: 'en', inglés: 'en', ingles: 'en',
  pt: 'pt', portuguese: 'pt', português: 'pt', portugues: 'pt',
  fr: 'fr', french: 'fr', français: 'fr', francais: 'fr', francés: 'fr', frances: 'fr',
}
export const idiomaDeSenal = (senal: string | null | undefined): Idioma | 'otro' | null => {
  if (typeof senal !== 'string') return null
  const limpio = senal.trim().toLowerCase()
  if (limpio === '' || limpio === 'c' || limpio === 'posix' || limpio.startsWith('c.')) return null
  const cabeza = limpio.split(/[-_.@:\s]/)[0] ?? ''
  return ALIAS[cabeza] ?? ALIAS[limpio] ?? 'otro'
}

// Las señales, de la más fuerte a la más débil: el ajuste `language` de Claude Code (en qué idioma te responde Claude),
// luego las variables de entorno del sistema y, al final, el locale del motor (`Intl`). La primera que dice algo decide;
// un idioma sin registrar (alemán, japonés…) cae a español, igual que si nada dijera.
export type Senales = { ajuste?: string | null; entorno?: (string | null | undefined)[]; locale?: string | null }
export const detectaIdioma = (senales: Senales = {}): Idioma => {
  for (const senal of [senales.ajuste, ...(senales.entorno ?? []), senales.locale]) {
    const found = idiomaDeSenal(senal)
    if (found === null) continue
    return found !== 'otro' && esIdioma(found) ? found : 'es'
  }
  return 'es'
}

// ── El idioma de este momento ────────────────────────────────────────────────────────────────────────────────────
// El motor del mod corre un hilo a la vez: el idioma vigente es un valor del módulo. `t()` y `c()` lo leen cuando se
// llaman (nunca al importar: una constante de módulo con texto visible quedaría fija en un idioma).
let actual: Idioma = 'es'
export const idiomaActual = (): Idioma => actual
export const fijaIdioma = (idioma: string | null | undefined): Idioma => (actual = esIdioma(idioma) ? idioma : 'es')
// Corre `fn` con otro idioma y lo devuelve a su sitio (el portal en cada idioma, las pruebas).
export const conIdioma = <T,>(idioma: Idioma, fn: () => T): T => {
  const previo = actual
  actual = esIdioma(idioma) ? idioma : 'es'
  try {
    return fn()
  } finally {
    actual = previo
  }
}

export const t = (idioma: Idioma = actual): Textos => LENGUAS[idioma] ?? es
export const c = (idioma: Idioma = actual): Contenido => {
  const lengua = esIdioma(idioma) ? idioma : 'es'
  return (hechos[lengua] ??= (CONTENIDOS[lengua] ?? contenidoEs)())
}

// Llena los marcadores {x} de un texto: fmt('{n} días', { n: 3 }). Un marcador sin valor queda como está.
export const fmt = (plantilla: string, valores: Record<string, string | number>): string => plantilla.replace(/\{(\w+)\}/g, (hit, clave: string) => (valores[clave] === undefined ? hit : String(valores[clave])))

// Fechas y números en el idioma (nada de 'es-MX' escrito a mano en el resto del código).
export const numero = (valor: number, opciones?: Intl.NumberFormatOptions, idioma: Idioma = actual) => valor.toLocaleString(LOCALE[idioma], opciones)
export const fecha = (valor: Date | number, opciones: Intl.DateTimeFormatOptions, idioma: Idioma = actual) => new Date(valor).toLocaleDateString(LOCALE[idioma], opciones)
