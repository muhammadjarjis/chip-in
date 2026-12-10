'use server'

import { checkBotId } from 'botid/server'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createBill } from '@/db/bills'
import { allowUpload } from '@/lib/rate-limit'
import { extractReceipt } from '@/lib/receipt/extract'
import { ParsedReceiptSchema } from '@/lib/receipt/schema'
import { setParticipantCookie } from '@/lib/session'
import { hashToken } from '@/lib/tokens'
import { handleExtract, type ExtractResponse } from '@/lib/upload/handle-extract'

export async function extractAction(form: FormData): Promise<ExtractResponse> {
  const file = form.get('file')
  if (!(file instanceof File)) return { ok: false, error: 'unsupported' }
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  return handleExtract(file, {
    // BotID can only verify requests on Vercel; elsewhere (local, CI) it is skipped.
    isBot: async () => process.env.VERCEL === '1' && (await checkBotId()).isBot,
    allowUpload: () => allowUpload(hashToken(ip)),
    extract: extractReceipt,
  })
}

const CreateBillInput = z.object({
  receipt: ParsedReceiptSchema.refine((r) => r.items.length > 0, 'Minimal satu item'),
  hostName: z.string().trim().min(1).max(40),
  payTo: z.string().trim().max(120).nullable(),
  mode: z.enum(['proportional', 'delivery_equal']),
})

export async function createBillAction(input: z.input<typeof CreateBillInput>) {
  const parsed = CreateBillInput.parse(input)
  const { billId, hostToken } = await createBill(parsed)
  await setParticipantCookie(billId, hostToken)
  redirect(`/b/${billId}`)
}
