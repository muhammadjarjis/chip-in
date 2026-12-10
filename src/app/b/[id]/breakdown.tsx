'use client'

import { useTransition } from 'react'
import { CopyButton } from '@/app/_components/copy-button'
import { Line, Receipt, Stamp } from '@/app/_components/receipt'
import { rupiah } from '@/lib/format'
import type { PublicBillState } from '@/lib/public-state'
import { reminderText, summaryText } from '@/lib/share-text'
import { setPaidAction } from './actions'

type Me = { id: string; isHost: boolean } | null

export function Breakdown({ state, me, billId, onChanged }: { state: PublicBillState; me: Me; billId: string; onChanged: () => Promise<void> }) {
  const [pending, startTransition] = useTransition()
  const url = () => `${location.origin}/b/${billId}`
  const mine = me ? state.participants.find((p) => p.id === me.id) : undefined
  const myMenu = me ? (state.preview.menu[me.id] ?? 0) : 0
  const togglePaid = (id: string, paid: boolean) =>
    startTransition(async () => {
      await setPaidAction(billId, id, paid)
      await onChanged()
    })

  return (
    <div className="flex flex-col gap-6">
      {mine && !mine.isHost && (
        <section className="flex flex-col gap-3" aria-labelledby="mine-title">
          <h2 id="mine-title" className="sr-only">
            Bagian kamu
          </h2>
          <Receipt>
            <Line label="Harga menu kamu" amount={myMenu} />
            <Line label="Pajak, ongkir, diskon" amount={(mine.amountDue ?? 0) - myMenu} />
            <div className="my-2 border-t border-dashed border-rule" />
            <Line label="Kamu bayar" amount={mine.amountDue ?? 0} strong />
          </Receipt>
          {state.payTo && (
            <div className="flex flex-col gap-2">
              <p>
                Transfer ke <span className="font-semibold">{state.payTo}</span>
              </p>
              <CopyButton text={() => state.payTo ?? ''} label="Salin info bayar" />
            </div>
          )}
          <button
            type="button"
            // Only the host can undo a paid mark, so a paid participant just sees the status.
            disabled={pending || mine.paidAt !== null}
            aria-pressed={mine.paidAt !== null}
            onClick={() => togglePaid(mine.id, true)}
            className={`h-14 rounded-xl text-lg font-bold text-paper ${mine.paidAt ? 'bg-lunas' : 'bg-ink disabled:opacity-60'}`}
          >
            {mine.paidAt ? 'Lunas' : pending ? 'Menyimpan…' : 'Aku udah bayar'}
          </button>
        </section>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="all-title">
        <h2 id="all-title" className="text-lg font-extrabold">
          Semua orang
        </h2>
        <ul className="flex flex-col divide-y divide-rule rounded-xl bg-paper">
          {state.participants.map((p, i) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3">
              <Stamp name={p.name} index={i} />
              <span className="min-w-0 flex-1 truncate font-semibold">
                {p.name}
                {p.isHost && <span className="font-normal text-mute"> nalangin</span>}
              </span>
              <span className="font-mono tabular-nums">{rupiah(p.amountDue ?? 0)}</span>
              {!p.isHost &&
                (me?.isHost ? (
                  <button
                    type="button"
                    disabled={pending}
                    aria-pressed={p.paidAt !== null}
                    aria-busy={pending}
                    aria-label={`${p.name} ${p.paidAt ? 'lunas' : 'belum bayar'}`}
                    onClick={() => togglePaid(p.id, p.paidAt === null)}
                    className={`min-h-10 w-20 rounded-full px-2 text-sm font-bold ${p.paidAt ? 'bg-lunas text-paper' : 'border-2 border-rule'}`}
                  >
                    {p.paidAt ? 'Lunas' : 'Belum'}
                  </button>
                ) : (
                  <span className={`w-20 text-right text-sm font-bold ${p.paidAt ? 'text-lunas' : 'text-mute'}`}>{p.paidAt ? 'Lunas' : 'Belum'}</span>
                ))}
            </li>
          ))}
        </ul>
      </section>

      {me?.isHost && (
        <div className="grid grid-cols-2 gap-2">
          <CopyButton text={() => summaryText(state, url())} label="Salin ringkasan" />
          <CopyButton text={() => reminderText(state, url())} label="Salin pengingat" />
        </div>
      )}
    </div>
  )
}
