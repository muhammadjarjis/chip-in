import { NewBill } from './_components/new-bill'
import { Line, Receipt, Stamp } from './_components/receipt'

const SAMPLE = [
  { label: 'Soto ayam + nasi', amount: 21500, who: [0] },
  { label: 'Tahu isi', amount: 3500, who: [1] },
  { label: 'Tahu goreng', amount: 3000, who: [1] },
  { label: 'Bakwan', amount: 3500, who: [1] },
  { label: 'Tahu bakso', amount: 7000, who: [2] },
  { label: 'Es teh manis', amount: 7500, who: [0] },
]
const PEOPLE = ['Raka', 'Nisa', 'Dimas']

export default function Home() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-10 px-5 pb-16 pt-8">
      <header>
        <p className="text-xl font-extrabold tracking-tight">patungan</p>
      </header>

      <section className="flex flex-col gap-4">
        <h1 className="text-[2.6rem] font-extrabold leading-[1.02] tracking-tight">Foto struknya, kirim ke grup, beres.</h1>
        <p className="max-w-[34ch] text-lg text-mute">
          Struk kafe atau pesanan GoFood, GrabFood, ShopeeFood. Teman tinggal tap yang mereka makan, ongkir dan diskon kebagi otomatis.
        </p>
      </section>

      <NewBill />

      <section aria-label="Contoh hasil" className="flex flex-col gap-3">
        <Receipt className="-rotate-1">
          <p className="text-center font-semibold">SOTO SSB HJ. HESTI</p>
          <p className="mb-2 text-center text-sm text-mute">pesanan GoFood</p>
          {SAMPLE.map((s) => (
            <Line key={s.label} label={s.label} amount={s.amount}>
              <span className="flex -space-x-2">
                {s.who.map((w) => (
                  <Stamp key={w} name={PEOPLE[w]} index={w} size="sm" />
                ))}
              </span>
            </Line>
          ))}
          <div className="my-2 border-t border-dashed border-rule" />
          <Line label="Total bayar" amount={32500} strong />
          <div className="mt-3 flex flex-col gap-1 rounded-md bg-ground/60 px-3 py-2">
            <Line label="Raka" amount={20489} />
            <Line label="Nisa" amount={7065} />
            <Line label="Dimas (nalangin)" amount={4946} />
          </div>
        </Receipt>
        <p className="text-sm text-mute">Ongkir dan diskon kebagi sesuai pesanan masing-masing. Semua hemat 29% dari harga menu.</p>
      </section>
    </main>
  )
}
