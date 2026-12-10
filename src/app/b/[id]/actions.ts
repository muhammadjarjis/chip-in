'use server'

import { ClaimTakenError, BillLockedError, NotAllowedError, joinBill, rejoinAs, setShared, toggleClaim } from '@/db/bills'
import { claimPaidAs, claimRestAs, lockAs, setPaidAs, withParticipant } from '@/lib/bill-commands'
import { notifyBillChanged } from '@/lib/realtime/server'
import { participantToken, setParticipantCookie } from '@/lib/session'

export type ActionResult = { ok: true } | { ok: false; message: string }

async function run(fn: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await fn()
    return { ok: true }
  } catch (e) {
    if (e instanceof ClaimTakenError || e instanceof BillLockedError || e instanceof NotAllowedError) return { ok: false, message: e.message }
    return unexpected(e)
  }
}

// Anything else (a race, a deleted bill, a DB hiccup) must not replace the bill page with an error screen.
function unexpected(e: unknown): ActionResult {
  console.error('bill action failed', e instanceof Error ? e.name : 'unknown')
  return { ok: false, message: 'Gagal menyimpan. Coba lagi sebentar.' }
}

export async function joinAction(billId: string, name: string) {
  return run(async () => {
    const { token } = await joinBill(billId, name)
    await setParticipantCookie(billId, token)
    await notifyBillChanged(billId)
  })
}

export async function rejoinAction(billId: string, participantId: string) {
  return run(async () => {
    const { token } = await rejoinAs(billId, participantId)
    await setParticipantCookie(billId, token)
  })
}

export async function toggleClaimAction(billId: string, itemId: string, unitIndex: number) {
  return run(async () => withParticipant(billId, await participantToken(billId), (p) => toggleClaim(billId, p.id, itemId, unitIndex)))
}

export async function setSharedAction(billId: string, itemId: string, shared: boolean) {
  return run(async () => withParticipant(billId, await participantToken(billId), () => setShared(billId, itemId, shared)))
}

export async function lockAction(billId: string): Promise<ActionResult & { unclaimed?: number }> {
  try {
    const res = await lockAs(billId, await participantToken(billId))
    return res.ok ? { ok: true } : { ok: false, message: `Masih ada ${res.unclaimed.length} porsi yang belum diambil.`, unclaimed: res.unclaimed.length }
  } catch (e) {
    if (e instanceof NotAllowedError || e instanceof BillLockedError) return { ok: false, message: e.message }
    return unexpected(e)
  }
}

export async function claimRestAction(billId: string) {
  return run(async () => claimRestAs(billId, await participantToken(billId)))
}

export async function setPaidAction(billId: string, participantId: string, paid: boolean) {
  return run(async () => setPaidAs(billId, await participantToken(billId), participantId, paid))
}

export async function claimPaidAction(billId: string) {
  return run(async () => claimPaidAs(billId, await participantToken(billId)))
}
