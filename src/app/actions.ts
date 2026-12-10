'use server'

import { checkBotId } from 'botid/server'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createBill } from '@/db/bills'
import { allowBillCreate, allowUpload } from '@/lib/rate-limit'
import { extractReceipt } from '@/lib/receipt/extract'
import { BillReceiptSchema } from '@/lib/receipt/schema'
import { setParticipantCookie } from '@/lib/session'
import { hashToken } from '@/lib/tokens'
import { handleExtract, type ExtractResponse } from '@/lib/upload/handle-extract'

const clientIpHash = async () => hashToken((await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown')
// BotID can only verify requests on Vercel; elsewhere (local, CI) it is skipped.
const isBot = async () => process.env.VERCEL === '1' && (await checkBotId()).isBot

export async function extractAction(form: FormData): Promise<ExtractResponse> {
  const file = form.get('file')
  if (!(file instanceof File)) return { ok: false, error: 'unsupported' }
  const ipHash = await clientIpHash()
  return handleExtract(file, {
    isBot,
    allowUpload: () => allowUpload(ipHash),
    extract: extractReceipt,
  })
}

const CreateBillInput = z.object({
  receipt: BillReceiptSchema,
  hostName: z.string().trim().min(1).max(40),
  payTo: z.string().trim().max(120).nullable(),
  mode: z.enum(['proportional', 'delivery_equal']),
})

export async function createBillAction(input: z.input<typeof CreateBillInput>): Promise<{ ok: false; message: string }> {
  const parsed = CreateBillInput.parse(input)
  if (await isBot()) return { ok: false, message: 'Permintaan ditolak. Coba lagi dari browser biasa.' }
  if (!(await allowBillCreate(await clientIpHash()))) return { ok: false, message: 'Terlalu banyak bill baru dari jaringan ini. Coba lagi dalam satu jam.' }
  const { billId, hostToken } = await createBill(parsed)
  await setParticipantCookie(billId, hostToken)
  redirect(`/b/${billId}`)
}
