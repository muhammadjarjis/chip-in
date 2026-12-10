import { expect, test } from 'vitest'
import { targetSize } from './prepare'

test('foto besar dikecilkan, sisi terpanjang 1600', () => {
  expect(targetSize(4000, 3000)).toEqual({ w: 1600, h: 1200 })
  expect(targetSize(3000, 4000)).toEqual({ w: 1200, h: 1600 })
})

test('foto kecil tidak diubah', () => {
  expect(targetSize(800, 600)).toEqual({ w: 800, h: 600 })
})
