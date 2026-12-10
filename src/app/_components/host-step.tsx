'use client'

import { unstable_rethrow } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { SplitMode } from '@/lib/split/types'
import { inputClass } from './fields'

export const NAME_KEY = 'patungan:name'

export function HostStep({
  source,
  onBack,
  onCreate,
}: {
  source: 'paper' | 'online'
  onBack: () => void
  onCreate: (host: { hostName: string; payTo: string | null; mode: SplitMode }) => Promise<{ ok: false; message: string }>
}) {
  // Rendered only after user interaction, so localStorage is available.
  const [hostName, setHostName] = useState(() => localStorage.getItem(NAME_KEY) ?? '')
  const [payTo, setPayTo] = useState('')
  const [equalDelivery, setEqualDelivery] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        localStorage.setItem(NAME_KEY, hostName.trim())
        startTransition(async () => {
          try {
            const res = await onCreate({ hostName, payTo: payTo || null, mode: equalDelivery ? 'delivery_equal' : 'proportional' })
            setError(res.message) // reached only when the server refused; success redirects
          } catch (err) {
            unstable_rethrow(err) // let the server action's redirect through
            setError('Gagal bikin link. Coba lagi.')
          }
        })
      }}
    >
      <h2 className="text-2xl font-extrabold">Siapa yang nalangin?</h2>
      <label className="flex flex-col gap-1 font-semibold">
        Nama kamu
        <input required maxLength={40} className={inputClass} value={hostName} onChange={(e) => setHostName(e.target.value)} autoComplete="given-name" />
      </label>
      <label className="flex flex-col gap-1 font-semibold">
        Transfer ke mana? <span className="font-normal text-mute">Opsional. Muncul di rincian teman.</span>
        <input maxLength={120} className={inputClass} placeholder="BCA 1234567890 a.n. Raka / GoPay 0812…" value={payTo} onChange={(e) => setPayTo(e.target.value)} />
      </label>
      {source === 'online' && (
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 size-5 accent-ink" checked={equalDelivery} onChange={(e) => setEqualDelivery(e.target.checked)} />
          <span>
            <span className="font-semibold">Ongkir dibagi rata</span>
            <span className="block text-sm text-mute">Kalau tidak dicentang, ongkir ikut proporsional ke harga pesanan.</span>
          </span>
        </label>
      )}
      {error && (
        <p role="alert" className="text-sambal">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <button type="button" className="h-12 flex-1 rounded-xl border-2 border-ink font-bold" onClick={onBack}>
          Kembali
        </button>
        <button type="submit" disabled={pending} className="h-12 flex-[2] rounded-xl bg-ink font-bold text-paper disabled:opacity-40">
          {pending ? 'Bikin link…' : 'Bikin link patungan'}
        </button>
      </div>
    </form>
  )
}
