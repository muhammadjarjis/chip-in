import { redirect } from 'next/navigation'
import { isHostToken } from '@/lib/bill-commands'
import { setParticipantCookie } from '@/lib/session'

// Host recovery link: restores host controls on another phone or after cookies are cleared.
export async function GET(_: Request, { params }: { params: Promise<{ id: string; token: string }> }) {
  const { id, token } = await params
  if (!(await isHostToken(id, token))) return new Response('Link tidak berlaku', { status: 404 })
  await setParticipantCookie(id, token)
  redirect(`/b/${id}`)
}
