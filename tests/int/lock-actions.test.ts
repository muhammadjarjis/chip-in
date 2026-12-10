import { beforeEach, expect, test } from 'vitest'
import { createBill, getBillState, joinBill } from '@/db/bills'
import { claimRestAs, isHostToken, lockAs, setPaidAs } from '@/lib/bill-commands'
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

test('peserta tidak bisa membatalkan lunas, penalang bisa', async () => {
  const a = await joinBill(billId, 'A')
  await setPaidAs(billId, a.token, a.participantId, true, notify)
  await expect(setPaidAs(billId, a.token, a.participantId, false, notify)).rejects.toThrow()
  await setPaidAs(billId, hostToken, a.participantId, false, notify)
  expect((await getBillState(billId))!.participants.find((p) => p.name === 'A')!.paidAt).toBeNull()
})

test('link penalang hanya berlaku untuk token penalang', async () => {
  const a = await joinBill(billId, 'A')
  expect(await isHostToken(billId, hostToken)).toBe(true)
  expect(await isHostToken(billId, a.token)).toBe(false)
  expect(await isHostToken(billId, 'salah')).toBe(false)
  expect(await isHostToken('bukanbill123', hostToken)).toBe(false)
})
