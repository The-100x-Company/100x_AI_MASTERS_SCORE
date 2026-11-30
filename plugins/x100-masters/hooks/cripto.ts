// End-to-end encryption for the AI Score envelopes (design: docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, sections 1-3).
// The mod runs with no Node, no Web Crypto and no secure random source, so every primitive is the vendored paulmillr
// noble code (see vendor/0A_LEEME.md) and nothing here draws randomness: nonces and ephemeral secrets are derived
// deterministically from the key and the content (same input -> same envelope). Pure: no `$`, no clock, no Math.random.
import { sha256 } from './vendor/hashes/sha2.ts'
import { hmac } from './vendor/hashes/hmac.ts'
import { hkdf } from './vendor/hashes/hkdf.ts'
import { xchacha20poly1305 } from './vendor/ciphers/chacha.ts'
import { x25519 } from './vendor/curves/x25519.ts'

export type Llave = { id: string; bytes: Uint8Array }

const utf8 = (text: string): Uint8Array => {
  const out: number[] = []
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0
    if (code < 0x80) out.push(code)
    else if (code < 0x800) out.push(0xc0 | (code >> 6), 0x80 | (code & 63))
    else if (code < 0x10000) out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63))
    else out.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 63), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63))
  }
  return Uint8Array.from(out)
}

const fromUtf8 = (bytes: Uint8Array): string => {
  let out = ''
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i++] ?? 0
    let code: number
    if (b < 0x80) code = b
    else if (b < 0xe0) code = ((b & 31) << 6) | ((bytes[i++] ?? 0) & 63)
    else if (b < 0xf0) {
      code = ((b & 15) << 12) | (((bytes[i++] ?? 0) & 63) << 6) | ((bytes[i++] ?? 0) & 63)
    } else {
      code = ((b & 7) << 18) | (((bytes[i++] ?? 0) & 63) << 12) | (((bytes[i++] ?? 0) & 63) << 6) | ((bytes[i++] ?? 0) & 63)
    }
    out += String.fromCodePoint(code)
  }
  return out
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

export const b64u = (bytes: Uint8Array): string => {
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const n = ((bytes[i] ?? 0) << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0)
    out += ALPHABET[(n >> 18) & 63]! + ALPHABET[(n >> 12) & 63]!
    if (i + 1 < bytes.length) out += ALPHABET[(n >> 6) & 63]!
    if (i + 2 < bytes.length) out += ALPHABET[n & 63]!
  }
  return out
}

// Strict: only the base64url alphabet, no padding, canonical length. Throws on anything else.
export const deB64u = (text: string): Uint8Array => {
  if (text.length % 4 === 1) throw new Error('bad base64url length')
  const out: number[] = []
  let acc = 0
  let bits = 0
  for (const char of text) {
    const v = ALPHABET.indexOf(char)
    if (v < 0) throw new Error('bad base64url character')
    acc = (acc << 6) | v
    bits += 6
    if (bits >= 8) {
      bits -= 8
      out.push((acc >> bits) & 255)
      acc &= (1 << bits) - 1
    }
  }
  return Uint8Array.from(out)
}

const concat = (...parts: Uint8Array[]): Uint8Array => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

const derive = (ikm: Uint8Array, info: string): Uint8Array => hkdf(sha256, ikm, undefined, utf8(info), 32)
const hex = (bytes: Uint8Array): string => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('')

export const parseLlave = (texto: string | undefined): Llave | null => {
  const text = (texto ?? '').trim()
  const dot = text.indexOf('.')
  if (dot < 1) return null
  const id = text.slice(0, dot)
  if (!/^[a-z0-9]{1,16}$/.test(id)) return null
  try {
    const bytes = deB64u(text.slice(dot + 1))
    return bytes.length === 32 ? { id, bytes } : null
  } catch {
    return null
  }
}

// Symmetric: XChaCha20-Poly1305. nonce = HMAC(kNonce, aad + "\n" + counter + "\n" + plaintext)[0..24].
export const sella = (llave: Llave, aad: string, claro: string, contador = 0): string => {
  const plain = utf8(claro)
  const nonce = hmac(sha256, derive(llave.bytes, 'x100-score/nonce'), utf8(`${aad}\n${contador}\n${claro}`)).slice(0, 24)
  const ct = xchacha20poly1305(derive(llave.bytes, 'x100-score/enc'), nonce, utf8(aad)).encrypt(plain)
  return `s1.${llave.id}.${b64u(nonce)}.${b64u(ct)}`
}

export const abre = (llaves: readonly Llave[], aad: string, sobre: string): string | null => {
  try {
    const parts = sobre.split('.')
    if (parts.length !== 4 || parts[0] !== 's1') return null
    const llave = llaves.find(item => item.id === parts[1])
    if (!llave) return null
    const nonce = deB64u(parts[2] ?? '')
    if (nonce.length !== 24) return null
    const plain = xchacha20poly1305(derive(llave.bytes, 'x100-score/enc'), nonce, utf8(aad)).decrypt(deB64u(parts[3] ?? ''))
    return fromUtf8(plain)
  } catch {
    return null
  }
}

export const publicaDe = (privada: Uint8Array): Uint8Array => x25519.getPublicKey(privada)

// Asymmetric, to an X25519 public key. The ephemeral secret is deterministic:
//   eph = HKDF(HMAC(seed, aad + "\n" + counter + "\n" + plaintext), "x100-score/eph-sk")
const caja = (shared: Uint8Array, ephPub: Uint8Array, publica: Uint8Array) => {
  const salt = concat(ephPub, publica)
  return { key: hkdf(sha256, shared, salt, utf8('x100-score/caja'), 32), nonce: sha256(salt).slice(0, 24) }
}

export const sellaPara = (publica: Uint8Array, semilla: Uint8Array, aad: string, claro: string, contador = 0): string => {
  const eph = derive(hmac(sha256, semilla, utf8(`${aad}\n${contador}\n${claro}`)), 'x100-score/eph-sk')
  const ephPub = x25519.getPublicKey(eph)
  const { key, nonce } = caja(x25519.getSharedSecret(eph, publica), ephPub, publica)
  const ct = xchacha20poly1305(key, nonce, utf8(aad)).encrypt(utf8(claro))
  return `p1.${b64u(ephPub)}.${b64u(ct)}`
}

export const abreCon = (privada: Uint8Array, aad: string, sobre: string): string | null => {
  try {
    const parts = sobre.split('.')
    if (parts.length !== 3 || parts[0] !== 'p1') return null
    const ephPub = deB64u(parts[1] ?? '')
    if (ephPub.length !== 32) return null
    const { key, nonce } = caja(x25519.getSharedSecret(privada, ephPub), ephPub, publicaDe(privada))
    return fromUtf8(xchacha20poly1305(key, nonce, utf8(aad)).decrypt(deB64u(parts[2] ?? '')))
  } catch {
    return null
  }
}

// The person's pseudonym in the 100x copy: stable per (company key, person), 32 hex characters.
export const seudonimo = (llave: Llave, persona: string): string => hex(hmac(sha256, derive(llave.bytes, 'x100-score/seudo'), utf8(persona)).slice(0, 16))

// Each install gets a key pair that every machine of the company derives alike: private = HKDF(HMAC(kInst, person), "x100-score/inst-sk").
export const parDeInstalacion = (llave: Llave, persona: string): { privada: Uint8Array; publica: Uint8Array } => {
  const privada = derive(hmac(sha256, derive(llave.bytes, 'x100-score/inst'), utf8(persona)), 'x100-score/inst-sk')
  return { privada, publica: publicaDe(privada) }
}

export const semillaDe = (llave: Llave): Uint8Array => derive(llave.bytes, 'x100-score/eph')
