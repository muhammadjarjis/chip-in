import { generateText, Output, type LanguageModel } from 'ai'
import gofoodFixture from './__fixtures__/gofood-acuan.json'
import { RECEIPT_INSTRUCTIONS } from './prompt'
import { ParsedReceiptSchema, type ParsedReceipt } from './schema'
import { validateReceipt, type ReceiptIssue } from './validate'

export const PRIMARY_MODEL = 'anthropic/claude-haiku-5.5'
export const FALLBACK_MODEL = 'google/gemini-3.8-flash'

export type ReceiptFile = { data: Uint8Array; mediaType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf' }
export type ExtractResult = { receipt: ParsedReceipt; model: string; issues: ReceiptIssue[] }
export class UnreadableReceiptError extends Error {}

async function attempt(model: LanguageModel, file: ReceiptFile) {
  try {
    const { output } = await generateText({
      model,
      output: Output.object({ schema: ParsedReceiptSchema }),
      system: RECEIPT_INSTRUCTIONS,
      messages: [{ role: 'user', content: [{ type: 'file', data: file.data, mediaType: file.mediaType }] }],
    })
    const receipt = ParsedReceiptSchema.parse(output)
    return { receipt, issues: validateReceipt(receipt) }
  } catch (error) {
    console.warn('receipt extraction failed', { error: error instanceof Error ? error.name : 'unknown' })
    return null
  }
}

export async function extractReceipt(
  file: ReceiptFile,
  deps: { primary?: LanguageModel; fallback?: LanguageModel } = {},
): Promise<ExtractResult> {
  if (process.env.PATUNGAN_FAKE_AI === '1') {
    return { receipt: ParsedReceiptSchema.parse(gofoodFixture), model: 'fake', issues: [] }
  }
  const first = await attempt(deps.primary ?? PRIMARY_MODEL, file)
  if (first && first.issues.length === 0) return { ...first, model: PRIMARY_MODEL }

  const second = await attempt(deps.fallback ?? FALLBACK_MODEL, file)
  if (second && (!first || second.issues.length < first.issues.length)) return { ...second, model: FALLBACK_MODEL }
  if (first) return { ...first, model: PRIMARY_MODEL }
  throw new UnreadableReceiptError('Struk tidak bisa dibaca')
}
