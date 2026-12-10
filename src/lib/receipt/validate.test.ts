import { describe, expect, test } from 'vitest'
import gofood from './__fixtures__/gofood-acuan.json'
import { ParsedReceiptSchema, type ParsedReceipt } from './schema'
import { validateReceipt } from './validate'

const base = (over: Partial<ParsedReceipt>): ParsedReceipt => ({
  source: 'paper',
  platform: null,
  merchant: 'Kafe',
  items: [{ name: 'Latte', qty: 2, unitPrice: 50000, lineTotal: 100000 }],
  subtotal: 100000,
  adjustments: [],
  totalPaid: 100000,
  ...over,
})

describe('ParsedReceiptSchema', () => {
  test('menerima fixture gofood acuan', () => {
    expect(ParsedReceiptSchema.parse(gofood)).toEqual(gofood)
  })
  test('membuang field data pribadi', () => {
    const parsed = ParsedReceiptSchema.parse({ ...gofood, customerName: 'X', address: 'Y' })
    expect(parsed).not.toHaveProperty('customerName')
    expect(parsed).not.toHaveProperty('address')
  })
})

describe('validateReceipt', () => {
  test('gofood acuan valid', () => {
    expect(validateReceipt(ParsedReceiptSchema.parse(gofood))).toEqual([])
  })
  test('struk kafe dengan service lalu pajak dari subtotal + service', () => {
    const r = base({
      adjustments: [
        { kind: 'service', label: 'Service 5%', amount: 5000, included: false },
        { kind: 'tax', label: 'PB1 10%', amount: 10500, included: false },
      ],
      totalPaid: 115500,
    })
    expect(validateReceipt(r)).toEqual([])
  })
  test('pajak sudah termasuk harga tidak dihitung dua kali', () => {
    const r = base({ adjustments: [{ kind: 'tax', label: 'Incl. tax', amount: 9091, included: true }] })
    expect(validateReceipt(r)).toEqual([])
  })
  test('qty x harga satuan beda dengan total baris', () => {
    const r = base({ items: [{ name: 'Latte', qty: 2, unitPrice: 50000, lineTotal: 90000 }], subtotal: 90000, totalPaid: 90000 })
    expect(validateReceipt(r)).toEqual([expect.objectContaining({ code: 'line_total', expected: 100000, actual: 90000 })])
  })
  test('jumlah baris beda dengan subtotal', () => {
    const r = base({ subtotal: 120000, totalPaid: 120000 })
    expect(validateReceipt(r)).toEqual([expect.objectContaining({ code: 'subtotal', expected: 100000, actual: 120000 })])
  })
  test('subtotal + biaya beda dengan total bayar', () => {
    const r = base({ adjustments: [{ kind: 'service', label: 'Service', amount: 5000, included: false }], totalPaid: 107000 })
    expect(validateReceipt(r)).toEqual([expect.objectContaining({ code: 'total', expected: 105000, actual: 107000 })])
  })
  test('tanpa subtotal tertulis, total dicek dari jumlah baris', () => {
    expect(validateReceipt(base({ subtotal: null }))).toEqual([])
  })
})
