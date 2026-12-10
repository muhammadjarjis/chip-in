import { PGlite } from '@electric-sql/pglite'
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite'
import { drizzle } from 'drizzle-orm/postgres-js'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import postgres from 'postgres'
import * as schema from './schema'

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>

let db: Db | undefined

export function getDb(): Db {
  if (!db) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL belum di-set')
    // Local dev and local E2E run on an embedded Postgres file (`pglite:./.pglite`); production uses Supabase.
    db = (url.startsWith('pglite:')
      ? drizzlePglite(new PGlite(url.slice('pglite:'.length)), { schema })
      : drizzle(postgres(url, { prepare: false }), { schema })) as unknown as Db
  }
  return db
}

/** Tests inject an embedded database. */
export function setDb(next: Db | unknown) {
  db = next as Db
}
