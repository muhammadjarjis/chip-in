import { UnreadableReceiptError, type ExtractResult, type ReceiptFile } from '../receipt/extract'
import type { ParsedReceipt } from '../receipt/schema'
import type { ReceiptIssue } from '../receipt/validate'

// Vercel caps function request bodies at 4.5 MB; prepared photos are far smaller.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024
const TYPES = new Set<ReceiptFile['mediaType']>(['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])

export type ExtractResponse =
  | { ok: true; receipt: ParsedReceipt; issues: ReceiptIssue[] }
  | { ok: false; error: 'unreadable' | 'too_large' | 'unsupported' | 'rate_limited' | 'bot' }

export async function handleExtract(
  file: File,
  deps: { isBot: () => Promise<boolean>; allowUpload: () => Promise<boolean>; extract: (f: ReceiptFile) => Promise<ExtractResult> },
): Promise<ExtractResponse> {
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: 'too_large' }
  if (!TYPES.has(file.type as ReceiptFile['mediaType'])) return { ok: false, error: 'unsupported' }
  if (await deps.isBot()) return { ok: false, error: 'bot' }
  if (!(await deps.allowUpload())) return { ok: false, error: 'rate_limited' }
  try {
    const { receipt, issues } = await deps.extract({ data: new Uint8Array(await file.arrayBuffer()), mediaType: file.type as ReceiptFile['mediaType'] })
    return { ok: true, receipt, issues }
  } catch (e) {
    if (e instanceof UnreadableReceiptError) return { ok: false, error: 'unreadable' }
    throw e
  }
}
