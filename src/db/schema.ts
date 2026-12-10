import { sql } from 'drizzle-orm'
import { boolean, index, integer, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'

// No columns for customer, driver, plate, address, cashier, member or card data (privacy by design).
export const bills = pgTable('bills', {
  id: text('id').primaryKey(),
  merchant: text('merchant'),
  source: text('source', { enum: ['paper', 'online'] }).notNull(),
  mode: text('mode', { enum: ['proportional', 'delivery_equal'] }).notNull(),
  payTo: text('pay_to'),
  totalPaid: integer('total_paid').notNull(),
  lockedAt: timestamp('locked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const items = pgTable('items', {
  id: uuid('id').primaryKey().defaultRandom(),
  billId: text('bill_id').notNull().references(() => bills.id, { onDelete: 'cascade' }),
  position: integer('position').notNull(),
  name: text('name').notNull(),
  unitPrice: integer('unit_price').notNull(),
  qty: integer('qty').notNull(),
  shared: boolean('shared').notNull().default(false),
})

export const adjustments = pgTable('adjustments', {
  id: uuid('id').primaryKey().defaultRandom(),
  billId: text('bill_id').notNull().references(() => bills.id, { onDelete: 'cascade' }),
  position: integer('position').notNull(),
  kind: text('kind', { enum: ['tax', 'service', 'delivery', 'delivery_discount', 'discount', 'rounding', 'other_fee'] }).notNull(),
  label: text('label').notNull(),
  amount: integer('amount').notNull(),
  included: boolean('included').notNull(),
})

export const participants = pgTable('participants', {
  id: uuid('id').primaryKey().defaultRandom(),
  billId: text('bill_id').notNull().references(() => bills.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  isHost: boolean('is_host').notNull().default(false),
  tokenHash: text('token_hash').notNull(),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  // Set when a participant says they transferred; paidAt is set only when the host confirms.
  claimedPaidAt: timestamp('claimed_paid_at', { withTimezone: true }),
  amountDue: integer('amount_due'),
  joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('participants_token_hash').on(t.tokenHash), uniqueIndex('participants_bill_name').on(t.billId, t.name)])

export const claims = pgTable('claims', {
  itemId: uuid('item_id').notNull().references(() => items.id, { onDelete: 'cascade' }),
  unitIndex: integer('unit_index').notNull(),
  participantId: uuid('participant_id').notNull().references(() => participants.id, { onDelete: 'cascade' }),
  exclusive: boolean('exclusive').notNull(),
}, (t) => [
  primaryKey({ columns: [t.itemId, t.unitIndex, t.participantId] }),
  // Concurrency guard: at most one exclusive claim per unit, even under simultaneous inserts.
  uniqueIndex('claims_one_exclusive_per_unit').on(t.itemId, t.unitIndex).where(sql`${t.exclusive}`),
])

export const uploadAttempts = pgTable('upload_attempts', {
  ipHash: text('ip_hash').notNull(),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('upload_attempts_ip_at').on(t.ipHash, t.at)])
