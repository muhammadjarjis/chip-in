import type { ParsedReceipt } from './schema'

export type ReceiptIssue = { code: 'line_total' | 'subtotal' | 'total'; message: string; expected: number; actual: number }

export function validateReceipt(r: ParsedReceipt): ReceiptIssue[] {
  const issues: ReceiptIssue[] = []
  for (const item of r.items) {
    const expected = item.qty * item.unitPrice
    if (expected !== item.lineTotal) {
      issues.push({ code: 'line_total', message: `${item.name}: ${item.qty} × harga satuan tidak sama dengan total baris`, expected, actual: item.lineTotal })
    }
  }
  const linesSum = r.items.reduce((s, i) => s + i.lineTotal, 0)
  if (r.subtotal !== null && r.subtotal !== linesSum) {
    issues.push({ code: 'subtotal', message: 'Jumlah semua item tidak sama dengan subtotal di struk', expected: linesSum, actual: r.subtotal })
  }
  const base = r.subtotal ?? linesSum
  const expectedTotal = base + r.adjustments.filter((a) => !a.included).reduce((s, a) => s + a.amount, 0)
  if (expectedTotal !== r.totalPaid) {
    issues.push({ code: 'total', message: 'Subtotal ditambah biaya dan diskon tidak sama dengan total bayar', expected: expectedTotal, actual: r.totalPaid })
  }
  return issues
}
