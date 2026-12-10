import { lt, sql } from 'drizzle-orm'
import { deleteBillsOlderThan } from '@/db/bills'
import { getDb } from '@/db/client'
import { uploadAttempts } from '@/db/schema'

// Public path target, so every request must carry CRON_SECRET.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  const deletedBills = await deleteBillsOlderThan(30)
  // Rate-limit rows only matter for the last hour.
  await getDb().delete(uploadAttempts).where(lt(uploadAttempts.at, sql`now() - interval '1 day'`))
  return Response.json({ deletedBills })
}
