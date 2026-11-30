// Generates the portal with the synthetic fixture, in one language, with no engine (Node 24 strips the types).
//   node scripts/x100_portal_muestra.mts --lang en [--out C:/100x/zScratch] [--base ai-score-portal-080-en] [--team 17] [--admin 0] [--summary-lang es]
// Writes <out>/<base>.html (the main page, in --lang) plus its data files and one sibling page per other registered
// language. Default: --lang es, --out C:/100x/zScratch, --base ai-score-portal-080-<lang>.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

// Imports in the mod have no extension (the engine resolves them): resolve .ts/.tsx here.
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('.') && !/\.(ts|tsx|js|mjs|json)$/.test(spec)) {
      for (const ext of ['.ts', '.tsx', '/index.ts']) {
        const u = new URL(spec + ext, ctx.parentURL)
        if (existsSync(fileURLToPath(u))) return next(spec + ext, ctx)
      }
    }
    return next(spec, ctx)
  },
})

const arg = (name: string, fallback: string) => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 && process.argv[at + 1] !== undefined ? (process.argv[at + 1] as string) : fallback
}
const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\\/g, '/').replace(/\/$/, '')
const hooks = (f: string) => pathToFileURL(`${root}/plugins/x100-masters/hooks/${f}`).href
const lang = arg('lang', 'es')
const out = arg('out', 'C:/100x/zScratch')
const base = arg('base', `ai-score-portal-080-${lang}`)

const { conIdioma, esIdioma, registrados } = await import(hooks('i18n/index.ts'))
if (!esIdioma(lang)) throw new Error(`idioma no registrado: ${lang} (registrados: ${registrados().join(', ')})`)
const { portalFiles } = await import(hooks('visuals.ts'))
const { syntheticProfile, syntheticTalent, syntheticTeam, syntheticCopias } = await import(hooks('portal.fixture.ts'))
const { calculaGlobal } = await import(hooks('global.ts'))
const hoy = '2026-11-30'
// The sample's summary and advice are written in --lang (as the model writes them in the person's language); `--summary-lang en`
// builds the page in --lang over text generated in another one (the note under the summary and the advice shows). `--admin 0`: a member's view.
const team = syntheticTeam(Number(arg('team', '17')), arg('admin', '1') !== '0', 2, arg('summary-lang', lang))
const global = calculaGlobal(syntheticCopias(hoy), hoy)
const files = conIdioma(lang, () => portalFiles(syntheticProfile(team), team, syntheticTalent(), base, 1, null, global)) as { name: string; content: string }[]
mkdirSync(out, { recursive: true })
for (const file of files) writeFileSync(`${out}/${file.name}`, file.content)
console.log(files.map(file => `${out}/${file.name} ${file.content.length}`).join('\n'))
