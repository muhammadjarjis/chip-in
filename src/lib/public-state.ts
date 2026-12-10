import type { BillState } from '@/db/bills'
import { computeSplit } from './split/compute'
import type { SplitResult } from './split/types'

export type PublicBillState = BillState & { preview: SplitResult }

export function toPublicState(s: BillState): PublicBillState {
  return {
    ...s,
    preview: computeSplit({ items: s.items, claims: s.claims, adjustments: s.adjustments, totalPaid: s.totalPaid, participants: s.participants, mode: s.mode }),
  }
}
