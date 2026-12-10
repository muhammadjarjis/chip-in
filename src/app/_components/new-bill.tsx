'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { createBillAction, extractAction } from '../actions'
import { prepareImage, UnsupportedImageError } from '@/lib/image/prepare'
import type { ParsedReceipt } from '@/lib/receipt/schema'
import { ReviewStep } from './review-step'
import { HostStep } from './host-step'

const ERRORS: Record<string, string> = {
  unreadable: 'Struknya belum kebaca. Coba foto ulang lebih dekat dan terang, atau isi manual.',
  too_large: 'File terlalu besar. Maksimal 4 MB.',
  unsupported: 'Jenis file ini belum bisa dibaca. Pakai foto JPG/PNG, screenshot, atau PDF.',
  heic: 'Foto ini belum bisa dibuka di browser kamu. Coba pakai screenshot struknya.',
  rate_limited: 'Kebanyakan upload dalam sejam. Coba lagi nanti, atau isi manual.',
  bot: 'Permintaan ditolak. Muat ulang halaman lalu coba lagi.',
}

const EMPTY: ParsedReceipt = { source: 'paper', platform: null, merchant: null, items: [], subtotal: null, adjustments: [], totalPaid: 0 }

export function NewBill() {
  const [step, setStep] = useState<'upload' | 'review' | 'host'>('upload')
  const [receipt, setReceipt] = useState<ParsedReceipt>(EMPTY)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (step !== 'upload') top.current?.scrollIntoView({ block: 'start' })
  }, [step])

  function onFile(file: File | undefined) {
    if (!file) return
    setError(null)
    startTransition(async () => {
      let prepared: File
      try {
        prepared = await prepareImage(file)
      } catch (e) {
        setError(ERRORS[e instanceof UnsupportedImageError ? 'heic' : 'unsupported'])
        return
      }
      const form = new FormData()
      form.set('file', prepared)
      const res = await extractAction(form)
      if (!res.ok) {
        setError(ERRORS[res.error])
        if (res.error === 'unreadable') {
          setReceipt(EMPTY)
          setStep('review')
        }
        return
      }
      setReceipt(res.receipt)
      setStep('review')
    })
  }

  if (step === 'review') {
    return (
      <div ref={top} className="scroll-mt-4">
      <ReviewStep
        receipt={receipt}
        notice={error}
        onChange={setReceipt}
        onBack={() => {
          setError(null)
          setStep('upload')
        }}
        onNext={() => setStep('host')}
      />
      </div>
    )
  }
  if (step === 'host') {
    return (
      <div ref={top} className="scroll-mt-4">
        <HostStep source={receipt.source} onBack={() => setStep('review')} onCreate={(host) => createBillAction({ receipt, ...host })} />
      </div>
    )
  }

  return (
    <section className="flex flex-col gap-3" aria-busy={pending}>
      <label className="flex h-14 cursor-pointer items-center justify-center rounded-xl bg-ink text-lg font-bold text-paper has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-stamp-2">
        {pending ? 'Lagi baca struk…' : 'Upload foto struk / PDF'}
        <input
          type="file"
          accept="image/*,application/pdf"
          className="sr-only"
          disabled={pending}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </label>
      <button
        type="button"
        className="h-12 rounded-xl border-2 border-ink font-bold"
        onClick={() => {
          setReceipt(EMPTY)
          setStep('review')
        }}
      >
        Isi manual
      </button>
      {error && (
        <p role="alert" className="text-sambal">
          {error}
        </p>
      )}
      <p className="text-sm text-mute">Foto struk tidak disimpan. Yang kami ambil cuma item, harga, biaya, dan diskon.</p>
    </section>
  )
}
