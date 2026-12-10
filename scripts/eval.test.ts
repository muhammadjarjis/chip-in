import { expect, test } from 'vitest'
import gofood from '../src/lib/receipt/__fixtures__/gofood-acuan.json'
import { ParsedReceiptSchema } from '../src/lib/receipt/schema'
import { scoreReceipt } from './eval-score'

const expected = ParsedReceiptSchema.parse(gofood)

test('struk identik', () => {
  expect(scoreReceipt(expected, expected)).toEqual({ totalMatch: true, itemAccuracy: 1 })
})

test('satu dari enam item salah harga', () => {
  const actual = structuredClone(expected)
  actual.items[1].unitPrice = 4000
  expect(scoreReceipt(expected, actual).itemAccuracy).toBeCloseTo(5 / 6)
})

test('nama item dibandingkan tanpa beda huruf besar dan spasi', () => {
  const actual = structuredClone(expected)
  actual.items[0].name = '  paket soto  ayam kampung + NASI '
  expect(scoreReceipt(expected, actual).itemAccuracy).toBe(1)
})

test('total berbeda', () => {
  expect(scoreReceipt(expected, { ...expected, totalPaid: 1 }).totalMatch).toBe(false)
})

test('item berlebih menurunkan akurasi', () => {
  const actual = { ...expected, items: [...expected.items, { name: 'Kerupuk', qty: 1, unitPrice: 1000, lineTotal: 1000 }] }
  expect(scoreReceipt(expected, actual).itemAccuracy).toBeCloseTo(6 / 7)
})
