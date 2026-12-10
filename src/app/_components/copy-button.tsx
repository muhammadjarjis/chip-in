'use client'

import { useState } from 'react'

export function CopyButton({ text, label, className = '' }: { text: () => string; label: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className={`h-12 rounded-xl border-2 border-ink font-bold ${className}`}
      onClick={async () => {
        await navigator.clipboard.writeText(text())
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      }}
    >
      <span aria-live="polite">{copied ? 'Tersalin' : label}</span>
    </button>
  )
}
