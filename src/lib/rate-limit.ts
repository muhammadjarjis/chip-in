import { and, eq, gt, sql } from 'drizzle-orm'
import { getDb } from '@/db/client'
import { uploadAttempts } from '@/db/schema'

const UPLOADS_PER_HOUR = 20
const BILLS_PER_HOUR = 10

export const allowUpload = (ipHash: string) => allow(ipHash, UPLOADS_PER_HOUR)
// Bills share the table with uploads; the prefix keeps the two quotas apart without a migration.
export const allowBillCreate = (ipHash: string) => allow(`bill:${ipHash}`, BILLS_PER_HOUR)

async function allow(ipHash: string, limit: number) {
  const db = getDb()
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(uploadAttempts)
    .where(and(eq(uploadAttempts.ipHash, ipHash), gt(uploadAttempts.at, sql`now() - interval '1 hour'`)))
  if (n >= limit) return false
  await db.insert(uploadAttempts).values({ ipHash })
  return true
}
