// x100-masters 0.8 · Lo que se carga en la base sin exponer llaves (docs/0A_DISENO_CIFRADO_X100_MASTERS_070.md, sección 9).
// Lee de variables de entorno, nunca de argumentos (no quedan en el historial de la consola):
//   K    = llave de la empresa, «k1.<base64url de 32 bytes>»     → verificador = hex(HKDF(K, "x100-score/reg"))
//   PRIV = llave privada de 100x (X100_SCORE_PRIVATE), base64url → interna_hash = sha256(hex(HKDF(PRIV, "x100-score/interna")))
// Escribe en stdout SOLO esas dos líneas (la que tenga su variable). Errores a stderr, sin valores.
// Uso (PowerShell):  $env:K = '<llave>'; $env:PRIV = '<privada>'; node scripts/x100_verificadores.mjs; Remove-Item Env:K, Env:PRIV
// Requiere Node 22.18+ o 23.6+ (quita tipos de TypeScript al importar). Usa el mismo código que el mod (hooks/cripto.ts).
import { deB64u, parseLlave, secretoInterno, verificadorHex } from '../plugins/x100-masters/hooks/cripto.ts'
import { internaHashDe } from '../plugins/x100-masters/hooks/hash.ts'

const k = (process.env.K ?? '').trim()
const priv = (process.env.PRIV ?? '').trim()
let failed = false

if (k === '' && priv === '') {
  console.error('Falta K y/o PRIV en el entorno.')
  process.exit(2)
}
if (k !== '') {
  const llave = parseLlave(k)
  if (llave === null) {
    console.error('K no es una llave válida («k1.» + 43 caracteres base64url).')
    failed = true
  } else console.log(`verificador_${llave.id}=${verificadorHex(llave)}`)
}
if (priv !== '') {
  let bytes = null
  try {
    bytes = deB64u(priv)
  } catch {
    bytes = null
  }
  if (bytes === null || bytes.length !== 32) {
    console.error('PRIV no es una llave privada válida (base64url de 32 bytes).')
    failed = true
  } else console.log(`interna_hash=${internaHashDe(secretoInterno(bytes))}`)
}
process.exit(failed ? 1 : 0)
