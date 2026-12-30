// 0.10.1: the notice of a new version for installs that do not update themselves.
// An install from the `ism-mods` marketplace (github, autoUpdate) gets each version on its own. An install from a zip uploaded to
// claude.ai (Organization settings > Plugins) gets a new version only when the owner uploads the new zip: the mod looks once a day at
// the version published in the `release` branch and, when it is newer, tells the owners and admins (a toast once per version and one
// line in the band). Everyone else sees nothing: the re-upload reaches them by itself.
import type { EngineInterface } from 'claude-code'
import { VERSION } from './version'

export const VERSION_URL = 'https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE/release/plugins/x100-masters/.claude-plugin/plugin.json'
export const VERSION_CADA = 24 * 3_600_000
export type VersionNueva = { at: number; ultima: string | null; avisada?: string }

const partes = (v: string): number[] | null => (/^\d+\.\d+\.\d+$/.test(v.trim()) ? v.trim().split('.').map(Number) : null)

// Pure: `a` is a newer version than `b` (x.y.z; anything else is not newer).
export const esMasNueva = (a: string, b: string): boolean => {
  const x = partes(a)
  const y = partes(b)
  if (x === null || y === null) return false
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0)

  return false
}

// Pure: the install updates itself (from the github marketplace) when its path is under the marketplace's cache folder.
export const seActualizaSola = (root: string): boolean => /[\\/]ism-mods[\\/]/.test(root)

// 0.11: an install made with the one line (marketplace `ai-score`, invita.ts). Claude Code does not update a third party's marketplace by
// itself, so the person is told and one press updates it.
export const porLinea = (root: string): boolean => /[\\/]ai-score[\\/]/.test(root)

// Updates the mod with the very Claude Code that runs this session. It takes effect in the next session.
export async function actualizaMod($: Pick<EngineInterface, 'env' | 'process'>): Promise<boolean> {
  const exe = (await $.env.get('CLAUDE_CODE_EXECPATH').catch(() => undefined)) ?? 'claude'
  for (const orden of [['plugin', 'marketplace', 'update', 'ai-score'], ['plugin', 'update', 'x100-masters@ai-score']]) {
    const run = await $.process.run([exe, ...orden], { timeoutMs: 120_000 }).catch(() => null)
    if (run === null || run.exitCode !== 0) return false
  }

  return true
}

// Pure: the version to announce, or null.
export const aAnunciar = (estado: VersionNueva | undefined, root: string, admin: boolean): string | null =>
  (admin || porLinea(root)) && !seActualizaSola(root) && estado?.ultima != null && esMasNueva(estado.ultima, VERSION) ? estado.ultima : null

// Once a day: the published version. No answer or a bad one keeps what was known.
// A function declaration: the engine follows `$` past an import only into one.
export async function revisaVersion($: Pick<EngineInterface, 'http' | 'store' | 'plugin'>, ahora = Date.now()): Promise<VersionNueva> {
  const antes = ((await $.store.get('versionNueva').catch(() => undefined)) as VersionNueva | undefined) ?? { at: 0, ultima: null }
  if (seActualizaSola($.plugin.root) || ahora - antes.at < VERSION_CADA) return antes
  let ultima = antes.ultima
  try {
    const res = await $.http.fetch(VERSION_URL, { method: 'GET' })
    if (res.ok) {
      const v = (JSON.parse(res.text) as { version?: unknown }).version
      if (typeof v === 'string' && partes(v) !== null) ultima = v.trim()
    }
  } catch {
    // No connection or a host that refuses: try again tomorrow.
  }
  const nuevo: VersionNueva = { ...antes, at: ahora, ultima }
  await $.store.set('versionNueva', nuevo).catch(() => undefined)

  return nuevo
}
