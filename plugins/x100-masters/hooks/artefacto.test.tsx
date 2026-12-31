import { expect, test } from 'claude-code/testing'
import { buscaArtefacto, enlaceValido, publicaArtefacto, unaPagina } from './artefacto'
import { oficioDe } from './lecturas'
import { portalFiles } from './visuals'
import { syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'

const URL_MIO = 'https://claude.ai/code/artifact/0123456789abcdef'
const TITULO = 'Tu AI Score by The 100x Co'

// The engine's tool, strict as the real one: a write over an artifact nobody read is refused.
const herramienta = (lista: { title: string; url: string; rel?: string }[], login = true) => {
  const vistos: string[] = []
  const leidos = new Set<string>()
  const call = async (args: { action: string; url?: string; file_path?: string }) => {
    vistos.push(args.action)
    if (!login) return { result: 'Error: Artifacts need a claude.ai login.', isError: true }
    if (args.action === 'list') return { result: { artifacts: lista } }
    if (args.action === 'read') { leidos.add(args.url ?? ''); return { result: { read: { url: args.url } } } }
    if (args.url !== undefined && !leidos.has(args.url)) return { result: 'refused: not read', isError: true }
    return { result: { url: args.url ?? URL_MIO, path: args.file_path } }
  }

  return { vistos, $: { tool: { call } } as never }
}

test('the artifact of the person: found by its title, never a shared one, never another address', async () => {
  expect(await buscaArtefacto(herramienta([{ title: TITULO, url: URL_MIO, rel: 'shared' }, { title: 'AI Score otra cosa', url: URL_MIO }]).$)).toBe(null)
  expect(await buscaArtefacto(herramienta([{ title: 'Your AI Score by The 100x Co', url: URL_MIO, rel: 'mine' }]).$)).toBe(URL_MIO)
  expect(await buscaArtefacto(herramienta([{ title: TITULO, url: 'https://claude.ai.evil.com/artifact/0123456789' }]).$)).toBe(null)
  // No login: unknown, which is not «there is none»: a second one is never created.
  expect(await buscaArtefacto(herramienta([], false).$)).toBe(undefined)
  expect([enlaceValido('javascript:alert(1)'), enlaceValido('http://claude.ai/artifact/0123456789'), enlaceValido(URL_MIO)]).toEqual([null, null, URL_MIO])
})

test('publishing: a new one, or over the known one after reading it', async () => {
  const nuevo = herramienta([])
  expect(await publicaArtefacto(nuevo.$, 'C:/x.html', null)).toBe(URL_MIO)
  expect(nuevo.vistos).toEqual(['publish'])
  const otra = herramienta([])
  expect(await publicaArtefacto(otra.$, 'C:/x.html', URL_MIO)).toBe(URL_MIO)
  expect(otra.vistos).toEqual(['read', 'publish'])
  expect(await publicaArtefacto(herramienta([], false).$, 'C:/x.html', null)).toBe(null)
})

test('one page: the data goes inside, no file of the portal is left out', () => {
  const team = syntheticTeam(12, true)
  const files = portalFiles(syntheticProfile(team), team, syntheticTalent())
  const page = unaPagina(files)
  expect(files.length).toBeGreaterThan(1)
  expect(page.includes('window.__x100e=')).toBe(true)
  expect(/<script src="(?!https:)[^"]+\.js/.test(page)).toBe(false)
})

test('«Oficio»: the subarea with the highest Expertise, and nothing until the calculation is ready', () => {
  const base = { v: 'x', perfil: 'especialista' as const, fuertes: [], a: {}, frases: 1 }
  expect(oficioDe(null)).toBe(null)
  expect(oficioDe({ ...base, listo: false, s: { revops: [90, 90] } })).toBe(null)
  expect(oficioDe({ ...base, listo: true, s: { revops: [10, 72], software: [99, 40], fake: [99, 99] } })).toEqual({ sub: 'revops', puntaje: 72 })
  expect(oficioDe({ ...base, listo: true, s: { revops: [80, 0] } })).toBe(null)
})

test('«Otras IA» is the second line of the footer, only with what was seen; the tables of sources, environment and other tools are gone', () => {
  const otras = [{ id: 'codex' as const, estado: 'activa' as const, dias: 5, ultimo: '2026-12-29' }, { id: 'opencode' as const, estado: 'reciente' as const, dias: null, ultimo: '2026-12-20' }, { id: 'copilot' as const, estado: 'no_vista' as const, dias: null, ultimo: null }]
  const propio = { oficio: { sub: 'revops', puntaje: 60 }, impacto: null, resultados: [], otras }
  const pagina = (lista: typeof otras) => portalFiles(syntheticProfile(null), null, null, 'x', 1, null, null, { ...propio, otras: lista })[0]?.content ?? ''
  const page = pagina(otras)
  expect(page).toMatch(/<footer>By The 100x Co, V[^<]*<br>Otras IA: Codex 5 días · OpenCode último uso 20\/12</)
  expect(page.includes('Copilot')).toBe(false)
  expect(page.includes('Qué partes de Claude cuentan') || page.includes('Tu entorno de Claude')).toBe(false)
  expect(pagina([]).includes('Otras IA')).toBe(false)
  expect(page).toContain('.ent tbody tr{opacity:1}')
  expect(page).toContain('Oficio: RevOps')
})
