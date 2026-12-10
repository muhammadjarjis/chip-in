'use client'

import type { ParsedReceipt } from '@/lib/receipt/schema'
import { validateReceipt } from '@/lib/receipt/validate'
import { rupiah } from '@/lib/format'
import { inputClass, MoneyInput } from './fields'

import { ADJUSTMENT_KINDS, canBeIncluded, isDiscount, withKind, type Adjustment as Adj } from '@/lib/receipt/edit'

export function ReviewStep({
  receipt,
  notice,
  onChange,
  onBack,
  onNext,
}: {
  receipt: ParsedReceipt
  notice: string | null
  onChange: (r: ParsedReceipt) => void
  onBack: () => void
  onNext: () => void
}) {
  const issues = validateReceipt(receipt)
  const set = (patch: Partial<ParsedReceipt>) => onChange({ ...receipt, ...patch })
  const setItem = (i: number, patch: Partial<ParsedReceipt['items'][number]>) =>
    set({
      items: receipt.items.map((it, j) => {
        if (j !== i) return it
        const next = { ...it, ...patch }
        return { ...next, lineTotal: next.qty * next.unitPrice }
      }),
    })
  const setAdj = (i: number, patch: Partial<Adj>) => set({ adjustments: receipt.adjustments.map((a, j) => (j === i ? { ...a, ...patch } : a)) })
  const canContinue = receipt.items.length > 0 && receipt.items.every((i) => i.name.trim()) && receipt.totalPaid >= 0

  return (
    <section className="flex flex-col gap-6" aria-labelledby="review-title">
      <div className="flex flex-col gap-1">
        <h2 id="review-title" className="text-2xl font-extrabold">
          Cek dulu isinya
        </h2>
        <p className="text-mute">AI bisa salah baca. Samakan dengan struk aslinya.</p>
      </div>

      {notice && (
        <p role="alert" className="text-sambal">
          {notice}
        </p>
      )}

      <fieldset className="flex gap-2" aria-label="Jenis struk">
        {(['paper', 'online'] as const).map((s) => (
          <label key={s} className={`flex-1 cursor-pointer rounded-lg border-2 px-3 py-2 text-center font-semibold ${receipt.source === s ? 'border-ink bg-paper' : 'border-rule'}`}>
            <input type="radio" name="source" className="sr-only" checked={receipt.source === s} onChange={() => set({ source: s })} />
            {s === 'paper' ? 'Struk tempat makan' : 'Pesanan online'}
          </label>
        ))}
      </fieldset>

      <label className="flex flex-col gap-1 font-semibold">
        Nama tempat
        <input className={inputClass} value={receipt.merchant ?? ''} onChange={(e) => set({ merchant: e.target.value || null })} />
      </label>

      <div className="flex flex-col gap-3">
        <h3 className="font-bold">Item</h3>
        {receipt.items.map((it, i) => (
          <div key={i} className="grid grid-cols-[4rem_1fr_auto] items-center gap-2 border-b border-rule pb-3">
            <input
              aria-label={`Nama item ${i + 1}`}
              className={`${inputClass} col-span-3`}
              placeholder="Nama item"
              value={it.name}
              onChange={(e) => setItem(i, { name: e.target.value })}
            />
            <input
              aria-label={`Jumlah item ${i + 1}`}
              inputMode="numeric"
              className={`${inputClass} text-center`}
              value={it.qty}
              onChange={(e) => setItem(i, { qty: Math.min(50, Math.max(1, Number(e.target.value.replace(/\D/g, '')) || 1)) })}
            />
            <MoneyInput aria-label={`Harga satuan item ${i + 1}`} value={it.unitPrice} onValue={(n) => setItem(i, { unitPrice: Math.abs(n) })} />
            <button type="button" aria-label={`Hapus item ${i + 1}`} className="size-11 rounded-lg text-xl text-mute" onClick={() => set({ items: receipt.items.filter((_, j) => j !== i) })}>
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          className="h-11 rounded-lg border-2 border-dashed border-rule font-semibold"
          onClick={() => set({ items: [...receipt.items, { name: '', qty: 1, unitPrice: 0, lineTotal: 0 }] })}
        >
          Tambah item
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="font-bold">Biaya dan diskon</h3>
        {receipt.adjustments.map((a, i) => (
          <div key={i} className="grid grid-cols-[1fr_7.5rem_auto] items-center gap-2">
            <select
              aria-label={`Jenis biaya ${i + 1}`}
              className={inputClass}
              value={a.kind}
              onChange={(e) => setAdj(i, withKind(a, e.target.value as Adj['kind']))}
            >
              {ADJUSTMENT_KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
            <MoneyInput aria-label={`Jumlah biaya ${i + 1}`} value={a.amount} negative={isDiscount(a.kind)} onValue={(n) => setAdj(i, { amount: n })} />
            <button type="button" aria-label={`Hapus biaya ${i + 1}`} className="size-11 rounded-lg text-xl text-mute" onClick={() => set({ adjustments: receipt.adjustments.filter((_, j) => j !== i) })}>
              ×
            </button>
            {canBeIncluded(a.kind) && (
              <label className="col-span-3 -mt-1 flex min-h-10 items-center gap-2 text-sm text-mute">
                <input type="checkbox" className="size-5 accent-ink" checked={a.included} onChange={(e) => setAdj(i, { included: e.target.checked })} />
                Sudah termasuk di harga menu, tidak ditambahkan lagi
              </label>
            )}
          </div>
        ))}
        <button
          type="button"
          className="h-11 rounded-lg border-2 border-dashed border-rule font-semibold"
          onClick={() => set({ adjustments: [...receipt.adjustments, { kind: 'tax', label: 'Pajak', amount: 0, included: false }] })}
        >
          Tambah biaya atau diskon
        </button>
      </div>

      <label className="flex flex-col gap-1 font-semibold">
        <span>
          Subtotal di struk <span className="font-normal text-mute">Kosongkan kalau tidak tertulis.</span>
        </span>
        <MoneyInput value={receipt.subtotal ?? 0} onValue={(n) => set({ subtotal: n === 0 ? null : Math.abs(n) })} />
      </label>

      <label className="flex flex-col gap-1 font-semibold">
        Total yang dibayar
        <MoneyInput value={receipt.totalPaid} onValue={(n) => set({ totalPaid: Math.abs(n) })} />
      </label>

      {issues.length > 0 && (
        <div role="status" className="rounded-lg border-2 border-sambal/40 bg-paper p-3 text-sm">
          <p className="font-bold text-sambal">Angkanya belum cocok</p>
          <ul className="mt-1 list-disc pl-5">
            {issues.map((iss, i) => (
              <li key={i}>
                {iss.message}: seharusnya {rupiah(iss.expected)}, tertulis {rupiah(iss.actual)}.
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex gap-3">
        <button type="button" className="h-12 flex-1 rounded-xl border-2 border-ink font-bold" onClick={onBack}>
          Kembali
        </button>
        <button type="button" disabled={!canContinue} className="h-12 flex-[2] rounded-xl bg-ink font-bold text-paper disabled:opacity-40" onClick={onNext}>
          {issues.length ? 'Lanjut walau belum cocok' : 'Lanjut'}
        </button>
      </div>
    </section>
  )
}
