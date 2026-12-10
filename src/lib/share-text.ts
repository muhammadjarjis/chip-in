import { rupiah } from './format'
import type { PublicBillState } from './public-state'

const due = (s: PublicBillState, id: string, amountDue: number | null) => amountDue ?? s.preview.shares[id] ?? 0
const place = (s: PublicBillState) => s.merchant ?? 'patungan kita'

export function summaryText(s: PublicBillState, url: string) {
  const lines = s.participants.map((p) => {
    const name = p.isHost ? `${p.name} (penalang)` : p.name
    const paid = !p.isHost && p.paidAt ? ' (lunas)' : ''
    return `${name} — ${rupiah(due(s, p.id, p.amountDue))}${paid}`
  })
  return [`Patungan ${place(s)}`, `Total ${rupiah(s.totalPaid)}`, '', ...lines, '', s.payTo ? `Transfer ke: ${s.payTo}` : null, `Rincian: ${url}`]
    .filter((l) => l !== null)
    .join('\n')
}

export function reminderText(s: PublicBillState, url: string) {
  const waiting = s.participants.filter((p) => !p.isHost && !p.paidAt && p.claimedPaidAt)
  const unpaid = s.participants.filter((p) => !p.isHost && !p.paidAt && !p.claimedPaidAt)
  if (unpaid.length === 0 && waiting.length === 0) return `Semua udah lunas buat ${place(s)}. Makasih!`
  return [
    `Yang belum transfer buat ${place(s)}:`,
    ...unpaid.map((p) => `- ${p.name} ${rupiah(due(s, p.id, p.amountDue))}`),
    waiting.length ? `Menunggu dicek penalang: ${waiting.map((p) => p.name).join(', ')}` : null,
    s.payTo ? `Transfer ke: ${s.payTo}` : null,
    `Rincian: ${url}`,
  ]
    .filter((l) => l !== null)
    .join('\n')
}

/** The line under the merchant in a link preview. No names or per-person amounts. */
export function previewLine(s: Pick<PublicBillState, 'totalPaid' | 'participants' | 'lockedAt'>) {
  const base = `Total ${rupiah(s.totalPaid)}, ${s.participants.length} orang`
  if (!s.lockedAt) return base
  const payers = s.participants.filter((p) => !p.isHost)
  return `${base}, ${payers.filter((p) => p.paidAt).length}/${payers.length} lunas`
}
