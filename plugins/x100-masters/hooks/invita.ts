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

// `inv1.<key>.<email domain mark><Claude organization mark>`: the marks (8 hex each, keyed by the key itself) say which accounts belong,
// so a personal account open on the day of the install does not end up in the company's ranking. They reveal neither value.
const marca = (llave: Llave, tipo: 'd' | 'o', valor: string): string => hexDe(hmac(sha256, llave.bytes, utf8(`invita|${tipo}|${valor.trim().toLowerCase()}`))).slice(0, 8)
export type Invitacion = { llave: string; marcas: { d: string; o: string } | null }

export const invitacionDe = (llave: string, dominio: string, org: string): string | null => {
  const key = parseLlave(llave)

  return key === null ? null : `inv1.${llave.trim()}.${marca(key, 'd', dominio)}${marca(key, 'o', org)}`
}

// An invitation, or a bare key (an older `/masters-llave` line): that one says nothing about who belongs.
export const leeInvitacion = (texto: unknown): Invitacion | null => {
  if (typeof texto !== 'string') return null
  const limpio = texto.trim().replace(/^["'`]+|["'`]+$/g, '')
  const partes = /^inv1\.(k\d{1,3}\.[A-Za-z0-9_-]{43})\.([0-9a-f]{8})([0-9a-f]{8})$/.exec(limpio)
  if (partes !== null) return parseLlave(partes[1]) === null ? null : { llave: partes[1] as string, marcas: { d: partes[2] as string, o: partes[3] as string } }

  return parseLlave(limpio) === null ? null : { llave: limpio, marcas: null }
}

// The account belongs when its email domain or its Claude organization is the owner's. Free-mail domains never count as the same company.
export const perteneceA = (invitacion: Invitacion, dominio: string, org: string, esGratuito: boolean): boolean => {
  const key = parseLlave(invitacion.llave)
  if (key === null || invitacion.marcas === null) return false

  return (org !== '' && marca(key, 'o', org) === invitacion.marcas.o) || (dominio !== '' && !esGratuito && marca(key, 'd', dominio) === invitacion.marcas.d)
}

// A catalog read by URL whose plugin is a zip: no `git` (the desktop app no longer brings it, and a GitHub marketplace fails without it).
// The one line. `claude` is not on the PATH of a computer that only has the desktop app, and `/plugin` does not run there: every Claude
// Code session knows its own executable (CLAUDE_CODE_EXECPATH), so the line is a request that works in both.
export const ORDEN = `plugin install x100-masters --marketplace ${CATALOGO}`
export const lineaTerminal = (invitacion?: string): string => `claude ${ORDEN}${invitacion === undefined ? '' : ` --config invitacion=${invitacion}`}`

// What an owner may paste once in claude.ai (Managed settings): nobody else types anything.
export const managedJson = (llave: string): string =>
  JSON.stringify({ extraKnownMarketplaces: { 'ai-score': { source: { source: 'url', url: CATALOGO }, autoUpdate: true } }, enabledPlugins: { 'x100-masters@ai-score': true }, env: { X100_SCORE_KEY: llave } }, null, 2)
