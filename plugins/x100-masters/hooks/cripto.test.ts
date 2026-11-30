import { expect, test } from 'claude-code/testing'
import { xchacha20poly1305 } from './vendor/ciphers/chacha.ts'
import { x25519 } from './vendor/curves/x25519.ts'
import { hkdf } from './vendor/hashes/hkdf.ts'
import { hmac } from './vendor/hashes/hmac.ts'
import { sha256 } from './vendor/hashes/sha2.ts'
import { abre, abreCon, b64u, deB64u, parDeInstalacion, parseLlave, publicaDe, seudonimo, sella, sellaPara, semillaDe } from './cripto'

const fromHex = (text: string): Uint8Array => Uint8Array.from(text.match(/../g) ?? [], pair => parseInt(pair, 16))
const toHex = (bytes: Uint8Array): string => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('')
const ascii = (text: string): Uint8Array => Uint8Array.from(text, char => char.charCodeAt(0))

const llaveTexto = (id: string, fill: number) => `${id}.${b64u(new Uint8Array(32).fill(fill))}`
const K1 = parseLlave(llaveTexto('k1', 7))!
const K2 = parseLlave(llaveTexto('k2', 9))!
const AAD = 'emp-1|persona-1|claude-code|2026-11-29|cifrado'
const TEXTO = 'Ñandú · Tomás Pérez — «Expertise» 日本 🚀'
const flip = (text: string) => `${text.slice(0, 4)}${text[4] === 'A' ? 'B' : 'A'}${text.slice(5)}`

// ---- Official vectors against the vendored primitives

test('XChaCha20-Poly1305: draft-irtf-cfrg-xchacha A.3.1', () => {
  const plain = ascii("Ladies and Gentlemen of the class of '99: If I could offer you only one tip for the future, sunscreen would be it.")
  const aad = fromHex('50515253c0c1c2c3c4c5c6c7')
  const key = fromHex('808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9f')
  const nonce = fromHex('404142434445464748494a4b4c4d4e4f5051525354555657')
  const expected =
    'bd6d179d3e83d43b9576579493c0e939572a1700252bfaccbed2902c21396cbb731c7f1b0b4aa6440bf3a82f4eda7e39ae64c6708c54c216cb96b72e1213b4522f8c9ba40db5d945b11b69b982c1bb9e3f3fac2bc369488f76b2383565d3fff921f9664c97637da9768812f615c68b13b52e' +
    'c0875924c1c7987947deafd8780acf49'
  const sealed = xchacha20poly1305(key, nonce, aad).encrypt(plain)
  expect(toHex(sealed)).toBe(expected)
  expect(toHex(xchacha20poly1305(key, nonce, aad).decrypt(sealed))).toBe(toHex(plain))
})

test('X25519: RFC 7748 section 5.2 vectors', () => {
  const a = x25519.getSharedSecret(fromHex('a546e36bf0527c9d3b16154b82465edd62144c0ac1fc5a18506a2244ba449ac4'), fromHex('e6db6867583030db3594c1a424b15f7c726624ec26b3353b10a903a6d0ab1c4c'))
  expect(toHex(a)).toBe('c3da55379de9c6908e94ea4df28d084f32eccf03491c71f754b4075577a28552')
  const b = x25519.getSharedSecret(fromHex('4b66e9d4d1b4673c5ad22691957d6af5c11b6421e0ea01d42ca4169e7918ba0d'), fromHex('e5210f12786811d3f4b7959d0538ae2c31dbe7106fc03c3efc4cd549c715a493'))
  expect(toHex(b)).toBe('95cbde9476e8907d7aade45cb4b873f88b595a68799fa152e6f8f7647aac7957')
})

test('X25519: RFC 7748 section 6.1 Diffie-Hellman', () => {
  const alice = fromHex('77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a')
  const bob = fromHex('5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb')
  expect(toHex(x25519.getPublicKey(alice))).toBe('8520f0098930a754748b7ddcb43ef75a0dbf3a0d26381af4eba4a98eaa9b4e6a')
  expect(toHex(x25519.getPublicKey(bob))).toBe('de9edb7d7b7dc1b4d35b61c2ece435373f8343c85b78674dadfc7e146f882b4f')
  const shared = '4a5d9d5ba4ce2de1728e3bf480350f25e07e21c947d19e3376f09b3c1e161742'
  expect(toHex(x25519.getSharedSecret(alice, x25519.getPublicKey(bob)))).toBe(shared)
  expect(toHex(x25519.getSharedSecret(bob, x25519.getPublicKey(alice)))).toBe(shared)
})

test('HKDF-SHA256: RFC 5869 test case 1', () => {
  const okm = hkdf(sha256, new Uint8Array(22).fill(0x0b), fromHex('000102030405060708090a0b0c'), fromHex('f0f1f2f3f4f5f6f7f8f9'), 42)
  expect(toHex(okm)).toBe('3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865')
})

test('HMAC-SHA256: RFC 4231 test cases 1 and 2', () => {
  expect(toHex(hmac(sha256, new Uint8Array(20).fill(0x0b), ascii('Hi There')))).toBe('b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7')
  expect(toHex(hmac(sha256, ascii('Jefe'), ascii('what do ya want for nothing?')))).toBe('5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843')
})

// ---- Keys and encoding

test('base64url round-trips every length and rejects bad input', () => {
  for (let n = 0; n < 40; n++) {
    const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 37 + n) & 255)
    expect(toHex(deB64u(b64u(bytes)))).toBe(toHex(bytes))
  }
  expect(b64u(new Uint8Array([251, 255, 254]))).toBe('-__-')
  expect(() => deB64u('ab+/')).toThrow()
  expect(() => deB64u('abcde')).toThrow()
})

test('parseLlave takes id.base64url of 32 bytes and nothing else', () => {
  expect(K1.id).toBe('k1')
  expect(K1.bytes.length).toBe(32)
  expect(parseLlave(`  ${llaveTexto('k2', 1)}\n`)?.id).toBe('k2')
  expect(parseLlave(undefined)).toBeNull()
  expect(parseLlave('')).toBeNull()
  expect(parseLlave('sin-punto')).toBeNull()
  expect(parseLlave(`.${b64u(new Uint8Array(32))}`)).toBeNull()
  expect(parseLlave(`K1.${b64u(new Uint8Array(32))}`)).toBeNull()
  expect(parseLlave(`k1.${b64u(new Uint8Array(31))}`)).toBeNull()
  expect(parseLlave('k1.%%%')).toBeNull()
})

// ---- Symmetric envelope

test('sella / abre round-trips UTF-8 text with accents', () => {
  const sobre = sella(K1, AAD, TEXTO)
  expect(sobre.startsWith('s1.k1.')).toBe(true)
  expect(sobre.split('.').length).toBe(4)
  expect(abre([K1], AAD, sobre)).toBe(TEXTO)
  expect(abre([K1], AAD, sella(K1, AAD, ''))).toBe('')
})

test('a different AAD fails to open', () => {
  const sobre = sella(K1, AAD, TEXTO)
  expect(abre([K1], 'emp-1|persona-2|claude-code|2026-11-29|cifrado', sobre)).toBeNull()
  expect(abre([K1], `${AAD}x`, sobre)).toBeNull()
})

test('a tampered envelope fails to open', () => {
  const sobre = sella(K1, AAD, TEXTO)
  const [s, id, nonce, ct] = sobre.split('.') as [string, string, string, string]
  expect(abre([K1], AAD, [s, id, nonce, flip(ct)].join('.'))).toBeNull()
  expect(abre([K1], AAD, [s, id, flip(nonce), ct].join('.'))).toBeNull()
  expect(abre([K1], AAD, [s, id, nonce, ct.slice(0, -2)].join('.'))).toBeNull()
  expect(abre([K1], AAD, `s2.${id}.${nonce}.${ct}`)).toBeNull()
  expect(abre([K1], AAD, 'basura')).toBeNull()
  expect(abre([K1], AAD, '')).toBeNull()
})

test('the right key opens by id: previous key in the list works, a wrong key does not', () => {
  const viejo = sella(K1, AAD, 'de antes')
  const nuevo = sella(K2, AAD, 'de ahora')
  expect(abre([K2, K1], AAD, viejo)).toBe('de antes')
  expect(abre([K2, K1], AAD, nuevo)).toBe('de ahora')
  expect(abre([K2], AAD, viejo)).toBeNull()
  const impostor = { id: 'k1', bytes: new Uint8Array(32).fill(1) }
  expect(abre([impostor], AAD, viejo)).toBeNull()
})

test('same input gives the same envelope; a different counter gives a different one', () => {
  expect(sella(K1, AAD, TEXTO)).toBe(sella(K1, AAD, TEXTO))
  expect(sella(K1, AAD, TEXTO, 0)).toBe(sella(K1, AAD, TEXTO))
  expect(sella(K1, AAD, TEXTO, 1)).not.toBe(sella(K1, AAD, TEXTO, 0))
  expect(abre([K1], AAD, sella(K1, AAD, TEXTO, 5))).toBe(TEXTO)
  expect(sella(K1, AAD, 'otro')).not.toBe(sella(K1, AAD, TEXTO))
})

// ---- Asymmetric envelope

test('sellaPara / abreCon round-trips UTF-8 text with accents', () => {
  const privada = fromHex('77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a')
  const publica = publicaDe(privada)
  const sobre = sellaPara(publica, semillaDe(K1), AAD, TEXTO)
  expect(sobre.startsWith('p1.')).toBe(true)
  expect(sobre.split('.').length).toBe(3)
  expect(abreCon(privada, AAD, sobre)).toBe(TEXTO)
  expect(abreCon(privada, `${AAD}x`, sobre)).toBeNull()
  expect(abreCon(fromHex('5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb'), AAD, sobre)).toBeNull()
})

test('sellaPara is deterministic and a tampered or malformed envelope fails', () => {
  const privada = new Uint8Array(32).fill(3)
  const publica = publicaDe(privada)
  const semilla = semillaDe(K1)
  const sobre = sellaPara(publica, semilla, AAD, TEXTO)
  expect(sellaPara(publica, semilla, AAD, TEXTO)).toBe(sobre)
  expect(sellaPara(publica, semilla, AAD, TEXTO, 1)).not.toBe(sobre)
  expect(sellaPara(publica, semilla, AAD, 'otro')).not.toBe(sobre)
  const [p, eph, ct] = sobre.split('.') as [string, string, string]
  expect(abreCon(privada, AAD, [p, eph, flip(ct)].join('.'))).toBeNull()
  expect(abreCon(privada, AAD, [p, flip(eph), ct].join('.'))).toBeNull()
  expect(abreCon(privada, AAD, `${p}.${eph}`)).toBeNull()
  expect(abreCon(privada, AAD, 'basura')).toBeNull()
})

// ---- Pseudonym and install key pair

test('seudonimo is stable, 32 hex characters, and differs between keys and people', () => {
  const a = seudonimo(K1, 'persona-1')
  expect(a).toMatch(/^[0-9a-f]{32}$/)
  expect(seudonimo(K1, 'persona-1')).toBe(a)
  expect(seudonimo(K2, 'persona-1')).not.toBe(a)
  expect(seudonimo(K1, 'persona-2')).not.toBe(a)
  expect(a).not.toContain('persona')
})

test('parDeInstalacion is deterministic per person and its public key matches publicaDe', () => {
  const par = parDeInstalacion(K1, 'persona-1')
  expect(par.privada.length).toBe(32)
  expect(toHex(par.publica)).toBe(toHex(publicaDe(par.privada)))
  expect(toHex(parDeInstalacion(K1, 'persona-1').privada)).toBe(toHex(par.privada))
  expect(toHex(parDeInstalacion(K1, 'persona-2').privada)).not.toBe(toHex(par.privada))
  expect(toHex(parDeInstalacion(K2, 'persona-1').privada)).not.toBe(toHex(par.privada))
  const sobre = sellaPara(par.publica, new Uint8Array(32).fill(5), AAD, TEXTO)
  expect(abreCon(par.privada, AAD, sobre)).toBe(TEXTO)
})
