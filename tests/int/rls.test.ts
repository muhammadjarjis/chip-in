import { sql } from 'drizzle-orm'
import { expect, test } from 'vitest'
import { freshDb } from './helpers'

// Supabase exposes `public` through its Data API with the anon key; RLS with no policies closes it.
test('semua tabel memakai row level security', async () => {
  const db = await freshDb()
  const res = await db.execute(sql`select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by relname`)
  const rows = (res as unknown as { rows: { relname: string; relrowsecurity: boolean }[] }).rows
  expect(rows.length).toBe(6)
  expect(rows.filter((r) => !r.relrowsecurity).map((r) => r.relname)).toEqual([])
})
