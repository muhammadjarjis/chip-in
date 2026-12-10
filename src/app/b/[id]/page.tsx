import { io } from 'next/cache'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { getBillState } from '@/db/bills'
import { toPublicState } from '@/lib/public-state'
import { currentParticipant, participantToken } from '@/lib/session'
import { BillView } from './bill-view'

export default function BillPage({ params }: PageProps<'/b/[id]'>) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-5 pb-40 pt-6">
      <Link href="/" className="text-xl font-extrabold tracking-tight">
        patungan
      </Link>
      <Suspense fallback={<p className="text-mute">Membuka bill…</p>}>
        <Bill params={params} />
      </Suspense>
    </main>
  )
}

async function Bill({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await io() // DB drivers read the clock; keep this out of the static shell
  const state = await getBillState(id)
  if (!state) notFound()
  const me = await currentParticipant(id)
  const hostPath = me?.isHost ? `/b/${id}/penalang/${await participantToken(id)}` : null
  return <BillView key={me?.id ?? 'guest'} billId={id} initial={toPublicState(state)} me={me} hostPath={hostPath} />
}
