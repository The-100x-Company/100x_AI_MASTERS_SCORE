// 0.11: an organization starts and grows with one line. The owner creates it with one click (the key is made here, on their computer);
// each person installs with one line that already carries the invitation. The invitation holds the organization's key: whoever has the
// line can join the ranking and read it, exactly like the `/masters-llave` line it replaces.
// Pure except `nuevaLlave` (random bytes). No `$`, no clock.
import { hmac } from './vendor/hashes/hmac.ts'
import { sha256 } from './vendor/hashes/sha2.ts'
import { b64u, hexDe, parseLlave, utf8 } from './cripto'
import type { Llave } from './cripto'

export const REPO = 'The-100x-Company/100x_AI_MASTERS_SCORE'
export const CATALOGO = `https://raw.githubusercontent.com/${REPO}/release/instala/marketplace.json`

export const nuevaLlave = (): string => `k1.${b64u(crypto.getRandomValues(new Uint8Array(32)))}`

// `inv1.<key>.<Claude organization mark><one mark per accepted email domain>`: the marks (8 hex each, keyed by the key itself) say which
// accounts belong, so a personal account open on the day of the install does not end up in the company's ranking. They reveal no value.
// A company may have several domains: all of them land in the same ranking, because the company is its key, not its domain.
export const MAX_DOMINIOS = 20
const marca = (llave: Llave, tipo: 'd' | 'o', valor: string): string => hexDe(hmac(sha256, llave.bytes, utf8(`invita|${tipo}|${valor.trim().toLowerCase()}`))).slice(0, 8)
export type Invitacion = { llave: string; marcas: { o: string; d: string[] } | null }

const DOMINIO = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/
// What the owner types: «empresa1.com, @empresa2.com ana@empresa3.com». The ones that are not a domain come back apart.
export const leeDominios = (texto: string): { dominios: string[]; malos: string[] } => {
  const dominios: string[] = []
  const malos: string[] = []
  for (const pieza of texto.toLowerCase().split(/[\s,;]+/).filter(item => item !== '')) {
    const dominio = pieza.replace(/^.*@/, '')
    if (!DOMINIO.test(dominio)) malos.push(pieza.slice(0, 60))
    else if (!dominios.includes(dominio)) dominios.push(dominio)
  }

  return { dominios, malos }
}

export const invitacionDe = (llave: string, dominios: readonly string[], org: string): string | null => {
  const key = parseLlave(llave)
  if (key === null) return null

  return `inv1.${llave.trim()}.${marca(key, 'o', org)}${[...new Set(dominios)].slice(0, MAX_DOMINIOS).map(dominio => marca(key, 'd', dominio)).join('')}`
}

// An invitation, or a bare key (an older `/masters-llave` line): that one says nothing about who belongs.
export const leeInvitacion = (texto: unknown): Invitacion | null => {
  if (typeof texto !== 'string') return null
  const limpio = texto.trim().replace(/^["'`]+|["'`]+$/g, '')
  const partes = /^inv1\.(k\d{1,3}\.[A-Za-z0-9_-]{43})\.([0-9a-f]{8})((?:[0-9a-f]{8}){0,20})$/.exec(limpio)
  if (partes !== null) return parseLlave(partes[1]) === null ? null : { llave: partes[1] as string, marcas: { o: partes[2] as string, d: (partes[3] ?? '').match(/.{8}/g) ?? [] } }

  return parseLlave(limpio) === null ? null : { llave: limpio, marcas: null }
}

// The account belongs when it is in the owner's Claude organization or its email domain is one of the accepted ones. Free-mail domains
// never count as the same company.
export const perteneceA = (invitacion: Invitacion, dominio: string, org: string, esGratuito: boolean): boolean => {
  const key = parseLlave(invitacion.llave)
  if (key === null || invitacion.marcas === null) return false

  return (org !== '' && marca(key, 'o', org) === invitacion.marcas.o) || (dominio !== '' && !esGratuito && invitacion.marcas.d.includes(marca(key, 'd', dominio)))
}

// A catalog read by URL whose plugin is a zip: no `git` (the desktop app no longer brings it, and a GitHub marketplace fails without it).
// The one line. `claude` is not on the PATH of a computer that only has the desktop app, and `/plugin` does not run there: every Claude
// Code session knows its own executable (CLAUDE_CODE_EXECPATH), so the line is a request that works in both.
export const ORDEN = `plugin install x100-masters --marketplace ${CATALOGO}`
export const lineaTerminal = (invitacion?: string): string => `claude ${ORDEN}${invitacion === undefined ? '' : ` --config invitacion=${invitacion}`}`

// What an owner may paste once in claude.ai (Managed settings): nobody else types anything.
export const managedJson = (llave: string): string =>
  JSON.stringify({ extraKnownMarketplaces: { 'ai-score': { source: { source: 'url', url: CATALOGO }, autoUpdate: true } }, enabledPlugins: { 'x100-masters@ai-score': true }, env: { X100_SCORE_KEY: llave } }, null, 2)
