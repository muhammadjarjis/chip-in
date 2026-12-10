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
  const unpaid = s.participants.filter((p) => !p.isHost && !p.paidAt)
  if (unpaid.length === 0) return `Semua udah lunas buat ${place(s)}. Makasih!`
  return [
    `Yang belum transfer buat ${place(s)}:`,
    ...unpaid.map((p) => `- ${p.name} ${rupiah(due(s, p.id, p.amountDue))}`),
    s.payTo ? `Transfer ke: ${s.payTo}` : null,
    `Rincian: ${url}`,
  ]
    .filter((l) => l !== null)
    .join('\n')
}
