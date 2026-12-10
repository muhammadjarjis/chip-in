import { beforeEach, expect, test } from 'vitest'
import { allowUpload } from '@/lib/rate-limit'
import { freshDb } from './helpers'

beforeEach(async () => {
  await freshDb()
})

test('maksimal 20 ekstraksi per jam per IP', async () => {
  for (let i = 0; i < 20; i++) expect(await allowUpload('ip-a')).toBe(true)
  expect(await allowUpload('ip-a')).toBe(false)
  expect(await allowUpload('ip-b')).toBe(true)
})
