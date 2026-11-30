# vendor · criptografía de paulmillr (MIT)

Código TypeScript puro, copiado tal cual de los paquetes npm publicados, para que el mod cifre sin Node, sin Web Crypto
y sin aleatorio seguro. No se escribió ninguna primitiva propia. Cada carpeta lleva su `LICENSE` (MIT, Paul Miller).
Los archivos conservan su aviso `/*! noble-… - MIT License (c) … Paul Miller (paulmillr.com) */`.

| Carpeta | Paquete | Versión exacta | Archivos (de `src/`) |
|---|---|---|---|
| `hashes/` | `@noble/hashes` | 2.4.0 | `sha2.ts`, `_md.ts`, `_u64.ts`, `utils.ts`, `hmac.ts`, `hkdf.ts` |
| `ciphers/` | `@noble/ciphers` | 2.4.0 | `chacha.ts`, `_arx.ts`, `_poly1305.ts`, `utils.ts` |
| `curves/` | `@noble/curves` | 2.4.0 | `utils.ts`, `abstract/montgomery.ts`, `abstract/curve.ts`, `abstract/modular.ts` |

Obtenidos con `npm pack @noble/hashes @noble/ciphers @noble/curves` (2026-11-29).

## Cambios sobre el original (los únicos)

1. **Imports entre paquetes.** `curves/utils.ts` importaba `@noble/hashes/utils.js`; ahora importa `../hashes/utils.ts`.
   Es la única línea tocada de los archivos copiados.
2. **`curves/x25519.ts` (archivo nuevo, no es de npm).** `x25519` vive en `ed25519.ts` del paquete, que arrastra Edwards,
   FROST, OPRF y hash-to-curve. Aquí van solo las líneas de X25519 de `ed25519.ts` (`ed25519_CURVE_p`,
   `ed25519_pow_2_252_3`, `adjustScalarBytes` y la llamada a `montgomery({...})`), copiadas literalmente. Se omite el
   atajo opcional `scalarMultBase` (usa la curva Edwards): la escalera de Montgomery sirve igual. Los vectores de
   RFC 7748 (§5.2 y §6.1) pasan en `hooks/cripto.test.ts`.

## Aleatorio y runtime

- `randomBytes` de `hashes/utils.ts` y `ciphers/utils.ts` lee `globalThis.crypto` solo cuando se llama, nunca al cargar.
  El mod no la llama: `cripto.ts` deriva nonces y secretos efímeros con HMAC/HKDF. Nada toca `node:crypto`.
- Usa `BigInt` (X25519): el runtime de pruebas del CLI lo admite.
- Los imports llevan extensión `.ts`, como en el paquete.

## Actualizar

Repetir `npm pack` en una carpeta temporal, copiar los mismos archivos, repetir el cambio 1, rehacer `x25519.ts` si
cambian esas funciones en `ed25519.ts`, y correr `plugin test`: los vectores oficiales son la prueba.
