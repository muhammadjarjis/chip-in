import { describe, expect, test } from 'vitest'
import type { PublicBillState } from './public-state'
import { previewLine, reminderText, summaryText } from './share-text'

const state = (paid: Record<string, boolean> = {}, claimed: Record<string, boolean> = {}): PublicBillState => ({
  id: 'abc',
  merchant: 'Soto SSB Hj. Hesti',
  source: 'online',
  mode: 'proportional',
  payTo: 'GoPay 0812',
  totalPaid: 32500,
  lockedAt: '2026-12-10T12:00:00.000Z',
  items: [],
  adjustments: [],
  claims: [],
  participants: [
    { id: 'c', name: 'C', isHost: true, paidAt: null, claimedPaidAt: null, amountDue: 4946 },
    { id: 'a', name: 'A', isHost: false, paidAt: paid.a ? '2026-12-10T12:05:00.000Z' : null, claimedPaidAt: claimed.a ? '2026-12-10T12:04:00.000Z' : null, amountDue: 20489 },
    { id: 'b', name: 'B', isHost: false, paidAt: paid.b ? '2026-12-10T12:05:00.000Z' : null, claimedPaidAt: claimed.b ? '2026-12-10T12:04:00.000Z' : null, amountDue: 7065 },
  ],
  preview: { shares: {}, menu: {}, unclaimed: [] },
})

const url = 'https://patungan.app/b/abc'

describe('summaryText', () => {
  test('berisi bagian tiap orang, total, info bayar, dan link', () => {
    const t = summaryText(state(), url)
    expect(t).toContain('A — Rp20.489')
    expect(t).toContain('B — Rp7.065')
    expect(t).toContain('C (penalang) — Rp4.946')
    expect(t).toContain('Rp32.500')
    expect(t).toContain('GoPay 0812')
    expect(t).toContain(url)
  })
  test('yang sudah bayar ditandai lunas', () => {
    expect(summaryText(state({ a: true }), url)).toContain('A — Rp20.489 (lunas)')
  })
})

describe('reminderText', () => {
  test('hanya menyebut yang belum bayar, tanpa penalang', () => {
    const t = reminderText(state({ a: true }), url)
    expect(t).toContain('B Rp7.065')
    expect(t).not.toContain('A Rp20.489')
    expect(t).not.toContain('C Rp4.946')
    expect(t).toContain(url)
  })
  test('semua lunas', () => {
    expect(reminderText(state({ a: true, b: true }), url)).toContain('Semua udah lunas')
  })
  test('yang sudah bilang bayar tidak ditagih lagi, tapi ditandai menunggu dicek', () => {
    const t = reminderText(state({}, { a: true }), url)
    expect(t).not.toContain('- A Rp20.489')
    expect(t).toContain('- B Rp7.065')
    expect(t).toContain('Menunggu dicek penalang: A')
  })
})

describe('previewLine', () => {
  test('sebelum dikunci: total dan jumlah orang saja', () => {
    expect(previewLine({ ...state(), lockedAt: null })).toBe('Total Rp32.500, 3 orang')
  })
  test('sesudah dikunci: berapa dari yang patungan sudah lunas, penalang tidak dihitung', () => {
    expect(previewLine(state({ a: true }))).toBe('Total Rp32.500, 3 orang, 1/2 lunas')
  })
})
