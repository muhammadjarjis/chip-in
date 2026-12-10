import type { ParsedReceipt } from '../src/lib/receipt/schema'

const norm = (s: string) => s.toLowerCase().trim().replace(/\s+/g, ' ')
const key = (i: ParsedReceipt['items'][number]) => `${norm(i.name)}|${i.qty}|${i.unitPrice}|${i.lineTotal}`

export function scoreReceipt(expected: ParsedReceipt, actual: ParsedReceipt) {
  const pool = expected.items.map(key)
  let matched = 0
  for (const k of actual.items.map(key)) {
    const at = pool.indexOf(k)
    if (at >= 0) {
      pool.splice(at, 1)
      matched++
    }
  }
  const denom = Math.max(expected.items.length, actual.items.length)
  return { totalMatch: expected.totalPaid === actual.totalPaid, itemAccuracy: denom === 0 ? 1 : matched / denom }
}
