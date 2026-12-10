import { and, eq, gt, sql } from 'drizzle-orm'
import { getDb } from '@/db/client'
import { uploadAttempts } from '@/db/schema'

const LIMIT_PER_HOUR = 20

export async function allowUpload(ipHash: string) {
  const db = getDb()
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(uploadAttempts)
    .where(and(eq(uploadAttempts.ipHash, ipHash), gt(uploadAttempts.at, sql`now() - interval '1 hour'`)))
  if (n >= LIMIT_PER_HOUR) return false
  await db.insert(uploadAttempts).values({ ipHash })
  return true
}
