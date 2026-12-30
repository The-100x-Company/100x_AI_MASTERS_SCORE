// 0.12 (Tomás, 2026-12-30): «Tu AI Score» as a private artifact of the person's own claude.ai account, so it opens where the portal cannot:
// a cloud session, a phone, a computer reached by SSH. The score is still calculated only on the person's computer, which holds the history;
// that computer publishes the page once a day, and any other session of the same account finds the link and opens it.
// The artifact is private: only its owner opens it until they share it.
import type { EngineInterface } from 'claude-code'

type Llama = Pick<EngineInterface, 'tool'>
const objeto = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const ENLACE = /^https:\/\/claude\.ai\/(?:code\/)?artifact\/[A-Za-z0-9_-]{8,80}$/
// The page's own title in every language: «Tu AI Score by The 100x Co», «Your AI Score by The 100x Co».
const TITULO = /AI Score by The 100x Co$/

export const enlaceValido = (value: unknown): string | null => (typeof value === 'string' && ENLACE.test(value) ? value : null)

// One call of the engine's Artifact tool; null when it is off for the organization, there is no claude.ai login, or it failed.
async function artifact($: Llama, args: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  try {
    const answer = (await $.tool.call({ tool: 'Artifact', ...args } as never)) as unknown
    if (!objeto(answer) || answer.isError === true || typeof answer.deny === 'string') return null

    return objeto(answer.result) ? answer.result : null
  } catch {
    return null
  }
}

// The person's own artifact, by its title. A shared one with the same title (a colleague's) never counts. `undefined`: it could not be asked.
export async function buscaArtefacto($: Llama): Promise<string | null | undefined> {
  const found = await artifact($, { action: 'list', scope: 'mine', search: 'AI Score by The 100x Co', limit: 10 })
  if (found === null || !Array.isArray(found.artifacts)) return undefined
  for (const item of found.artifacts) if (objeto(item) && item.rel !== 'shared' && typeof item.title === 'string' && TITULO.test(item.title) && enlaceValido(item.url) !== null) return item.url as string

  return null
}

// Publishes the page: over the known artifact, or a new one. The tool refuses to write over an artifact this session has not read.
export async function publicaArtefacto($: Llama, archivo: string, url: string | null): Promise<string | null> {
  if (url !== null && (await artifact($, { action: 'read', url })) === null) return null
  const done = await artifact($, { action: 'publish', file_path: archivo, ...(url === null ? { icon: 'chart' } : { url }) })

  return done === null ? null : (enlaceValido(done.url) ?? url)
}

// The portal comes as a page and its data files; an artifact is one page: the data goes inside.
export const unaPagina = (files: readonly { name: string; content: string }[]): string => {
  const data = new Map(files.slice(1).map(file => [file.name, file.content]))

  return (files[0]?.content ?? '').replace(/<script src="([^"?]+)[^>]*><\/script>/g, (tag, name: string) => {
    const content = data.get(name)
    return content === undefined ? tag : `<script>${content.replace(/<\/script/gi, '<\\/script')}</script>`
  })
}
