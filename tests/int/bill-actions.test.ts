import { beforeEach, describe, expect, test, vi } from 'vitest'
import { createBill, getBillState, joinBill } from '@/db/bills'
import { withParticipant } from '@/lib/bill-commands'
import { toPublicState } from '@/lib/public-state'
import { GET } from '@/app/api/bills/[id]/route'
import { toggleClaim } from '@/db/bills'
import { freshDb, gofoodReceipt } from './helpers'

beforeEach(async () => {
  await freshDb()
})

const newBill = () => createBill({ receipt: gofoodReceipt, hostName: 'C', payTo: null, mode: 'proportional' })

describe('withParticipant', () => {
  test('tanpa cookie ditolak dan tidak memberi notifikasi', async () => {
    const { billId } = await newBill()
    const notify = vi.fn(async () => {})
    await expect(withParticipant(billId, undefined, async () => {}, notify)).rejects.toThrow()
    expect(notify).not.toHaveBeenCalled()
  })

  test('klaim lewat peserta valid memberi notifikasi sekali', async () => {
    const { billId } = await newBill()
    const a = await joinBill(billId, 'A')
    const teh = (await getBillState(billId))!.items.find((i) => i.name.startsWith('Teh'))!.id
    const notify = vi.fn(async () => {})
    await withParticipant(billId, a.token, (p) => toggleClaim(billId, p.id, teh, 0), notify)
    expect(notify).toHaveBeenCalledTimes(1)
    expect(notify).toHaveBeenCalledWith(billId)
    expect((await getBillState(billId))!.claims).toHaveLength(1)
  })
})

describe('GET /api/bills/[id]', () => {
  test('state publik tanpa token atau hash', async () => {
    const { billId, hostToken } = await newBill()
    const a = await joinBill(billId, 'A')
    const res = await GET(new Request(`http://x/api/bills/${billId}`), { params: Promise.resolve({ id: billId }) })
    const body = await res.text()
    expect(res.status).toBe(200)
    expect(body).not.toContain('token')
    expect(body).not.toContain(hostToken)
    expect(body).not.toContain(a.token)
    expect(JSON.parse(body).preview.shares).toBeDefined()
  })

  test('bill tidak ada → 404', async () => {
    const res = await GET(new Request('http://x/api/bills/nope'), { params: Promise.resolve({ id: 'nope' }) })
    expect(res.status).toBe(404)
  })
})

test('toPublicState menghitung perkiraan bagian', async () => {
  const { billId } = await newBill()
  const s = toPublicState((await getBillState(billId))!)
  expect(s.preview.unclaimed).toHaveLength(6)
})
