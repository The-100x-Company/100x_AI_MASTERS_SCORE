// Lee las señales del idioma en el motor (el único sitio con efectos) y se las pasa a `detectaIdioma`, que es puro.
//  1. `language` de ~/.claude/settings.json: el ajuste de Claude Code con el idioma en que responde Claude («spanish»).
//  2. Variables de entorno LC_ALL, LC_MESSAGES y LANG (macOS y Linux; en Windows suelen no existir).
//  3. `Intl.DateTimeFormat().resolvedOptions().locale`: el locale del sistema que ve el motor (si el motor trae Intl).
// La primera que dice algo decide; cualquier idioma sin registrar cae a español.
import type { EngineInterface } from 'claude-code'
import { detectaIdioma, fijaIdioma, type Idioma } from './index'

const homeOf = (root: string) => root.split(/[\\/]\.claude[\\/]/)[0] ?? root
const sepOf = (home: string) => (/^[A-Za-z]:/.test(home) ? '\\' : '/')

const ajusteDe = (raw: unknown): string | null => {
  try {
    const parsed = JSON.parse(typeof raw === 'string' ? raw : '{}') as { language?: unknown }
    return typeof parsed.language === 'string' ? parsed.language : null
  } catch {
    return null
  }
}

// Función declarada a propósito: el motor sigue `$` dentro de una función importada solo si es una `function`.
export async function leeIdioma($: EngineInterface): Promise<Idioma> {
  const home = homeOf($.plugin.root)
  const ajuste = ajusteDe(await $.fs.read(`${home}${sepOf(home)}.claude${sepOf(home)}settings.json`).catch(() => ''))
  const entorno = [await $.env.get('LC_ALL').catch(() => undefined), await $.env.get('LC_MESSAGES').catch(() => undefined), await $.env.get('LANG').catch(() => undefined)]
  let locale: string | null = null
  try {
    locale = typeof Intl === 'undefined' ? null : Intl.DateTimeFormat().resolvedOptions().locale
  } catch {
    locale = null
  }

  return fijaIdioma(detectaIdioma({ ajuste, entorno, locale }))
}
