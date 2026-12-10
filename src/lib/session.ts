import { cookies } from 'next/headers'
import { participantFromToken } from '@/db/bills'

const name = (billId: string) => `p_${billId}`

export async function setParticipantCookie(billId: string, token: string) {
  ;(await cookies()).set(name(billId), token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
    path: `/b/${billId}`,
  })
}

export async function currentParticipant(billId: string) {
  const token = (await cookies()).get(name(billId))?.value
  return token ? participantFromToken(billId, token) : null
}
