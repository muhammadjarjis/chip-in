import { NotAllowedError, participantFromToken } from '@/db/bills'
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
