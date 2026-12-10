'use client'

import type { PublicBillState } from '@/lib/public-state'

// Filled in by Task 9 (per-person breakdown after lock).
export function Breakdown(_: { state: PublicBillState; me: { id: string; isHost: boolean } | null; billId: string; onChanged: () => Promise<void> }) {
  return null
}
