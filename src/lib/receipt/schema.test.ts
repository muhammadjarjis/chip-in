import { expect, test } from 'vitest'
import gofood from './__fixtures__/gofood-acuan.json'
import { ParsedReceiptSchema } from './schema'

const withItem = (item: object) => ({ ...gofood, items: [{ ...gofood.items[0], ...item }] })

test('qty dibatasi 50 per item', () => {
  expect(ParsedReceiptSchema.safeParse(withItem({ qty: 50 })).success).toBe(true)
  expect(ParsedReceiptSchema.safeParse(withItem({ qty: 51 })).success).toBe(false)
})

test('nama item tidak boleh kosong atau terlalu panjang', () => {
  expect(ParsedReceiptSchema.safeParse(withItem({ name: '   ' })).success).toBe(false)
  expect(ParsedReceiptSchema.safeParse(withItem({ name: 'x'.repeat(121) })).success).toBe(false)
})

test('jumlah item dibatasi', () => {
  const items = Array.from({ length: 101 }, () => gofood.items[0])
  expect(ParsedReceiptSchema.safeParse({ ...gofood, items }).success).toBe(false)
})
