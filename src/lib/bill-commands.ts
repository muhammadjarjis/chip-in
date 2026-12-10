import { claimAllUnclaimed, claimPaid, lockBill, NotAllowedError, participantFromToken, setPaid } from '@/db/bills'
import { notifyBillChanged } from './realtime/server'

type Participant = { id: string; isHost: boolean }

/** Resolves the caller from their cookie token, runs the command, then tells every open screen to refresh. */
export async function withParticipant<T>(
  billId: string,
  token: string | undefined,
  fn: (p: Participant) => Promise<T>,
  notify: (billId: string) => Promise<void> = notifyBillChanged,
): Promise<T> {
  const p = token ? await participantFromToken(billId, token) : null
  if (!p) throw new NotAllowedError('Gabung dulu ke bill ini')
  const result = await fn(p)
  await notify(billId)
  return result
}

type Notify = (billId: string) => Promise<void>

function hostOnly(p: Participant) {
  if (!p.isHost) throw new NotAllowedError('Cuma penalang yang bisa melakukan ini')
}

export function lockAs(billId: string, token: string | undefined, notify: Notify = notifyBillChanged) {
  return withParticipant(billId, token, async (p) => (hostOnly(p), lockBill(billId)), notify)
}

export function claimRestAs(billId: string, token: string | undefined, notify: Notify = notifyBillChanged) {
  return withParticipant(billId, token, async (p) => (hostOnly(p), claimAllUnclaimed(billId, p.id)), notify)
}

export function setPaidAs(billId: string, token: string | undefined, participantId: string, paid: boolean, notify: Notify = notifyBillChanged) {
  return withParticipant(
    billId,
    token,
    async (p) => (hostOnly(p), setPaid(billId, participantId, paid)),
    notify,
  )
}

/** The host's recovery link carries the host token; accept it only if it really is the host's. */
export async function isHostToken(billId: string, token: string) {
  const p = await participantFromToken(billId, token)
  return p?.isHost === true
}

/** A participant says they transferred; the host still has to confirm before it counts as paid. */
export function claimPaidAs(billId: string, token: string | undefined, notify: Notify = notifyBillChanged) {
  return withParticipant(
    billId,
    token,
    async (p) => {
      if (p.isHost) throw new NotAllowedError('Penalang tidak perlu bayar ke dirinya sendiri')
      await claimPaid(billId, p.id)
    },
    notify,
  )
}
