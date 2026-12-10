import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import gofood from '@/lib/receipt/__fixtures__/gofood-acuan.json'
import { ParsedReceiptSchema } from '@/lib/receipt/schema'
import { setDb } from '@/db/client'
import * as schema from '@/db/schema'

export async function freshDb() {
  const db = drizzle(new PGlite(), { schema })
  await migrate(db, { migrationsFolder: 'drizzle' })
  setDb(db)
  return db
}

export const gofoodReceipt = ParsedReceiptSchema.parse(gofood)
