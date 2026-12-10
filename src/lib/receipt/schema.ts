import { z } from 'zod'

const rupiah = z.number().int()
const text = (max: number) => z.string().trim().min(1).max(max)

// Only bill content. No field exists for customer, driver, address, cashier, member or card data.
export const ParsedReceiptSchema = z.object({
  source: z.enum(['paper', 'online']),
  platform: z.enum(['gofood', 'grabfood', 'shopeefood', 'other']).nullable(),
  merchant: text(120).nullable(),
  // Caps keep a crafted bill from making every split computation loop millions of times.
  items: z
    .array(z.object({ name: text(120), qty: z.number().int().min(1).max(50), unitPrice: rupiah.min(0), lineTotal: rupiah.min(0) }))
    .max(100),
  subtotal: rupiah.nullable(),
  adjustments: z.array(
    z.object({
      kind: z.enum(['tax', 'service', 'delivery', 'delivery_discount', 'discount', 'rounding', 'other_fee']),
      label: text(80),
      amount: rupiah,
      included: z.boolean(),
    }),
  ).max(20),
  totalPaid: rupiah.min(0),
})

export type ParsedReceipt = z.infer<typeof ParsedReceiptSchema>
