import { initBotId } from 'botid/client/core'

// The challenge script is served only on Vercel; elsewhere it 404s and crashes the page.
// The server check is gated on VERCEL=1 the same way.
if (process.env.NEXT_PUBLIC_VERCEL_ENV) {
  initBotId({ protect: [{ path: '/', method: 'POST' }] })
}
