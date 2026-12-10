export type AdjustmentKind = 'tax' | 'service' | 'delivery' | 'delivery_discount' | 'discount' | 'rounding' | 'other_fee'
export type SplitItem = { id: string; unitPrice: number; qty: number; shared: boolean }
export type SplitClaim = { itemId: string; unitIndex: number; participantId: string }
export type SplitAdjustment = { kind: AdjustmentKind; amount: number; included: boolean }
export type SplitParticipant = { id: string; isHost: boolean }
export type SplitMode = 'proportional' | 'delivery_equal'
export type SplitInput = {
  items: SplitItem[]
  claims: SplitClaim[]
  adjustments: SplitAdjustment[]
  totalPaid: number
  participants: SplitParticipant[]
  mode: SplitMode
}
export type SplitResult = {
  shares: Record<string, number>
  menu: Record<string, number>
  unclaimed: { itemId: string; unitIndex: number }[]
}
