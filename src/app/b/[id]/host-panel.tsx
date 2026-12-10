'use client'

import type { PublicBillState } from '@/lib/public-state'

// Filled in by Task 9 (lock, claim the rest).
export function HostPanel(_: { billId: string; state: PublicBillState; onChanged: () => Promise<void>; onUnclaimed: () => void }) {
  return null
}
