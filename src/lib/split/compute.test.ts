import { describe, expect, test } from 'vitest'
import { computeSplit } from './compute'
import type { SplitClaim, SplitInput, SplitItem } from './types'

const item = (id: string, unitPrice: number, qty = 1, shared = false): SplitItem => ({ id, unitPrice, qty, shared })
const claim = (itemId: string, participantId: string, unitIndex = 0): SplitClaim => ({ itemId, unitIndex, participantId })

const gofood: SplitInput = {
  items: [item('soto', 21500), item('tahu-isi', 3500), item('tahu-goreng', 3000), item('bakwan', 3500), item('tahu-bakso', 7000), item('teh', 7500)],
  claims: [claim('soto', 'A'), claim('teh', 'A'), claim('tahu-isi', 'B'), claim('tahu-goreng', 'B'), claim('bakwan', 'B'), claim('tahu-bakso', 'C')],
  adjustments: [
    { kind: 'delivery', amount: 18500, included: false },
    { kind: 'delivery_discount', amount: -18499, included: false },
    { kind: 'discount', amount: -13501, included: false },
  ],
  totalPaid: 32500,
  participants: [{ id: 'A', isHost: false }, { id: 'B', isHost: false }, { id: 'C', isHost: true }],
  mode: 'proportional',
}

describe('computeSplit', () => {
  test('gofood acuan proporsional', () => {
    const r = computeSplit(gofood)
    expect(r.shares).toEqual({ A: 20489, B: 7065, C: 4946 })
    expect(r.menu).toEqual({ A: 29000, B: 10000, C: 7000 })
    expect(r.unclaimed).toEqual([])
  })

  test('qty 2 diklaim per unit', () => {
    const r = computeSplit({
      items: [item('kopi', 20000, 2)],
      claims: [claim('kopi', 'A', 0), claim('kopi', 'B', 1)],
      adjustments: [],
      totalPaid: 40000,
      participants: [{ id: 'A', isHost: true }, { id: 'B', isHost: false }],
      mode: 'proportional',
    })
    expect(r.shares).toEqual({ A: 20000, B: 20000 })
  })

  test('makan bareng dibagi rata ke yang ikut klaim', () => {
    const r = computeSplit({
      items: [item('pizza', 90000, 1, true)],
      claims: [claim('pizza', 'A'), claim('pizza', 'B'), claim('pizza', 'C')],
      adjustments: [],
      totalPaid: 90000,
      participants: [{ id: 'A', isHost: true }, { id: 'B', isHost: false }, { id: 'C', isHost: false }],
      mode: 'proportional',
    })
    expect(r.shares).toEqual({ A: 30000, B: 30000, C: 30000 })
  })

  test('ongkir dibagi rata', () => {
    const r = computeSplit({
      items: [item('x', 30000), item('y', 10000)],
      claims: [claim('x', 'A'), claim('y', 'B')],
      adjustments: [{ kind: 'delivery', amount: 10000, included: false }],
      totalPaid: 50000,
      participants: [{ id: 'A', isHost: true }, { id: 'B', isHost: false }],
      mode: 'delivery_equal',
    })
    expect(r.shares).toEqual({ A: 35000, B: 15000 })
  })

  test('unit belum diklaim dilaporkan', () => {
    const r = computeSplit({ ...gofood, claims: gofood.claims.filter((c) => c.itemId !== 'bakwan') })
    expect(r.unclaimed).toEqual([{ itemId: 'bakwan', unitIndex: 0 }])
  })

  test('peserta tanpa klaim dapat 0 dan tidak ikut ongkir rata', () => {
    const r = computeSplit({
      items: [item('x', 30000), item('y', 10000)],
      claims: [claim('x', 'A'), claim('y', 'B')],
      adjustments: [{ kind: 'delivery', amount: 10000, included: false }],
      totalPaid: 50000,
      participants: [{ id: 'A', isHost: true }, { id: 'B', isHost: false }, { id: 'D', isHost: false }],
      mode: 'delivery_equal',
    })
    expect(r.shares).toEqual({ A: 35000, B: 15000, D: 0 })
  })

  test('subtotal 0 tidak membagi dengan nol', () => {
    const r = computeSplit({
      items: [item('promo', 0)],
      claims: [claim('promo', 'B')],
      adjustments: [],
      totalPaid: 0,
      participants: [{ id: 'A', isHost: true }, { id: 'B', isHost: false }],
      mode: 'proportional',
    })
    expect(r.shares).toEqual({ A: 0, B: 0 })
  })
})
