import { expect, test } from 'claude-code/testing'
import { abre, abreC1, abreCon, b64u, parDeInstalacion, parseLlave, personaK, pruebaDe, publicaDe, secretoInterno, sella, sellaC1, sellaPara, verificadorHex } from './cripto'
import type { Llave } from './cripto'
import { internaHashDe, personaOf } from './hash'
import { almacenDe, conLlave, llavesDe } from './llaves'
import { construyeEquipo } from './equipo'
import { aadDe } from './sobres'
import { phraseOf } from './areas'
import { portalFiles } from './visuals'
import { syntheticProfile, syntheticTalent, syntheticTeam } from './portal.fixture'

// 0.8 · security (docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, section 9). Keys made for the test; no real key is in the repo.
const K: Llave = parseLlave(`k1.${b64u(new Uint8Array(32).fill(5))}`)!
const PRIVATE_100X = new Uint8Array(32).fill(123)
const PERSONA = personaOf('ana.ruiz@acme.com')

// Vectors computed apart from this code (Python hashlib/hmac, RFC 5869 HKDF with an empty salt), and the same formulas pgcrypto
// runs in 0012 (`extensions.hmac(…, 'sha256')`, `digest(…, 'sha256')`).
test('vectors: verifier, persona_k, proof of the key, internal secret and its hash', () => {
  expect(PERSONA).toBe('213cf8c0f5a08236026343cc4f7080c6d2a7f3bd98cde694a791af284e0c0019')
  expect(verificadorHex(K)).toBe('ada1a3f56f9588752f6ff93f00b6eb2a6d4a7c8e18c3a12be03abcd6bcb4164a')
  const pk = personaK(K, PERSONA)
  expect(pk).toBe('d39b21ece679f0d98d0a0da7a6a14cfb104b0c9bf9cea9742a9ff3decf44d335')
  expect(pruebaDe(K, pk, 'A'.repeat(43))).toBe('ed4fdd3788b4b05fb5cc1bd1fd208f584b112a477d973e7624d432348834ddb8')
  const sec = secretoInterno(PRIVATE_100X)
  expect(sec).toBe('49115aba7b33735891e5eee4f8070341d9a5caf2433c983295575544901d6bb1')
  expect(internaHashDe(sec)).toBe('4a6971f90dd1c264118ffa54817fd893d02508ffa67d972754aebed7506b435d')
  // persona_k: 64 hex like the plain hash, never equal to it, and another company key gives another one.
  expect(pk).toMatch(/^[0-9a-f]{64}$/)
  expect(pk).not.toBe(PERSONA)
  expect(personaK(parseLlave(`k1.${b64u(new Uint8Array(32).fill(6))}`)!, PERSONA)).not.toBe(pk)
  // The proof binds the public key: another one gives another proof.
  expect(pruebaDe(K, pk, 'B'.repeat(43))).not.toBe(pruebaDe(K, pk, 'A'.repeat(43)))
})

test('c1: only 100x seals what the install opens, bound to its AAD; a p1 box does not pass as c1', () => {
  const install = parDeInstalacion(K, personaK(K, PERSONA))
  const x100 = publicaDe(PRIVATE_100X)
  const aad = 'empresa|persona|combinado'
  const box = sellaC1(PRIVATE_100X, install.publica, aad, '{"puntaje":80}')
  expect(box).toMatch(/^c1\.[A-Za-z0-9_-]{32}\.[A-Za-z0-9_-]+$/)
  expect(sellaC1(PRIVATE_100X, install.publica, aad, '{"puntaje":80}')).toBe(box)
  expect(abreC1(install.privada, x100, aad, box)).toBe('{"puntaje":80}')
  // Symmetric: 100x reads back what it sealed.
  expect(abreC1(PRIVATE_100X, install.publica, aad, box)).toBe('{"puntaje":80}')
  expect(abreC1(install.privada, x100, 'otra|fila|combinado', box)).toBeNull()
  // Someone who knows only the install's public key cannot forge one that opens as 100x's.
  const forger = new Uint8Array(32).fill(7)
  expect(abreC1(install.privada, x100, aad, sellaC1(forger, install.publica, aad, '{"puntaje":100}'))).toBeNull()
  const p1 = sellaPara(install.publica, forger, aad, '{"puntaje":100}')
  expect(abreC1(install.privada, x100, aad, p1)).toBeNull()
  expect(abreCon(install.privada, aad, box)).toBeNull()
})

test('opening tries every key with the envelope\'s id', () => {
  const twin: Llave = { id: 'k1', bytes: new Uint8Array(32).fill(9) }
  const sobre = sella(twin, 'aad', 'hola')
  expect(abre([K, twin], 'aad', sobre)).toBe('hola')
  expect(abre([twin, K], 'aad', sobre)).toBe('hola')
  expect(abre([K], 'aad', sobre)).toBeNull()
})

test('M1: an opened row with markup where numbers go is cleaned before it reaches the portal', () => {
  const EMP = '00000000-0000-4000-8000-0000000000aa'
  const persona = '1'.repeat(64)
  const evil = '<img src=x onerror=alert(1)>'
  const cifrado = {
    nombre: 'Eva',
    puntaje: 50,
    nivel: 'Avanzado',
    categorias: { herramienta: evil, estructura: 40, sistema: null, valor: null },
    metricas: [{ id: 'adopcion', nivel: evil, potencial: null }, { id: 'criterios', nivel: 3, potencial: evil }],
    potencial: { puntaje: evil, categorias: { herramienta: evil, estructura: 41 }, confianza: evil, crack: 'si' },
    dias: evil,
    licencia: 7,
    talento: { listo: true, par: 'Builder + Data', top: ['builder', 9, evil], puntajes: { builder: evil, data: 70 } },
    areas: { v: 'r3', listo: true, perfil: evil, fuertes: ['growth', 3], a: { growth: [evil, 10], ventas: [20, 30] }, s: {}, frases: evil },
    tendencia: {},
    enviado: '2026-11-29T18:00:00.000Z',
  }
  const admin = { resumen: 'ok', recomendaciones: [], consumo: { entrada: evil, salida: 10, cache_leida: 0, cache_escrita: 0, llamadas: evil, dias: 3 }, rol: 'user' }
  const aad = (campo: string) => aadDe(EMP, persona, 'claude-code', '2026-11-29', campo)
  const { team } = construyeEquipo({ empresa: 'Acme', empresa_id: EMP, admin: true, filas: [{ persona, dia: '2026-11-29', herramienta: 'claude-code', cifrado: sella(K, aad('cifrado'), JSON.stringify(cifrado)), cifrado_admin: sella(K, aad('admin'), JSON.stringify(admin)) }] }, [K])
  const person = team.personas[0]!
  expect(person.categorias).toEqual({ herramienta: null, estructura: 40, sistema: null, valor: null })
  expect(person.metricas).toEqual({ criterios: [3, 3] })
  expect(person.potencial).toEqual({ categorias: { herramienta: null, estructura: 41, sistema: null, valor: null } })
  expect(person.dias).toBe(0)
  expect(person.licencia).toBeNull()
  expect(person.talento).toEqual({ listo: true, par: 'Builder + Data', top: ['builder', evil.slice(0, 80)], puntajes: { data: 70 } })
  expect(person.areas).toEqual({ v: 'r3', listo: true, perfil: 'en formación', fuertes: ['growth'], a: { ventas: [20, 30] }, s: {}, frases: 0 })
  expect(person.consumo).toEqual({ entrada: 0, salida: 10, cache_leida: 0, cache_escrita: 0, llamadas: 0, dias: 3 })
  // Nothing numeric carries text anymore.
  const numbers = JSON.stringify([person.categorias, person.metricas, person.potencial, person.consumo, person.talento?.puntajes, person.areas?.a, person.dias])
  expect(numbers.includes('<')).toBe(false)
})

test('M1: the portal escapes the spend, the real level and the archetype scores where it writes them', () => {
  const team = syntheticTeam(4, true)
  const page = portalFiles(syntheticProfile(team), team, syntheticTalent())[0]?.content ?? ''
  expect(page).toContain("esc(fmtTok(tok(p)))")
  expect(page).toContain("esc(fm(T('realShort'), { n: realValue }))")
  expect(page).toContain("esc(t.puntajes[id] || 0) + '</tspan>")
})

test('the send instant travels sealed: the most recent row of a person wins by it, the server keeps only the day', () => {
  const EMP = '00000000-0000-4000-8000-0000000000ab'
  const persona = '2'.repeat(64)
  const row = (herramienta: string, nombre: string, enviado: string) => {
    const aad = aadDe(EMP, persona, herramienta, '2026-11-29', 'cifrado')
    return { persona, dia: '2026-11-29', herramienta, enviado: '2026-11-29T00:00:00Z', cifrado: sella(K, aad, JSON.stringify({ nombre, puntaje: 40, enviado })) }
  }
  const { team } = construyeEquipo({ empresa_id: EMP, filas: [row('claude-code', 'Tarde', '2026-11-29T20:00:00Z'), row('otra', 'Temprano', '2026-11-29T08:00:00Z')] }, [K])
  expect(team.personas.map(person => person.nombre)).toEqual(['Tarde'])
})

test('areas: a phrase never carries a key, a token or the /masters-llave line to Haiku or the store', () => {
  const key = `k1.${b64u(new Uint8Array(32).fill(1))}`
  const token = 'Ab9_'.repeat(12)
  const phrase = phraseOf(`necesito conectar el webhook con la llave ${key} y el token ${token} para el reporte semanal de ventas`) ?? ''
  expect(phrase).toContain('[llave]')
  expect(phrase.includes(key)).toBe(false)
  expect(phrase.includes(token)).toBe(false)
  expect(phrase.includes('k1.')).toBe(false)
  expect(phraseOf(`/masters-llave ${key}`)).toBeNull()
  // A short id or an ordinary word stays.
  expect(phraseOf('arma el plan de ventas trimestral para el equipo comercial de la zona norte')).toContain('plan de ventas')
})

test('S4: 100x\'s private key is read from the key file first; found only in settings.json it is handed back to be copied there', () => {
  const PRIV = b64u(new Uint8Array(32).fill(9))
  const OTHER = b64u(new Uint8Array(32).fill(8))
  const env = (values: Record<string, string>) => JSON.stringify({ env: values })
  const I = { org: 'org-100x', interna: true }
  // The file wins over env.
  const file = almacenDe(JSON.stringify({ 'org-100x': { X100_SCORE_PRIVATE: PRIV } }))
  const fromFile = llavesDe(env({ X100_SCORE_PRIVATE: OTHER }), env({ X100_SCORE_PRIVATE: OTHER }), file, I)
  expect(fromFile.privada100x).toEqual(new Uint8Array(32).fill(9))
  expect(fromFile.copiaPrivada).toBeUndefined()
  // Only in settings.json: used, and handed back to be copied.
  const fromSettings = llavesDe('', env({ X100_SCORE_PRIVATE: PRIV }), {}, I)
  expect(fromSettings.privada100x).toEqual(new Uint8Array(32).fill(9))
  expect(fromSettings.copiaPrivada).toBe(PRIV)
  // From Managed settings: used, not copied. A client account: ignored and never copied.
  expect(llavesDe(env({ X100_SCORE_PRIVATE: PRIV }), '', {}, I).copiaPrivada).toBeUndefined()
  const client = llavesDe('', env({ X100_SCORE_PRIVATE: PRIV }), file, { org: 'org-100x', interna: false })
  expect(client.privada100x).toBeNull()
  expect(client.copiaPrivada).toBeUndefined()
  // The file keeps an entry that only holds the private key, and a new company key does not drop it.
  expect(file['org-100x']).toEqual({ X100_SCORE_PRIVATE: PRIV })
  const K1 = `k1.${b64u(new Uint8Array(32).fill(1))}`
  expect(conLlave(file, 'org-100x', K1).almacen['org-100x']).toEqual({ X100_SCORE_KEY: K1, X100_SCORE_PRIVATE: PRIV })
})
