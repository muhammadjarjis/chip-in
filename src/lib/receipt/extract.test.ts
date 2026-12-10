import { MockLanguageModelV4 } from 'ai/test'
import { afterEach, describe, expect, test, vi } from 'vitest'
import gofood from './__fixtures__/gofood-acuan.json'
import { extractReceipt, FALLBACK_MODEL, PRIMARY_MODEL, UnreadableReceiptError } from './extract'

const file = { data: new Uint8Array([1, 2, 3]), mediaType: 'image/jpeg' as const }

function modelReturning(text: string) {
  const model = new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: 'text', text }],
      finishReason: { unified: 'stop', raw: undefined },
      usage: {
        inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
        outputTokens: { total: 1, text: 1, reasoning: undefined },
      },
      warnings: [],
    }),
  })
  return model
}

const wrongTotal = JSON.stringify({ ...gofood, totalPaid: 40000 })
const twoIssues = JSON.stringify({ ...gofood, subtotal: 1, totalPaid: 40000 })

afterEach(() => vi.unstubAllEnvs())

describe('extractReceipt', () => {
  test('hasil primary valid tidak memanggil cadangan', async () => {
    const primary = modelReturning(JSON.stringify(gofood))
    const fallback = modelReturning(JSON.stringify(gofood))
    const r = await extractReceipt(file, { primary, fallback })
    expect(r.model).toBe(PRIMARY_MODEL)
    expect(r.issues).toEqual([])
    expect(r.receipt.totalPaid).toBe(32500)
    expect(fallback.doGenerateCalls).toHaveLength(0)
  })

  test('primary gagal cek angka, cadangan valid dipakai', async () => {
    const fallback = modelReturning(JSON.stringify(gofood))
    const r = await extractReceipt(file, { primary: modelReturning(wrongTotal), fallback })
    expect(fallback.doGenerateCalls).toHaveLength(1)
    expect(r.model).toBe(FALLBACK_MODEL)
    expect(r.issues).toEqual([])
  })

  test('cadangan lebih buruk, hasil primary dikembalikan beserta issue', async () => {
    const r = await extractReceipt(file, { primary: modelReturning(wrongTotal), fallback: modelReturning(twoIssues) })
    expect(r.model).toBe(PRIMARY_MODEL)
    expect(r.issues.map((i) => i.code)).toEqual(['total'])
  })

  test('keduanya tidak bisa dibaca', async () => {
    await expect(extractReceipt(file, { primary: modelReturning('bukan json'), fallback: modelReturning('{}') })).rejects.toBeInstanceOf(
      UnreadableReceiptError,
    )
  })

  test('file dikirim sebagai file part ke model', async () => {
    const primary = modelReturning(JSON.stringify(gofood))
    await extractReceipt(file, { primary })
    const prompt = JSON.stringify(primary.doGenerateCalls[0].prompt)
    expect(prompt).toContain('image/jpeg')
  })

  test('mode AI palsu mengembalikan fixture tanpa memanggil model', async () => {
    vi.stubEnv('PATUNGAN_FAKE_AI', '1')
    const primary = modelReturning('x')
    const r = await extractReceipt(file, { primary })
    expect(r.receipt).toEqual(gofood)
    expect(primary.doGenerateCalls).toHaveLength(0)
  })

  test('foto bukan struk (tidak ada item) dianggap tidak terbaca', async () => {
    const empty = JSON.stringify({ ...gofood, items: [], subtotal: null, adjustments: [], totalPaid: 0, merchant: null })
    await expect(extractReceipt(file, { primary: modelReturning(empty), fallback: modelReturning(empty) })).rejects.toBeInstanceOf(UnreadableReceiptError)
  })
})
