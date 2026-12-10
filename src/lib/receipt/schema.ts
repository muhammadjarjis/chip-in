import { z } from 'zod'

const rupiah = z.number().int()
const adjustmentKind = z.enum(['tax', 'service', 'delivery', 'delivery_discount', 'discount', 'rounding', 'other_fee'])

// Only bill content. No field exists for customer, driver, address, cashier, member or card data.
// This is the structured-output schema sent to the model: keep it free of length bounds,
// because Gemini rejects the request when they stack up (400 "invalid argument").
export const ParsedReceiptSchema = z.object({
  source: z.enum(['paper', 'online']),
  platform: z.enum(['gofood', 'grabfood', 'shopeefood', 'other']).nullable(),
  merchant: z.string().nullable(),
  items: z.array(z.object({ name: z.string().min(1), qty: z.number().int().min(1), unitPrice: rupiah.min(0), lineTotal: rupiah.min(0) })),
  subtotal: rupiah.nullable(),
  adjustments: z.array(z.object({ kind: adjustmentKind, label: z.string(), amount: rupiah, included: z.boolean() })),
  totalPaid: rupiah.min(0),
})

export type ParsedReceipt = z.infer<typeof ParsedReceiptSchema>

const text = (max: number) => z.string().trim().min(1).max(max)

/** What a client may submit to create a bill. The caps keep a crafted bill from making every split loop millions of times. */
export const BillReceiptSchema = ParsedReceiptSchema.extend({
  merchant: text(120).nullable(),
  items: z
    .array(z.object({ name: text(120), qty: z.number().int().min(1).max(50), unitPrice: rupiah.min(0), lineTotal: rupiah.min(0) }))
    .min(1, 'Minimal satu item')
    .max(100),
  adjustments: z.array(z.object({ kind: adjustmentKind, label: text(80), amount: rupiah, included: z.boolean() })).max(20),
})
