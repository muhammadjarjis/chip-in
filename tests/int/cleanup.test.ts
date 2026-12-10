import { beforeEach, expect, test, vi } from 'vitest'
import { sql } from 'drizzle-orm'
import { createBill, getBillState } from '@/db/bills'
import { GET } from '@/app/api/cron/cleanup/route'
import { freshDb, gofoodReceipt } from './helpers'

let db: Awaited<ReturnType<typeof freshDb>>
beforeEach(async () => {
  db = await freshDb()
  vi.stubEnv('CRON_SECRET', 'rahasia')
})

const req = (auth?: string) => new Request('http://x/api/cron/cleanup', { headers: auth ? { authorization: auth } : {} })

test('tanpa secret ditolak', async () => {
  expect((await GET(req())).status).toBe(401)
  expect((await GET(req('Bearer salah'))).status).toBe(401)
})

test('dengan secret menghapus bill lebih dari 30 hari', async () => {
  const old = await createBill({ receipt: gofoodReceipt, hostName: 'C', payTo: null, mode: 'proportional' })
  await db.execute(sql`update bills set created_at = now() - interval '31 days' where id = ${old.billId}`)
  const res = await GET(req('Bearer rahasia'))
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ deletedBills: 1 })
  expect(await getBillState(old.billId)).toBeNull()
})
