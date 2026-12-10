import { expect, test } from 'vitest'
import { rupiah } from './format'

test('format rupiah dengan titik ribuan', () => {
  expect(rupiah(20489)).toBe('Rp20.489')
  expect(rupiah(-13501)).toBe('-Rp13.501')
  expect(rupiah(0)).toBe('Rp0')
})
