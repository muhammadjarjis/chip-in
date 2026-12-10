import { beforeEach, expect, test } from 'vitest'
import { createBill, getBillState, joinBill } from '@/db/bills'
import { claimPaidAs, claimRestAs, isHostToken, lockAs, setPaidAs } from '@/lib/bill-commands'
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

const person = async (name: string) => (await getBillState(billId))!.participants.find((p) => p.name === name)!

test('peserta bilang sudah bayar: menunggu konfirmasi, belum lunas', async () => {
  const a = await joinBill(billId, 'A')
  await claimPaidAs(billId, a.token, notify)
  const p = await person('A')
  expect(p.claimedPaidAt).not.toBeNull()
  expect(p.paidAt).toBeNull()
})

test('hanya penalang yang bisa menandai lunas', async () => {
  const a = await joinBill(billId, 'A')
  const b = await joinBill(billId, 'B')
  await expect(setPaidAs(billId, a.token, a.participantId, true, notify)).rejects.toThrow()
  await expect(setPaidAs(billId, a.token, b.participantId, true, notify)).rejects.toThrow()
  await expect(claimPaidAs(billId, hostToken, notify)).rejects.toThrow()
  await setPaidAs(billId, hostToken, b.participantId, true, notify)
  expect((await person('B')).paidAt).not.toBeNull()
})

test('peserta biasa tidak bisa mengambil semua sisa item', async () => {
  const a = await joinBill(billId, 'A')
  await expect(claimRestAs(billId, a.token, notify)).rejects.toThrow()
})

test('penalang menolak klaim bayar: kembali ke belum bayar', async () => {
  const a = await joinBill(billId, 'A')
  await claimPaidAs(billId, a.token, notify)
  await setPaidAs(billId, hostToken, a.participantId, false, notify)
  const p = await person('A')
  expect([p.claimedPaidAt, p.paidAt]).toEqual([null, null])
})

test('link penalang hanya berlaku untuk token penalang', async () => {
  const a = await joinBill(billId, 'A')
  expect(await isHostToken(billId, hostToken)).toBe(true)
  expect(await isHostToken(billId, a.token)).toBe(false)
  expect(await isHostToken(billId, 'salah')).toBe(false)
  expect(await isHostToken('bukanbill123', hostToken)).toBe(false)
})
