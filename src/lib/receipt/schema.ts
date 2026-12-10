import { z } from 'zod'

const rupiah = z.number().int()

// Only bill content. No field exists for customer, driver, address, cashier, member or card data.
export const ParsedReceiptSchema = z.object({
  source: z.enum(['paper', 'online']),
  platform: z.enum(['gofood', 'grabfood', 'shopeefood', 'other']).nullable(),
  merchant: z.string().nullable(),
  items: z.array(
    z.object({ name: z.string().min(1), qty: z.number().int().min(1), unitPrice: rupiah.min(0), lineTotal: rupiah.min(0) }),
  ),
  subtotal: rupiah.nullable(),
  adjustments: z.array(
    z.object({
      kind: z.enum(['tax', 'service', 'delivery', 'delivery_discount', 'discount', 'rounding', 'other_fee']),
      label: z.string(),
      amount: rupiah,
      included: z.boolean(),
    }),
  ),
  totalPaid: rupiah.min(0),
})

export type ParsedReceipt = z.infer<typeof ParsedReceiptSchema>
