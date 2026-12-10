'use client'

import { createClient } from '@supabase/supabase-js'
import { useCallback, useEffect, useState } from 'react'
import type { PublicBillState } from '../public-state'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabase = url && anonKey ? createClient(url, anonKey, { auth: { persistSession: false } }) : null

/** Live bill state: refetch on every broadcast (or every 3 s without Supabase, e.g. local dev). */
export function useBillState(billId: string, initial: PublicBillState) {
  const [state, setState] = useState(initial)

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/bills/${billId}`, { cache: 'no-store' })
    if (res.ok) setState(await res.json())
  }, [billId])

  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    let stop: () => void
    if (supabase) {
      const channel = supabase.channel(`bill:${billId}`).on('broadcast', { event: 'changed' }, () => refresh()).subscribe()
      stop = () => void supabase.removeChannel(channel)
    } else {
      const timer = setInterval(refresh, 3000)
      stop = () => clearInterval(timer)
    }
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [billId, refresh])

  return { state, refresh }
}
