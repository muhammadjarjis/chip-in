import type { ParsedReceipt } from './schema'

export type Adjustment = ParsedReceipt['adjustments'][number]

export const ADJUSTMENT_KINDS: { value: Adjustment['kind']; label: string }[] = [
  { value: 'tax', label: 'Pajak' },
  { value: 'service', label: 'Service' },
  { value: 'delivery', label: 'Ongkir / biaya kirim' },
  { value: 'delivery_discount', label: 'Diskon ongkir' },
  { value: 'discount', label: 'Diskon' },
  { value: 'other_fee', label: 'Biaya lain' },
  { value: 'rounding', label: 'Pembulatan' },
]

export const isDiscount = (k: Adjustment['kind']) => k === 'discount' || k === 'delivery_discount'
/** Only tax and service can already be part of menu prices. */
export const canBeIncluded = (k: Adjustment['kind']) => k === 'tax' || k === 'service'

/** The row after the host picks another kind: the label shown on the bill follows the kind. */
export function withKind(a: Adjustment, kind: Adjustment['kind']): Adjustment {
  const label = ADJUSTMENT_KINDS.find((k) => k.value === kind)!.label
  return { kind, label, amount: isDiscount(kind) ? -Math.abs(a.amount) : a.amount, included: canBeIncluded(kind) && a.included }
}
