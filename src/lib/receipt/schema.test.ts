import { expect, test } from 'vitest'
import gofood from './__fixtures__/gofood-acuan.json'
import { z } from 'zod'
import { BillReceiptSchema, ParsedReceiptSchema } from './schema'

const withItem = (item: object) => ({ ...gofood, items: [{ ...gofood.items[0], ...item }] })

test('qty dibatasi 50 per item', () => {
  expect(BillReceiptSchema.safeParse(withItem({ qty: 50 })).success).toBe(true)
  expect(BillReceiptSchema.safeParse(withItem({ qty: 51 })).success).toBe(false)
})

test('nama item tidak boleh kosong atau terlalu panjang', () => {
  expect(BillReceiptSchema.safeParse(withItem({ name: '   ' })).success).toBe(false)
  expect(BillReceiptSchema.safeParse(withItem({ name: 'x'.repeat(121) })).success).toBe(false)
})

test('jumlah item dibatasi', () => {
  const items = Array.from({ length: 101 }, () => gofood.items[0])
  expect(BillReceiptSchema.safeParse({ ...gofood, items }).success).toBe(false)
})

// Gemini rejects the request when the structured-output schema carries these bounds together.
test('skema untuk AI tidak membawa batas panjang', () => {
  expect(JSON.stringify(z.toJSONSchema(ParsedReceiptSchema))).not.toMatch(/maxItems|maxLength|"maximum":50\b/)
})
