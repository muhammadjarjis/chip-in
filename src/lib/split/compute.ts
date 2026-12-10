import type { SplitInput, SplitResult } from './types'

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b))
const lcm = (a: bigint, b: bigint) => (a / gcd(a, b)) * b

export function computeSplit(input: SplitInput): SplitResult {
  const claimants = new Map<string, string[]>()
  for (const c of input.claims) {
    const key = `${c.itemId}#${c.unitIndex}`
    claimants.set(key, [...(claimants.get(key) ?? []), c.participantId])
  }

  const unclaimed: SplitResult['unclaimed'] = []
  // Common denominator so shared units split exactly, without floats.
  let d = 1n
  for (const item of input.items) {
    for (let u = 0; u < item.qty; u++) {
      const n = claimants.get(`${item.id}#${u}`)?.length ?? 0
      if (n === 0) unclaimed.push({ itemId: item.id, unitIndex: u })
      else d = lcm(d, BigInt(n))
    }
  }

  const menuScaled = new Map<string, bigint>(input.participants.map((p) => [p.id, 0n]))
  for (const item of input.items) {
    for (let u = 0; u < item.qty; u++) {
      const ids = claimants.get(`${item.id}#${u}`) ?? []
      for (const id of ids) {
        menuScaled.set(id, (menuScaled.get(id) ?? 0n) + (BigInt(item.unitPrice) * d) / BigInt(ids.length))
      }
    }
  }
  const subtotalScaled = [...menuScaled.values()].reduce((a, b) => a + b, 0n)

  const total = BigInt(input.totalPaid)
  let equalPart = 0n
  let proportionalPool = total
  const active = input.participants.filter((p) => (menuScaled.get(p.id) ?? 0n) > 0n)
  if (input.mode === 'delivery_equal' && active.length > 0) {
    const net = input.adjustments
      .filter((a) => !a.included && (a.kind === 'delivery' || a.kind === 'delivery_discount'))
      .reduce((s, a) => s + BigInt(a.amount), 0n)
    const clamped = net > 0n ? (net < total ? net : total) : 0n
    equalPart = clamped / BigInt(active.length)
    proportionalPool = total - clamped
  }

  const host = input.participants.find((p) => p.isHost) ?? input.participants[0]
  const shares: Record<string, number> = {}
  const menu: Record<string, number> = {}
  let assigned = 0n
  for (const p of input.participants) {
    const m = menuScaled.get(p.id) ?? 0n
    menu[p.id] = Number(m / d)
    if (p.id === host?.id) continue
    const share = m === 0n || subtotalScaled === 0n ? 0n : equalPart + (proportionalPool * m) / subtotalScaled
    shares[p.id] = Number(share)
    assigned += share
  }
  if (host) shares[host.id] = Number(total - assigned)

  return { shares, menu, unclaimed }
}
