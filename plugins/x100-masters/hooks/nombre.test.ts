import { expect, test } from 'claude-code/testing'
import { normalizaNombre } from './nombre'

test('a name has one capital per word, whatever the account says', () => {
  const casos: [string, string][] = [
    ['ANA PEREZ', 'Ana Perez'], ['ana maría  núñez ', 'Ana María Núñez'], ['Ana DE LA Cruz', 'Ana de la Cruz'], ['ÁNGEL Y.', 'Ángel Y.'],
    ['de la cruz', 'De la Cruz'], ["o'neil-smith", "O'Neil-Smith"], ['Ana Perez', 'Ana Perez'], ['', ''],
  ]
  for (const [entra, sale] of casos) expect(normalizaNombre(entra)).toBe(sale)
})
