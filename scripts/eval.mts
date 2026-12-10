// Usage: npm run eval -- --models google/gemini-2.5-flash-lite,meta/muse-ember
// Reads eval/private/<id>.{jpg,jpeg,png,webp,pdf} and compares to eval/expected/<id>.json.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { readReceiptWith, type ReceiptFile } from '../src/lib/receipt/extract'
import { ParsedReceiptSchema } from '../src/lib/receipt/schema'
import { scoreReceipt } from './eval-score'

const MEDIA: Record<string, ReceiptFile['mediaType']> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf' }
const IDR_PER_USD = 18364 // open.er-api.com, 2026-12-10

const arg = process.argv.indexOf('--models')
const models = (arg >= 0 ? process.argv[arg + 1] : 'google/gemini-2.5-flash-lite').split(',')

const files = readdirSync('eval/private').filter((f) => MEDIA[path.extname(f).toLowerCase()])
if (files.length === 0) throw new Error('Taruh struk di eval/private/ dulu (lihat eval/README.md).')

const pricing = new Map<string, { input: number; output: number }>()
const list = (await (await fetch('https://ai-gateway.vercel.sh/v1/models')).json()) as { data: { id: string; pricing?: { input?: string; output?: string } }[] }
for (const m of list.data) pricing.set(m.id, { input: Number(m.pricing?.input ?? 0), output: Number(m.pricing?.output ?? 0) })

console.log('| Model | Struk | Total cocok | Item benar | Latensi rata-rata | Biaya per struk |')
console.log('|---|---|---|---|---|---|')
for (const model of models) {
  let totals = 0, items = 0, ms = 0, usd = 0
  for (const f of files) {
    const id = path.basename(f, path.extname(f))
    const expected = ParsedReceiptSchema.parse(JSON.parse(readFileSync(`eval/expected/${id}.json`, 'utf8')))
    const file: ReceiptFile = { data: readFileSync(`eval/private/${f}`), mediaType: MEDIA[path.extname(f).toLowerCase()] }
    const t0 = performance.now()
    const r = await readReceiptWith(model, file)
    ms += performance.now() - t0
    usd += r ? r.usage.input * (pricing.get(model)?.input ?? 0) + r.usage.output * (pricing.get(model)?.output ?? 0) : 0
    if (!r) continue
    const s = scoreReceipt(expected, r.receipt)
    totals += s.totalMatch ? 1 : 0
    items += s.itemAccuracy
  }
  const n = files.length
  console.log(`| \`${model}\` | ${n} | ${((totals / n) * 100).toFixed(0)}% | ${((items / n) * 100).toFixed(0)}% | ${(ms / n / 1000).toFixed(1)} dtk | Rp${((usd / n) * IDR_PER_USD).toFixed(1)} |`)
}
