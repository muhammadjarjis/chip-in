import { and, asc, eq, inArray, isNull, lt, sql } from 'drizzle-orm'
import type { ParsedReceipt } from '@/lib/receipt/schema'
import { computeSplit } from '@/lib/split/compute'
import type { AdjustmentKind, SplitClaim, SplitMode } from '@/lib/split/types'
import { hashToken, newBillId, newToken } from '@/lib/tokens'
import { getDb } from './client'
import { adjustments, bills, claims, items, participants } from './schema'

export type BillState = {
  id: string
  merchant: string | null
  source: 'paper' | 'online'
  mode: SplitMode
  payTo: string | null
  totalPaid: number
  lockedAt: string | null
  items: { id: string; name: string; unitPrice: number; qty: number; shared: boolean }[]
  adjustments: { kind: AdjustmentKind; label: string; amount: number; included: boolean }[]
  participants: { id: string; name: string; isHost: boolean; paidAt: string | null; claimedPaidAt: string | null; amountDue: number | null }[]
  claims: SplitClaim[]
}

export class BillLockedError extends Error {}
export class BillNotFoundError extends Error {}
export class ClaimTakenError extends Error {}
export class NotAllowedError extends Error {}

const isUniqueViolation = (e: unknown): boolean => {
  const err = e as { code?: string; cause?: unknown }
  return err?.code === '23505' || (err?.cause !== undefined && isUniqueViolation(err.cause))
}

const cleanName = (name: string) => {
  const n = name.trim().replace(/\s+/g, ' ').slice(0, 40)
  if (!n) throw new NotAllowedError('Nama wajib diisi')
  return n
}

export async function createBill(input: { receipt: ParsedReceipt; hostName: string; payTo: string | null; mode: SplitMode }) {
  const billId = newBillId()
  const hostToken = newToken()
  const r = input.receipt
  await getDb().transaction(async (tx) => {
    await tx.insert(bills).values({
      id: billId,
      merchant: r.merchant,
      source: r.source,
      mode: r.source === 'online' ? input.mode : 'proportional',
      payTo: input.payTo?.trim().slice(0, 120) || null,
      totalPaid: r.totalPaid,
    })
    if (r.items.length) {
      await tx.insert(items).values(r.items.map((i, position) => ({ billId, position, name: i.name, unitPrice: i.unitPrice, qty: i.qty })))
    }
    if (r.adjustments.length) {
      await tx.insert(adjustments).values(r.adjustments.map((a, position) => ({ billId, position, ...a })))
    }
    await tx.insert(participants).values({ billId, name: cleanName(input.hostName), isHost: true, tokenHash: hashToken(hostToken) })
  })
  return { billId, hostToken }
}

export async function getBillState(billId: string): Promise<BillState | null> {
  const db = getDb()
  const [bill] = await db.select().from(bills).where(eq(bills.id, billId))
  if (!bill) return null
  const [its, adjs, people] = await Promise.all([
    db.select().from(items).where(eq(items.billId, billId)).orderBy(asc(items.position)),
    db.select().from(adjustments).where(eq(adjustments.billId, billId)).orderBy(asc(adjustments.position)),
    db.select().from(participants).where(eq(participants.billId, billId)).orderBy(asc(participants.joinedAt)),
  ])
  const cls = its.length
    ? await db.select().from(claims).where(inArray(claims.itemId, its.map((i) => i.id))).orderBy(asc(claims.unitIndex))
    : []
  return {
    id: bill.id,
    merchant: bill.merchant,
    source: bill.source,
    mode: bill.mode,
    payTo: bill.payTo,
    totalPaid: bill.totalPaid,
    lockedAt: bill.lockedAt?.toISOString() ?? null,
    items: its.map(({ id, name, unitPrice, qty, shared }) => ({ id, name, unitPrice, qty, shared })),
    adjustments: adjs.map(({ kind, label, amount, included }) => ({ kind, label, amount, included })),
    participants: people.map((p) => ({ id: p.id, name: p.name, isHost: p.isHost, paidAt: p.paidAt?.toISOString() ?? null, claimedPaidAt: p.claimedPaidAt?.toISOString() ?? null, amountDue: p.amountDue })),
    claims: cls.map(({ itemId, unitIndex, participantId }) => ({ itemId, unitIndex, participantId })),
  }
}

async function requireOpenBill(billId: string) {
  const [bill] = await getDb().select({ lockedAt: bills.lockedAt }).from(bills).where(eq(bills.id, billId))
  if (!bill) throw new BillNotFoundError()
  if (bill.lockedAt) throw new BillLockedError('Bill sudah dikunci')
}

async function requireItem(billId: string, itemId: string) {
  const [item] = await getDb().select().from(items).where(and(eq(items.id, itemId), eq(items.billId, billId)))
  if (!item) throw new NotAllowedError('Item tidak ada di bill ini')
  return item
}

export async function joinBill(billId: string, name: string) {
  await requireOpenBill(billId)
  const base = cleanName(name)
  for (let attempt = 0; attempt < 5; attempt++) {
    const taken = new Set(
      (await getDb().select({ name: participants.name }).from(participants).where(eq(participants.billId, billId))).map((p) => p.name),
    )
    let candidate = base
    for (let n = 2; taken.has(candidate); n++) candidate = `${base} ${n}`
    const token = newToken()
    try {
      const [row] = await getDb()
        .insert(participants)
        .values({ billId, name: candidate, tokenHash: hashToken(token) })
        .returning({ id: participants.id })
      return { participantId: row.id, token }
    } catch (e) {
      if (!isUniqueViolation(e)) throw e
    }
  }
  throw new NotAllowedError('Gagal bergabung, coba lagi')
}

export async function rejoinAs(billId: string, participantId: string) {
  const token = newToken()
  const updated = await getDb()
    .update(participants)
    .set({ tokenHash: hashToken(token) })
    .where(and(eq(participants.id, participantId), eq(participants.billId, billId), eq(participants.isHost, false)))
    .returning({ id: participants.id })
  if (updated.length === 0) throw new NotAllowedError('Tidak bisa masuk sebagai peserta ini')
  return { token }
}

export async function participantFromToken(billId: string, token: string) {
  const [p] = await getDb()
    .select({ id: participants.id, isHost: participants.isHost })
    .from(participants)
    .where(and(eq(participants.billId, billId), eq(participants.tokenHash, hashToken(token))))
  return p ?? null
}

export async function toggleClaim(billId: string, participantId: string, itemId: string, unitIndex: number) {
  await requireOpenBill(billId)
  const item = await requireItem(billId, itemId)
  if (!Number.isInteger(unitIndex) || unitIndex < 0 || unitIndex >= item.qty) throw new NotAllowedError('Unit tidak ada')
  const mine = and(eq(claims.itemId, itemId), eq(claims.unitIndex, unitIndex), eq(claims.participantId, participantId))
  const removed = await getDb().delete(claims).where(mine).returning({ itemId: claims.itemId })
  if (removed.length > 0) return
  try {
    await getDb().insert(claims).values({ itemId, unitIndex, participantId, exclusive: !item.shared })
  } catch (e) {
    if (isUniqueViolation(e)) throw new ClaimTakenError('Sudah diklaim orang lain')
    throw e
  }
}

export async function setShared(billId: string, itemId: string, shared: boolean) {
  await requireOpenBill(billId)
  await requireItem(billId, itemId)
  await getDb().transaction(async (tx) => {
    if (!shared) {
      const [crowded] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(claims)
        .where(eq(claims.itemId, itemId))
        .groupBy(claims.unitIndex)
        .having(sql`count(*) > 1`)
      if (crowded) throw new NotAllowedError('Masih ada unit yang diklaim beberapa orang')
    }
    await tx.update(items).set({ shared }).where(eq(items.id, itemId))
    await tx.update(claims).set({ exclusive: !shared }).where(eq(claims.itemId, itemId))
  })
}

export async function claimAllUnclaimed(billId: string, participantId: string) {
  await requireOpenBill(billId)
  const state = await getBillState(billId)
  if (!state) throw new BillNotFoundError()
  const taken = new Set(state.claims.map((c) => `${c.itemId}#${c.unitIndex}`))
  const rows = state.items.flatMap((item) =>
    Array.from({ length: item.qty }, (_, unitIndex) => ({ itemId: item.id, unitIndex, participantId, exclusive: !item.shared })).filter(
      (r) => !taken.has(`${r.itemId}#${r.unitIndex}`),
    ),
  )
  if (rows.length) await getDb().insert(claims).values(rows).onConflictDoNothing()
}

export async function lockBill(billId: string): Promise<{ ok: true } | { ok: false; unclaimed: { itemId: string; unitIndex: number }[] }> {
  const state = await getBillState(billId)
  if (!state) throw new BillNotFoundError()
  if (state.lockedAt) return { ok: true }
  const split = computeSplit({
    items: state.items,
    claims: state.claims,
    adjustments: state.adjustments,
    totalPaid: state.totalPaid,
    participants: state.participants,
    mode: state.mode,
  })
  if (split.unclaimed.length) return { ok: false, unclaimed: split.unclaimed }
  await getDb().transaction(async (tx) => {
    for (const p of state.participants) {
      await tx.update(participants).set({ amountDue: split.shares[p.id] ?? 0 }).where(eq(participants.id, p.id))
    }
    await tx.update(bills).set({ lockedAt: new Date() }).where(and(eq(bills.id, billId), isNull(bills.lockedAt)))
  })
  return { ok: true }
}

/** Host confirms (paid) or rejects (not paid) a transfer; rejecting also clears the participant's claim. */
export async function setPaid(billId: string, participantId: string, paid: boolean) {
  await getDb()
    .update(participants)
    .set(paid ? { paidAt: new Date() } : { paidAt: null, claimedPaidAt: null })
    .where(and(eq(participants.id, participantId), eq(participants.billId, billId)))
}

export async function claimPaid(billId: string, participantId: string) {
  await getDb()
    .update(participants)
    .set({ claimedPaidAt: new Date() })
    .where(and(eq(participants.id, participantId), eq(participants.billId, billId)))
}

export async function deleteBillsOlderThan(days: number) {
  const deleted = await getDb()
    .delete(bills)
    .where(lt(bills.createdAt, sql`now() - make_interval(days => ${days})`))
    .returning({ id: bills.id })
  return deleted.length
}
