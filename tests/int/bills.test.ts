import { beforeEach, describe, expect, test } from 'vitest'
import { sql } from 'drizzle-orm'
import {
  BillLockedError, claimAllUnclaimed, createBill, deleteBillsOlderThan, getBillState, joinBill, lockBill,
  participantFromToken, rejoinAs, setShared, toggleClaim,
} from '@/db/bills'
import { freshDb, gofoodReceipt } from './helpers'

let db: Awaited<ReturnType<typeof freshDb>>
beforeEach(async () => {
  db = await freshDb()
})

const newGofoodBill = () => createBill({ receipt: gofoodReceipt, hostName: 'C', payTo: 'GoPay 0812', mode: 'proportional' })
const itemId = async (billId: string, name: string) => (await getBillState(billId))!.items.find((i) => i.name.startsWith(name))!.id

describe('bills', () => {
  test('createBill menyimpan item, adjustment, dan host', async () => {
    const { billId, hostToken } = await newGofoodBill()
    const s = await getBillState(billId)
    expect(s?.items).toHaveLength(6)
    expect(s?.adjustments).toHaveLength(3)
    expect(s?.participants).toEqual([expect.objectContaining({ name: 'C', isHost: true })])
    expect(await participantFromToken(billId, hostToken)).toEqual({ id: s!.participants[0].id, isHost: true })
    expect(await participantFromToken(billId, 'salah')).toBeNull()
  })

  test('dua orang bernama sama dibedakan', async () => {
    const { billId } = await newGofoodBill()
    await joinBill(billId, 'Budi')
    await joinBill(billId, ' Budi ')
    const names = (await getBillState(billId))!.participants.map((p) => p.name)
    expect(names).toEqual(['C', 'Budi', 'Budi 2'])
  })

  test('rejoinAs mengganti token, host tidak bisa diambil alih', async () => {
    const { billId } = await newGofoodBill()
    const budi = await joinBill(billId, 'Budi')
    const { token } = await rejoinAs(billId, budi.participantId)
    expect(await participantFromToken(billId, token)).toEqual({ id: budi.participantId, isHost: false })
    expect(await participantFromToken(billId, budi.token)).toBeNull()
    const host = (await getBillState(billId))!.participants[0]
    await expect(rejoinAs(billId, host.id)).rejects.toThrow()
  })

  test('klaim bersamaan pada unit yang sama: hanya satu menang', async () => {
    const { billId } = await newGofoodBill()
    const people = await Promise.all(Array.from({ length: 10 }, (_, i) => joinBill(billId, `P${i}`)))
    const soto = await itemId(billId, 'Paket Soto')
    await Promise.allSettled(people.map((p) => toggleClaim(billId, p.participantId, soto, 0)))
    expect((await getBillState(billId))!.claims.filter((c) => c.itemId === soto)).toHaveLength(1)
  })

  test('unit makan bareng bisa diklaim banyak orang', async () => {
    const { billId } = await newGofoodBill()
    const people = await Promise.all(['A', 'B', 'D'].map((n) => joinBill(billId, n)))
    const soto = await itemId(billId, 'Paket Soto')
    await setShared(billId, soto, true)
    for (const p of people) await toggleClaim(billId, p.participantId, soto, 0)
    expect((await getBillState(billId))!.claims.filter((c) => c.itemId === soto)).toHaveLength(3)
  })

  test('klaim lagi pada unit sendiri membatalkan klaim', async () => {
    const { billId } = await newGofoodBill()
    const a = await joinBill(billId, 'A')
    const teh = await itemId(billId, 'Teh')
    await toggleClaim(billId, a.participantId, teh, 0)
    await toggleClaim(billId, a.participantId, teh, 0)
    expect((await getBillState(billId))!.claims).toEqual([])
  })

  test('kunci ditolak bila ada unit belum diklaim, lalu berhasil setelah sisanya diambil host', async () => {
    const { billId } = await newGofoodBill()
    const a = await joinBill(billId, 'A')
    const b = await joinBill(billId, 'B')
    for (const n of ['Paket Soto', 'Teh']) await toggleClaim(billId, a.participantId, await itemId(billId, n), 0)
    for (const n of ['Tahu Isi', 'Tahu Goreng', 'Bakwan']) await toggleClaim(billId, b.participantId, await itemId(billId, n), 0)

    const first = await lockBill(billId)
    expect(first).toEqual({ ok: false, unclaimed: [{ itemId: await itemId(billId, 'Tahu Bakso'), unitIndex: 0 }] })

    const host = (await getBillState(billId))!.participants.find((p) => p.isHost)!
    await claimAllUnclaimed(billId, host.id)
    expect(await lockBill(billId)).toEqual({ ok: true })

    const s = (await getBillState(billId))!
    expect(s.lockedAt).not.toBeNull()
    expect(Object.fromEntries(s.participants.map((p) => [p.name, p.amountDue]))).toEqual({ C: 4946, A: 20489, B: 7065 })
  })

  test('setelah dikunci, klaim dan makan bareng ditolak', async () => {
    const { billId } = await newGofoodBill()
    const host = (await getBillState(billId))!.participants[0]
    await claimAllUnclaimed(billId, host.id)
    await lockBill(billId)
    const teh = await itemId(billId, 'Teh')
    await expect(toggleClaim(billId, host.id, teh, 0)).rejects.toBeInstanceOf(BillLockedError)
    await expect(setShared(billId, teh, true)).rejects.toBeInstanceOf(BillLockedError)
  })

  test('hapus bill lebih dari 30 hari', async () => {
    const old = await newGofoodBill()
    const fresh = await newGofoodBill()
    await db.execute(sql`update bills set created_at = now() - interval '31 days' where id = ${old.billId}`)
    await db.execute(sql`update bills set created_at = now() - interval '29 days' where id = ${fresh.billId}`)
    expect(await deleteBillsOlderThan(30)).toBe(1)
    expect(await getBillState(old.billId)).toBeNull()
    expect(await getBillState(fresh.billId)).not.toBeNull()
  })
})
