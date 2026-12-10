'use client'

import { useState, useTransition } from 'react'
import { CopyButton } from '@/app/_components/copy-button'
import type { PublicBillState } from '@/lib/public-state'
import { claimRestAction, lockAction } from './actions'

export function HostPanel({
  billId,
  state,
  onChanged,
  onUnclaimed,
  hostPath,
}: {
  billId: string
  state: PublicBillState
  onChanged: () => Promise<void>
  onUnclaimed: () => void
  hostPath: string | null
}) {
  const [message, setMessage] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const url = () => `${location.origin}/b/${billId}`
  const invite = () => `Patungan ${state.merchant ?? 'kita'}: tap yang kamu makan di sini ${url()}`
  const open = state.preview.unclaimed.length

  return (
    <section className="flex flex-col gap-3 rounded-xl border-2 border-ink bg-paper p-4" aria-labelledby="host-title">
      <h2 id="host-title" className="text-lg font-extrabold">
        Kamu yang nalangin
      </h2>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="h-12 rounded-xl bg-lunas font-bold text-paper"
          onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(invite())}`, '_blank', 'noopener')}
        >
          Kirim ke WA
        </button>
        <CopyButton text={url} label="Salin link" />
      </div>
      {hostPath && (
        <div className="flex flex-col gap-2 border-t border-dashed border-rule pt-3">
          <p className="text-sm text-mute">Simpan link penalang (jangan dikirim ke grup) supaya bisa mengunci bill dari HP lain.</p>
          <CopyButton text={() => `${location.origin}${hostPath}`} label="Salin link penalang" />
        </div>
      )}
      <p className="text-sm text-mute">{open === 0 ? 'Semua item sudah ada yang punya.' : `${open} porsi belum ada yang ambil.`}</p>
      {message && (
        <p role="alert" className="text-sambal">
          {message}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={pending || open === 0}
          className="h-12 rounded-xl border-2 border-ink font-bold disabled:opacity-40"
          onClick={() =>
            startTransition(async () => {
              const res = await claimRestAction(billId)
              setMessage(res.ok ? null : res.message)
              await onChanged()
            })
          }
        >
          {pending ? 'Menyimpan…' : 'Sisanya punyaku'}
        </button>
        <button
          type="button"
          disabled={pending}
          className="h-12 rounded-xl bg-ink font-bold text-paper disabled:opacity-40"
          onClick={() =>
            startTransition(async () => {
              const res = await lockAction(billId)
              if (!res.ok) {
                setMessage(res.message)
                onUnclaimed()
              }
              await onChanged()
            })
          }
        >
          {pending ? 'Menghitung…' : 'Kunci & hitung'}
        </button>
      </div>
    </section>
  )
}
