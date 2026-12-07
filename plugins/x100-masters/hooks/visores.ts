// `/masters-visores` (0.10, D21): the viewers of a whole organization. Pure: no `$`. An email becomes persona_k (HMAC with the
// organization's key of the sha256 of the email, exactly as the client computes it for the person) and only that leaves the computer.
// Nothing here stores or logs an email; the only text that shows one shows it masked.
import { personaK } from './cripto'
import type { Llave } from './cripto'
import { personaOf } from './hash'

// The server keeps at most 200 (`x100_masters_visores`).
export const MAX_VISORES = 200
const CORREO = /^[^\s@,;<>()]+@[^\s@,;<>()]+\.[^\s@,;<>()]+$/

// «ana.perez@acme.com» -> «a•••@a•••.com». Never more than the first character of each part.
export const enmascara = (correo: string): string => {
  const [local = '', host = ''] = correo.trim().toLowerCase().split('@')
  const dot = host.lastIndexOf('.')
  const name = dot < 0 ? host : host.slice(0, dot)
  const tld = dot < 0 ? '' : host.slice(dot)

  return `${local.slice(0, 1)}•••@${name.slice(0, 1)}•••${tld}`
}

export type ArgsVisores = { modo: 'cuenta' } | { modo: 'borra' } | { modo: 'fija'; correos: string[]; invalidos: string[] }

// The words after the command: emails separated by spaces, commas or semicolons (quotes and angle brackets are dropped). No argument:
// only the count is asked. `ninguno` / `none` empties the list. Duplicates (after lowercase and trim) count once.
export const parseVisores = (args: string): ArgsVisores => {
  const words = args.split(/[\s,;]+/).map(word => word.replace(/^[`'"“”‘’<(]+|[`'"“”‘’>)]+$/g, '').trim().toLowerCase()).filter(word => word !== '')
  if (words.length === 0) return { modo: 'cuenta' }
  if (words.length === 1 && (words[0] === 'ninguno' || words[0] === 'none')) return { modo: 'borra' }
  const correos: string[] = []
  const invalidos: string[] = []
  for (const word of words) {
    if (!CORREO.test(word)) invalidos.push(enmascara(word.includes('@') ? word : `${word}@x.x`))
    else if (!correos.includes(word)) correos.push(word)
  }

  return { modo: 'fija', correos, invalidos }
}

// The persona_k of each email under the organization's key, sorted and without repeats (the list that goes to the server).
export const personasVisores = (llave: Llave, correos: readonly string[]): string[] => [...new Set(correos.map(correo => personaK(llave, personaOf(correo))))].sort()
