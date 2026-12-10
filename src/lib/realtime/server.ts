import { createClient } from '@supabase/supabase-js'

/** Broadcasts an empty "changed" event; clients refetch the public state. No bill data travels over the channel. */
export async function notifyBillChanged(billId: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return // local dev: clients poll instead
  const supabase = createClient(url, key, { auth: { persistSession: false } })
  const channel = supabase.channel(`bill:${billId}`)
  try {
    const res = await channel.httpSend('changed', {})
    if (!res.success) console.warn('realtime broadcast failed', res.status)
  } finally {
    await supabase.removeChannel(channel)
  }
}
