import { PGlite } from '@electric-sql/pglite'
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite'
import { drizzle } from 'drizzle-orm/postgres-js'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import postgres from 'postgres'
import * as schema from './schema'

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>

// Shared on globalThis: Next can load this module once per route bundle, and an embedded
// database must be a single instance per process or writes would be invisible to other routes.
const g = globalThis as unknown as { __patunganDb?: Db }

export function getDb(): Db {
  if (!g.__patunganDb) {
    const url = process.env.DATABASE_URL
    if (!url) throw new Error('DATABASE_URL belum di-set')
    // Local dev and local E2E run on an embedded Postgres file (`pglite:./.pglite`); production uses Supabase.
    g.__patunganDb = (url.startsWith('pglite:')
      ? drizzlePglite(new PGlite(url.slice('pglite:'.length)), { schema })
      : drizzle(postgres(url, { prepare: false }), { schema })) as unknown as Db
  }
  return g.__patunganDb
}

/** Tests inject an embedded database. */
export function setDb(next: Db | unknown) {
  g.__patunganDb = next as Db
}
