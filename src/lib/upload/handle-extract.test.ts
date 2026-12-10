import { describe, expect, test, vi } from 'vitest'
import gofood from '../receipt/__fixtures__/gofood-acuan.json'
import { UnreadableReceiptError } from '../receipt/extract'
import { ParsedReceiptSchema } from '../receipt/schema'
import { handleExtract, MAX_UPLOAD_BYTES } from './handle-extract'

const receipt = ParsedReceiptSchema.parse(gofood)
const jpeg = (bytes: number) => new File([new Uint8Array(bytes)], 'struk.jpg', { type: 'image/jpeg' })
const deps = (over: Partial<Parameters<typeof handleExtract>[1]> = {}) => ({
  isBot: async () => false,
  allowUpload: async () => true,
  extract: vi.fn(async () => ({ receipt, model: 'm', issues: [] })),
  ...over,
})

describe('handleExtract', () => {
  test('struk terbaca', async () => {
    expect(await handleExtract(jpeg(10), deps())).toEqual({ ok: true, receipt, issues: [] })
  })
  test('file terlalu besar', async () => {
    const d = deps()
    expect(await handleExtract(jpeg(MAX_UPLOAD_BYTES + 1), d)).toEqual({ ok: false, error: 'too_large' })
    expect(d.extract).not.toHaveBeenCalled()
  })
  test('jenis file tidak didukung', async () => {
    const gif = new File([new Uint8Array(5)], 'a.gif', { type: 'image/gif' })
    expect(await handleExtract(gif, deps())).toEqual({ ok: false, error: 'unsupported' })
  })
  test('kena batas upload', async () => {
    expect(await handleExtract(jpeg(10), deps({ allowUpload: async () => false }))).toEqual({ ok: false, error: 'rate_limited' })
  })
  test('bot ditolak sebelum hitung kuota', async () => {
    const allowUpload = vi.fn(async () => true)
    expect(await handleExtract(jpeg(10), deps({ isBot: async () => true, allowUpload }))).toEqual({ ok: false, error: 'bot' })
    expect(allowUpload).not.toHaveBeenCalled()
  })
  test('struk tidak terbaca', async () => {
    const extract = vi.fn(async () => {
      throw new UnreadableReceiptError('x')
    })
    expect(await handleExtract(jpeg(10), deps({ extract }))).toEqual({ ok: false, error: 'unreadable' })
  })
})
