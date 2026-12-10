import fc from 'fast-check'
import { expect, test } from 'vitest'
import { computeSplit } from './compute'
import type { SplitClaim, SplitInput, SplitItem } from './types'

const arbInput = fc
  .record({
    people: fc.integer({ min: 1, max: 6 }),
    items: fc.array(
      fc.record({ unitPrice: fc.integer({ min: 1, max: 200_000 }), qty: fc.integer({ min: 1, max: 3 }), shared: fc.boolean() }),
      { minLength: 1, maxLength: 8 },
    ),
    totalFactor: fc.double({ min: 0, max: 2, noNaN: true }),
    seed: fc.array(fc.nat(), { minLength: 64, maxLength: 64 }),
  })
  .map(({ people, items, totalFactor, seed }) => {
    const participants = Array.from({ length: people }, (_, i) => ({ id: `p${i}`, isHost: i === 0 }))
    const splitItems: SplitItem[] = items.map((it, i) => ({ id: `i${i}`, ...it }))
    const claims: SplitClaim[] = []
    let k = 0
    for (const it of splitItems) {
      for (let u = 0; u < it.qty; u++) {
        const n = it.shared ? 1 + (seed[k++ % 64] % people) : 1
        const start = seed[k++ % 64] % people
        for (let j = 0; j < n; j++) claims.push({ itemId: it.id, unitIndex: u, participantId: participants[(start + j) % people].id })
      }
    }
    const subtotal = splitItems.reduce((s, it) => s + it.unitPrice * it.qty, 0)
    const input: SplitInput = { items: splitItems, claims, adjustments: [], totalPaid: Math.floor(subtotal * totalFactor), participants, mode: 'proportional' }
    return { input, subtotal }
  })

test('jumlah semua bagian selalu sama dengan total bayar, tanpa bagian negatif', () => {
  fc.assert(
    fc.property(arbInput, ({ input }) => {
      const { shares } = computeSplit(input)
      expect(Object.values(shares).reduce((a, b) => a + b, 0)).toBe(input.totalPaid)
      for (const v of Object.values(shares)) expect(v).toBeGreaterThanOrEqual(0)
    }),
    { numRuns: 1000 },
  )
})

test('sisa pembulatan kecil dan hanya ke host', () => {
  fc.assert(
    fc.property(arbInput, ({ input }) => {
      const { shares } = computeSplit(input)
      const exactHost = Number((BigInt(input.totalPaid) * BigInt(hostMenuScaled(input))) / (BigInt(totalMenuScaled(input))))
      const extra = shares.p0 - exactHost
      expect(extra).toBeGreaterThanOrEqual(0)
      expect(extra).toBeLessThan(input.participants.length)
    }),
    { numRuns: 1000 },
  )
})

test('urutan klaim tidak mengubah hasil', () => {
  fc.assert(
    fc.property(arbInput, ({ input }) => {
      expect(computeSplit({ ...input, claims: [...input.claims].reverse() }).shares).toEqual(computeSplit(input).shares)
    }),
    { numRuns: 1000 },
  )
})

// Host menu scaled by 720 (lcm of 1..6) so shared splits stay integer.
function hostMenuScaled(input: SplitInput) {
  return menuScaledFor(input, 'p0')
}
function totalMenuScaled(input: SplitInput) {
  return input.items.reduce((s, it) => s + it.unitPrice * it.qty * 720, 0)
}
function menuScaledFor(input: SplitInput, id: string) {
  let m = 0
  for (const it of input.items) {
    for (let u = 0; u < it.qty; u++) {
      const ids = input.claims.filter((c) => c.itemId === it.id && c.unitIndex === u).map((c) => c.participantId)
      m += (ids.filter((x) => x === id).length * it.unitPrice * 720) / ids.length
    }
  }
  return m
}
