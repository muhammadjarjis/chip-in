import { getBillState } from '@/db/bills'
import { toPublicState } from '@/lib/public-state'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const state = await getBillState(id)
  if (!state) return Response.json({ error: 'not_found' }, { status: 404 })
  return Response.json(toPublicState(state), { headers: { 'Cache-Control': 'no-store' } })
}
