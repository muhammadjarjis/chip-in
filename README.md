# Patungan

Bagi tagihan dari foto struk. Satu orang nalangin, upload struk GoFood, GrabFood, ShopeeFood, atau struk kertas dari kafe. Linknya dikirim ke grup WA, tiap orang tap menu yang dia makan, dan bagiannya langsung kehitung, lengkap dengan ongkir, pajak, dan diskon.

Tidak perlu daftar akun. Struk tidak disimpan.

Coba langsung: [chip-in-dun.vercel.app](https://chip-in-dun.vercel.app)

| Upload struk | Cek hasil baca | Tap yang kamu makan | Rincian dan status bayar |
|---|---|---|---|
| <img src="docs/screenshots/1-home.png" width="200" alt="Halaman utama dengan tombol upload struk"> | <img src="docs/screenshots/2-review.png" width="200" alt="Langkah review: item dan harga hasil baca AI bisa diedit"> | <img src="docs/screenshots/3-claim.png" width="200" alt="Struk dengan stempel nama di item yang sudah diklaim"> | <img src="docs/screenshots/4-breakdown.png" width="200" alt="Rincian per orang, tombol Terima dan Tolak untuk penalang"> |

## Cara kerja

1. **Upload.** Foto diperkecil di HP (sisi terpanjang 1600 px) lalu dibaca model AI menjadi data terstruktur: item, harga, biaya, diskon, total bayar. PDF invoice dikirim apa adanya.
2. **Koreksi.** Hasil bacaan dicek ulang dengan aritmetika: qty × harga satuan = total baris, jumlah item = subtotal, subtotal + biaya = total bayar. Yang tidak cocok ditandai merah, dan penalang bisa membetulkannya sebelum lanjut.
3. **Klaim.** Teman membuka link, mengisi nama, lalu tap item yang mereka makan. Item yang dimakan bareng dibagi rata. Klaim langsung muncul di HP lain lewat Supabase Realtime. Kalau Realtime tidak dikonfigurasi, HP mengecek ulang tiap 3 detik.
4. **Kunci.** Penalang mengunci bill. Tiap orang melihat bagiannya dan info transfer, lalu menekan "Aku udah bayar". Statusnya baru menjadi lunas setelah penalang mengecek mutasi rekeningnya dan menekan Terima.

## Cara hitung

Semua uang disimpan sebagai rupiah bulat. Bagian tiap orang proporsional terhadap harga menu yang dia klaim:

```
bagian = floor(total_bayar × menu_orang / subtotal_menu)
```

Sisa pembulatan masuk ke penalang, jadi jumlah semua bagian selalu sama persis dengan total bayar. Item makan bareng dibagi dengan penyebut bersama (KPK) memakai BigInt, sehingga tidak ada pecahan rupiah yang hilang di tengah hitungan.

Contoh dari invoice GoFood sungguhan:

| | Harga |
|---|---:|
| Subtotal 6 menu | Rp46.000 |
| Ongkir | Rp18.500 |
| Diskon ongkir | −Rp18.499 |
| Diskon makanan | −Rp13.501 |
| **Total bayar** | **Rp32.500** |

| Orang | Menu | Bayar |
|---|---:|---:|
| A (soto + teh) | Rp29.000 | Rp20.489 |
| B (tahu isi, tahu goreng, bakwan) | Rp10.000 | Rp7.065 |
| C, penalang (tahu bakso) | Rp7.000 | Rp4.946 |

Untuk pesanan online ada opsi **ongkir dibagi rata**: ongkir bersih dibagi sama ke semua yang ikut, dan sisanya proporsional.

## Model AI

Model utama `google/gemini-2.5-flash-lite`, dengan cadangan `meta/muse-ember`, keduanya lewat Vercel AI Gateway. Di Vercel, Gateway diakses lewat OIDC, jadi tidak ada API key yang disimpan. Cadangan dipanggil hanya kalau hasil model utama gagal cek aritmetika, dan hasilnya dipakai hanya bila masalahnya lebih sedikit.

Eval pada 41 struk: 40 struk toko dan kafe Indonesia dari dataset [CORD v2](https://huggingface.co/datasets/naver-clova-ix/cord-v2) (Naver Clova, CC BY 4.0) dan 1 invoice GoFood (`npm run eval`, kurs Rp18.364 per USD):

| Model | Total cocok | Item benar | Latensi | Biaya per struk |
|---|---:|---:|---:|---:|
| `google/gemini-2.5-flash-lite` | 98% | 80% | 7,7 dtk | Rp4,9 |
| `meta/muse-ember` | 98% | 89% | 17,6 dtk | Rp16,9 |

- Sebelum instruksi `totalPaid` dipertegas, `gemini-2.5-flash-lite` hanya 83% total cocok. Hampir semua kesalahannya: uang tunai yang diserahkan (misalnya Rp50.000) terbaca sebagai total. Setelah instruksi menyebut baris TOTAL secara eksplisit dan melarang CASH/TUNAI/KEMBALI, angkanya naik ke 98%. Kalau total tetap salah, cek aritmetika menandainya, lalu model cadangan dipanggil dan host melihat peringatan di langkah review.
- "Item benar" dihitung ketat: nama, qty, dan harga harus sama persis dengan struk. Beda satu huruf, misalnya "CHOCO CUS ARD" yang dibaca "CHOCO CUSTARD", tetap dihitung salah.
- Belum ada struk GrabFood dan ShopeeFood di eval.

## Stack

- Next.js 16 (App Router, Cache Components), React 19, Tailwind 4
- AI SDK 7 + Vercel AI Gateway, zod untuk skema struk
- Postgres (Supabase) dengan Drizzle ORM. PGlite dipakai untuk tes dan dev lokal.
- Supabase Realtime Broadcast, Vercel BotID, Vercel Schedules

## Testing

| Lapisan | Alat | Yang diuji |
|---|---|---|
| Unit | Vitest | algoritma bagi, validasi struk, ekstraksi dengan model tiruan, teks WA |
| Property | fast-check | 1.000 kasus acak per sifat: jumlah bagian = total bayar tanpa bagian negatif, sisa pembulatan kecil dan hanya ke penalang, urutan klaim tidak mengubah hasil |
| Integrasi | Vitest + PGlite | klaim berebut unit yang sama, nama kembar, gabung setelah dikunci, hak akses penalang, pembersihan 30 hari |
| E2E | Playwright | tiga HP sekaligus: upload, klaim realtime, kunci, tandai lunas |
| Aksesibilitas | axe | 0 pelanggaran WCAG 2.1 AA di beranda, layar koreksi, dan bill sebelum/sesudah dikunci |
| Performa | Lighthouse CI | beranda di HP: performa ≥ 0,9, aksesibilitas ≥ 0,95 |

Property test pernah dicek dengan mutasi: mengganti `floor` dengan `ceil` membuat dua sifat gagal.

```bash
npm test            # unit + property
npm run test:int    # integrasi, Postgres tertanam
npm run test:e2e    # build production lalu Playwright
```

## Privasi

- Foto dan PDF struk tidak pernah disimpan. Yang disimpan hanya nama menu, harga, biaya, dan nama toko.
- Tidak ada kolom untuk nama pelanggan, driver, plat nomor, alamat, kasir, atau nomor kartu.
- Identitas peserta adalah token acak 32 karakter di cookie. Database hanya menyimpan hash SHA-256-nya.
- Bill dihapus otomatis setelah 30 hari.
- Gambar preview link hanya menampilkan nama toko, total, dan jumlah orang.

## Batasan

- Patungan tidak memindahkan uang. Transfer tetap lewat bank atau e-wallet masing-masing.
- Struk panjang yang butuh dua foto belum didukung.
- Upload maksimal 4 MB, dan 20 upload per jam per alamat IP.

## Roadmap

- **v1.1:** bayar QRIS per orang (Xendit sandbox), webhook terverifikasi dan idempotent, status lunas live di semua layar.
- **v2:** pesan bareng sebelum pesan. Penalang buka sesi titipan, teman isi pesanan dari link, lalu AI mencocokkan struk ke titipan. Akun opsional, grup tersimpan, dan pengingat lewat web push.
- **v3:** saldo utang lintas bill dengan transfer paling sedikit, statistik pengeluaran, satu bill banyak struk, dan app mobile.

## Jalankan lokal

```bash
cp .env.example .env.local   # isi DATABASE_URL=pglite:./.pglite dan PATUNGAN_FAKE_AI=1 untuk coba tanpa kunci AI
npm install
npm run db:migrate
npm run dev
```
