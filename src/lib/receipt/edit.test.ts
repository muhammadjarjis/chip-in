import { expect, test } from 'vitest'
import { withKind } from './edit'

test('ganti jenis biaya ikut mengganti labelnya', () => {
  expect(withKind({ kind: 'tax', label: 'Pajak', amount: 5000, included: false }, 'service')).toEqual({ kind: 'service', label: 'Service', amount: 5000, included: false })
})

test('ganti ke diskon membuat jumlahnya negatif, dan "sudah termasuk" hanya untuk pajak dan service', () => {
  expect(withKind({ kind: 'tax', label: 'PB1', amount: 5000, included: true }, 'discount')).toEqual({ kind: 'discount', label: 'Diskon', amount: -5000, included: false })
})
