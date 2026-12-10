import { beforeEach, expect, test } from 'vitest'
import { createBill, getBillState, joinBill } from '@/db/bills'
import { claimRestAs, lockAs, setPaidAs } from '@/lib/bill-commands'
import { freshDb, gofoodReceipt } from './helpers'

const notify = async () => {}
let billId: string, hostToken: string

beforeEach(async () => {
  await freshDb()
  ;({ billId, hostToken } = await createBill({ receipt: gofoodReceipt, hostName: 'C', payTo: null, mode: 'proportional' }))
})

test('hanya host yang bisa mengunci', async () => {
  const a = await joinBill(billId, 'A')
  await expect(lockAs(billId, a.token, notify)).rejects.toThrow()
})

test('host: kunci ditolak bila ada sisa, lalu ambil sisa dan kunci', async () => {
  expect((await lockAs(billId, hostToken, notify)).ok).toBe(false)
  await claimRestAs(billId, hostToken, notify)
  expect(await lockAs(billId, hostToken, notify)).toEqual({ ok: true })
})

test('peserta hanya bisa menandai dirinya sendiri sudah bayar', async () => {
  const a = await joinBill(billId, 'A')
  const b = await joinBill(billId, 'B')
  await expect(setPaidAs(billId, a.token, b.participantId, true, notify)).rejects.toThrow()
  await setPaidAs(billId, a.token, a.participantId, true, notify)
  await setPaidAs(billId, hostToken, b.participantId, true, notify)
  const paid = (await getBillState(billId))!.participants.filter((p) => p.paidAt).map((p) => p.name)
  expect(paid).toEqual(['A', 'B'])
})

test('peserta biasa tidak bisa mengambil semua sisa item', async () => {
  const a = await joinBill(billId, 'A')
  await expect(claimRestAs(billId, a.token, notify)).rejects.toThrow()
})
