'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useRouter } from 'next/navigation'
import { startTransition as startClaim, useOptimistic, useRef, useState, useTransition } from 'react'
import { Line, Receipt, Stamp } from '@/app/_components/receipt'
import { NAME_KEY } from '@/app/_components/host-step'
import { inputClass } from '@/app/_components/fields'
import { rupiah } from '@/lib/format'
import type { PublicBillState } from '@/lib/public-state'
import { useBillState } from '@/lib/realtime/client'
import { joinAction, rejoinAction, setSharedAction, toggleClaimAction, type ActionResult } from './actions'
import { HostPanel } from './host-panel'
import { Breakdown } from './breakdown'

type Me = { id: string; isHost: boolean } | null

export function BillView({ billId, initial, me, hostPath }: { billId: string; initial: PublicBillState; me: Me; hostPath: string | null }) {
  const { state, refresh } = useBillState(billId, initial)
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const [showUnclaimed, setShowUnclaimed] = useState(false)
  const locked = state.lockedAt !== null
  const indexOf = new Map(state.participants.map((p, i) => [p.id, i]))
  const nameOf = new Map(state.participants.map((p) => [p.id, p.name]))
  const unclaimed = new Set(state.preview.unclaimed.map((u) => `${u.itemId}#${u.unitIndex}`))
  // Claims render from an optimistic copy so a stamp appears on tap, not after the server round trip.
  const [claims, toggleOptimistic] = useOptimistic(state.claims, (cs, c: { itemId: string; unitIndex: number; participantId: string }) => {
    const same = (x: typeof c) => x.itemId === c.itemId && x.unitIndex === c.unitIndex && x.participantId === c.participantId
    return cs.some(same) ? cs.filter((x) => !same(x)) : [...cs, c]
  })
  const inFlight = useRef(new Set<string>())

  function toggleClaim(itemId: string, unitIndex: number) {
    const key = `${itemId}#${unitIndex}`
    if (!me || inFlight.current.has(key)) return // ignore repeat taps on a unit still saving
    inFlight.current.add(key)
    setError(null)
    startClaim(async () => {
      toggleOptimistic({ itemId, unitIndex, participantId: me.id })
      const res = await toggleClaimAction(billId, itemId, unitIndex)
      if (!res.ok) setError(res.message)
      await refresh()
      inFlight.current.delete(key)
    })
  }

  function act(fn: () => Promise<ActionResult>, after?: () => void) {
    setError(null)
    startTransition(async () => {
      const res = await fn()
      if (!res.ok) setError(res.message)
      await refresh()
      after?.()
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight">{state.merchant ?? 'Patungan'}</h1>
        <p className="text-mute">
          Total {rupiah(state.totalPaid)}, {state.participants.length} orang. {locked ? 'Sudah dikunci, tinggal bayar.' : me ? 'Tap yang kamu makan.' : ''}
        </p>
      </header>

      {!me && !locked && (
        <JoinCard
          state={state}
          onJoin={(name) =>
            act(
              () => joinAction(billId, name),
              () => router.refresh(),
            )
          }
          onRejoin={(id) =>
            act(
              () => rejoinAction(billId, id),
              () => router.refresh(),
            )
          }
          pending={pending}
        />
      )}
      {!me && locked && (
        <RejoinList
          state={state}
          onRejoin={(id) =>
            act(
              () => rejoinAction(billId, id),
              () => router.refresh(),
            )
          }
        />
      )}

      {error && (
        <p role="alert" className="text-sambal">
          {error}
        </p>
      )}

      {me?.isHost && !locked && <HostPanel billId={billId}
          hostPath={hostPath} state={state} onChanged={refresh} onUnclaimed={() => setShowUnclaimed(true)} />}

      {locked ? (
        <Breakdown state={state} me={me} billId={billId} onChanged={refresh} />
      ) : (
        <Receipt>
          <ul className="flex flex-col">
            {state.items.map((item) =>
              Array.from({ length: item.qty }, (_, unit) => {
                const who = claims.filter((c) => c.itemId === item.id && c.unitIndex === unit).map((c) => c.participantId)
                const mine = me !== null && who.includes(me.id)
                const open = unclaimed.has(`${item.id}#${unit}`)
                return (
                  <li key={`${item.id}#${unit}`}>
                    <button
                      type="button"
                      disabled={!me}
                      aria-pressed={mine}
                      onClick={() => toggleClaim(item.id, unit)}
                      className={`-mx-2 flex w-[calc(100%+1rem)] flex-col rounded-md px-2 py-2 text-left disabled:cursor-default ${mine ? 'bg-ground' : ''} ${
                        open && showUnclaimed ? 'outline-2 outline-dashed outline-sambal/60' : ''
                      }`}
                    >
                      <Line label={item.qty > 1 ? `${item.name} (${unit + 1}/${item.qty})` : item.name} amount={item.unitPrice}>
                        <span className="flex -space-x-2">
                          <AnimatePresence initial={false}>
                            {who.map((id) => (
                              <motion.span
                                key={id}
                                initial={{
                                  scale: 1.8,
                                  rotate: -20,
                                  opacity: 0,
                                }}
                                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                                transition={{
                                  type: 'spring',
                                  stiffness: 500,
                                  damping: 22,
                                }}
                              >
                                <Stamp name={nameOf.get(id) ?? '?'} index={indexOf.get(id) ?? 0} size="sm" />
                              </motion.span>
                            ))}
                          </AnimatePresence>
                        </span>
                      </Line>
                      {item.shared && <span className="text-xs text-mute">makan bareng, dibagi rata</span>}
                      {open && showUnclaimed && <span className="text-xs font-semibold text-sambal">Belum ada yang ambil</span>}
                    </button>
                    {me && unit === item.qty - 1 && (item.shared || claims.some((c) => c.itemId === item.id && c.participantId === me.id)) && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => act(() => setSharedAction(billId, item.id, !item.shared))}
                        className="mb-1 min-h-10 text-left disabled:opacity-50 font-sans text-sm text-mute underline underline-offset-2"
                      >
                        {item.shared ? 'Bukan makan bareng' : 'Makan bareng?'}
                      </button>
                    )}
                  </li>
                )
              }),
            )}
          </ul>
          <div className="my-2 border-t border-dashed border-rule" />
          {state.adjustments
            .filter((a) => !a.included)
            .map((a, i) => (
              <Line key={i} label={a.label} amount={a.amount} />
            ))}
          <Line label="Total bayar" amount={state.totalPaid} strong />
        </Receipt>
      )}

      {me && !locked && (
        <div className="fixed inset-x-0 bottom-0 border-t-2 border-ink bg-paper px-5 py-4">
          <div className="mx-auto flex max-w-md items-baseline justify-between gap-3">
            <span className="text-mute">Bagian kamu sementara</span>
            <span className="font-mono text-2xl font-semibold tabular-nums">{rupiah(state.preview.shares[me.id] ?? 0)}</span>
          </div>
        </div>
      )}
    </div>
  )
}

function JoinCard({
  state,
  onJoin,
  onRejoin,
  pending,
}: {
  state: PublicBillState
  onJoin: (name: string) => void
  onRejoin: (id: string) => void
  pending: boolean
}) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border-2 border-ink bg-paper p-4">
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          const name = String(new FormData(e.currentTarget).get('name') ?? '')
          localStorage.setItem(NAME_KEY, name.trim())
          onJoin(name)
        }}
      >
        <label className="flex flex-col gap-1 font-semibold">
          Nama kamu
          <input
            name="name"
            required
            maxLength={40}
            className={inputClass}
            autoComplete="given-name"
            // Prefill from the last name used on this phone, after hydration.
            ref={(el) => {
              if (el && !el.value) el.value = localStorage.getItem(NAME_KEY) ?? ''
            }}
          />
        </label>
        <button type="submit" disabled={pending} className="h-12 rounded-xl bg-ink font-bold text-paper disabled:opacity-40">
          {pending ? 'Masuk…' : 'Gabung'}
        </button>
      </form>
      <RejoinList state={state} onRejoin={onRejoin} />
    </section>
  )
}

function RejoinList({ state, onRejoin }: { state: PublicBillState; onRejoin: (id: string) => void }) {
  const others = state.participants.filter((p) => !p.isHost)
  if (others.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-mute">Udah gabung dari HP lain? Pilih nama kamu:</p>
      <div className="flex flex-wrap gap-2">
        {others.map((p) => (
          <button key={p.id} type="button" onClick={() => confirm(`Masuk sebagai ${p.name}? ${p.name} di HP lain akan keluar dari bill ini.`) && onRejoin(p.id)} className="min-h-10 rounded-full border-2 border-rule bg-paper px-4 font-semibold">
            {p.name}
          </button>
        ))}
      </div>
    </div>
  )
}
