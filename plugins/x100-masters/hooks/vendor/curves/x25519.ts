/*! x25519 wiring: lines taken verbatim from @noble/curves@2.4.0 src/ed25519.ts (MIT, (c) Paul Miller, paulmillr.com).
 * Only the Montgomery X25519 part is kept, so loading it does not pull in the Edwards, FROST, OPRF or hash-to-curve
 * modules. The optional `scalarMultBase` fast path (needs the Edwards curve) is omitted: the plain ladder is used. */
import { montgomery, type MontgomeryECDH } from './abstract/montgomery.ts'
import { mod, pow2 } from './abstract/modular.ts'
import { type TArg, type TRet } from './utils.ts'

const _1n = /* @__PURE__ */ BigInt(1)
const _2n = /* @__PURE__ */ BigInt(2)
const _3n = /* @__PURE__ */ BigInt(3)
// prettier-ignore
const _5n = /* @__PURE__ */ BigInt(5)

// P = 2n**255n - 19n
const ed25519_CURVE_p = /* @__PURE__ */ BigInt('0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffed')

function ed25519_pow_2_252_3(x: bigint) {
  // prettier-ignore
  const _10n = BigInt(10), _20n = BigInt(20), _40n = BigInt(40), _80n = BigInt(80);
  const P = ed25519_CURVE_p;
  const x2 = (x * x) % P;
  const b2 = (x2 * x) % P; // x^3, 11
  const b4 = (pow2(b2, _2n, P) * b2) % P; // x^15, 1111
  const b5 = (pow2(b4, _1n, P) * x) % P; // x^31
  const b10 = (pow2(b5, _5n, P) * b5) % P;
  const b20 = (pow2(b10, _10n, P) * b10) % P;
  const b40 = (pow2(b20, _20n, P) * b20) % P;
  const b80 = (pow2(b40, _40n, P) * b40) % P;
  const b160 = (pow2(b80, _80n, P) * b80) % P;
  const b240 = (pow2(b160, _80n, P) * b80) % P;
  const b250 = (pow2(b240, _10n, P) * b10) % P;
  const pow_p_5_8 = (pow2(b250, _2n, P) * x) % P;
  // ^ This is x^((p-5)/8); multiply by x once more to get x^((p+3)/8).
  return { pow_p_5_8, b2 };
}

// Mutates and returns the provided 32-byte buffer in place.
function adjustScalarBytes(bytes: TArg<Uint8Array>): TRet<Uint8Array> {
  // Section 5: For X25519, in order to decode 32 random bytes as an integer scalar,
  // set the three least significant bits of the first byte
  bytes[0] &= 248; // 0b1111_1000
  // and the most significant bit of the last to zero,
  bytes[31] &= 127; // 0b0111_1111
  // set the second most significant bit of the last byte to 1
  bytes[31] |= 64; // 0b0100_0000
  return bytes as TRet<Uint8Array>;
}

export const x25519: TRet<MontgomeryECDH> = /* @__PURE__ */ (() => {
  const P = ed25519_CURVE_p;
  const powPminus2 = (x: bigint): bigint => {
    // x^(p-2) aka x^(2^255-21)
    const { pow_p_5_8, b2 } = ed25519_pow_2_252_3(x);
    return mod(pow2(pow_p_5_8, _3n, P) * b2, P);
  };
  return montgomery({
    P,
    type: 'x25519',
    powPminus2,
    adjustScalarBytes,
  });
})();
