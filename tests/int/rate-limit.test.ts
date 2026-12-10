import { beforeEach, expect, test } from 'vitest'
import { allowBillCreate, allowUpload } from '@/lib/rate-limit'
import { freshDb } from './helpers'

beforeEach(async () => {
  await freshDb()
})

test('maksimal 20 ekstraksi per jam per IP', async () => {
  for (let i = 0; i < 20; i++) expect(await allowUpload('ip-a')).toBe(true)
  expect(await allowUpload('ip-a')).toBe(false)
  expect(await allowUpload('ip-b')).toBe(true)
})

test('maksimal 10 bill baru per jam per IP, terpisah dari kuota ekstraksi', async () => {
  for (let i = 0; i < 10; i++) expect(await allowBillCreate('ip-a')).toBe(true)
  expect(await allowBillCreate('ip-a')).toBe(false)
  expect(await allowUpload('ip-a')).toBe(true)
  expect(await allowBillCreate('ip-b')).toBe(true)
})
