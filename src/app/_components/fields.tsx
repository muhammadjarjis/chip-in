'use client'

import type { InputHTMLAttributes } from 'react'

export const inputClass = 'h-11 w-full rounded-lg border-2 border-rule bg-paper px-3 text-base focus:border-ink focus:outline-none'

/** Rupiah input that accepts "21.500", "21500" or "-13.501". */
export function MoneyInput({ value, onValue, negative, ...rest }: { value: number; onValue: (n: number) => void; negative?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return (
    <input
      {...rest}
      inputMode="numeric"
      className={`${inputClass} text-right font-mono tabular-nums ${rest.className ?? ''}`}
      value={value === 0 ? '' : new Intl.NumberFormat('id-ID').format(value)}
      placeholder="0"
      onChange={(e) => {
        const raw = e.target.value
        const digits = Number(raw.replace(/\D/g, '') || '0')
        onValue(negative || raw.trim().startsWith('-') ? -digits : digits)
      }}
    />
  )
}
