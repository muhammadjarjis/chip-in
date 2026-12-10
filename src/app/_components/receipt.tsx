import type { ReactNode } from 'react'
import { rupiah } from '@/lib/format'

export function Receipt({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`receipt px-5 font-mono text-[15px] leading-6 shadow-[0_18px_30px_-22px_rgb(20_32_27/0.55)] ${className}`}>{children}</div>
}

export function Line({ label, amount, strong, children }: { label: ReactNode; amount: number; strong?: boolean; children?: ReactNode }) {
  return (
    <div className={`flex items-end gap-2 ${strong ? 'font-semibold' : ''}`}>
      <span className="min-w-0">{label}</span>
      {children}
      <span className="leader" aria-hidden />
      <span className="tabular-nums">{rupiah(amount)}</span>
    </div>
  )
}

const STAMPS = ['bg-stamp-1', 'bg-stamp-2', 'bg-stamp-3', 'bg-stamp-4', 'bg-stamp-5', 'bg-stamp-6']

export function Stamp({ name, index, size = 'md' }: { name: string; index: number; size?: 'sm' | 'md' }) {
  const initial = name.trim().charAt(0).toUpperCase() || '?'
  return (
    <span
      title={name}
      className={`${STAMPS[index % STAMPS.length]} inline-grid shrink-0 place-items-center rounded-full font-sans font-bold text-white ring-2 ring-paper ${
        size === 'sm' ? 'size-6 text-xs' : 'size-8 text-sm'
      }`}
    >
      <span aria-hidden>{initial}</span>
      <span className="sr-only">{name}</span>
    </span>
  )
}
