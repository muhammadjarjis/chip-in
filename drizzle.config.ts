import { defineConfig } from 'drizzle-kit'

const url = process.env.DATABASE_URL ?? ''

export default defineConfig(
  url.startsWith('pglite:')
    ? { dialect: 'postgresql', driver: 'pglite', schema: './src/db/schema.ts', out: './drizzle', dbCredentials: { url: url.slice('pglite:'.length) } }
    : { dialect: 'postgresql', schema: './src/db/schema.ts', out: './drizzle', dbCredentials: { url } },
)
