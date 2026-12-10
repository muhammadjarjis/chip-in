# Patungan — Design

Tanggal: 2026-12-10 · Status: draft, menunggu persetujuan

## Intent

Sekelompok anak muda (mahasiswa, karyawan) makan atau ngopi bareng: pesan lewat GoFood, GrabFood, atau ShopeeFood, atau langsung di kafe/restoran/warung. Satu orang (penalang) bayar. Setelah itu biasanya dihitung manual di grup WA, dan sering salah karena diskon, ongkir, pajak, dan service tidak jelas pembagiannya.

Patungan: penalang upload struk (foto struk kertas, screenshot pesanan, atau PDF email), AI membaca item/biaya/diskon, link dibagikan ke WA, teman tap item masing-masing secara live, aplikasi menghitung bagian tiap orang, lalu tiap orang bayar lewat QRIS (sandbox).

Tujuan utama: **proyek portofolio fullstack**. Ukuran sukses: demo "upload struk → link di WA → semua tahu harus bayar berapa" berjalan mulus di HP, dan README menunjukkan keputusan teknis yang matang (akurasi AI terukur, webhook aman, privasi).

## Goals

- Baca dua jenis struk sejak v1.0:
  - **Struk kertas** tempat makan/kafe dari foto kamera: pajak (PB1/PBJT), service charge, diskon member/voucher, baris pembulatan. Abaikan baris tunai/kembalian.
  - **Pesanan online** GoFood/GrabFood/ShopeeFood dari screenshot dan PDF email, termasuk faktur yang memecah "diskon lainnya" jadi diskon ongkir vs diskon makanan.
- Klaim item realtime tanpa akun: buka link, ketik nama sekali, tap item.
- Perhitungan benar sampai rupiah, total selalu sama dengan "Total pembayaran" di struk.
- QRIS per orang (Xendit test mode) dengan status lunas otomatis via webhook (v1.1).
- Teks ringkasan & pengingat siap tempel ke WA. Kartu preview link di WA yang menarik.

## Roadmap (usulan, menunggu persetujuan)

Setiap versi bisa dideploy dan dipakai sendiri. Dokumen ini mendesain v1.0 dan v1.1 secara detail; v2+ hanya arah.

### v1.0 — Bagi tagihan (MVP)
Upload struk (foto struk kertas, screenshot, atau PDF) → AI + layar koreksi → link WA + kartu OG → klaim realtime → kunci → rincian per orang → tandai "sudah bayar" manual + tombol salin nomor rekening/e-wallet penalang → salin ringkasan/pengingat. Eval AI + tabel akurasi di README.
Selesai bila: struk GoFood acuan menghasilkan 20.489 / 7.065 / 4.946, satu struk kertas kafe acuan (dengan pajak + service) terbaca dan totalnya cocok, dan 3 HP bisa klaim bersamaan tanpa konflik.

### v1.1 — Bayar QRIS (sandbox)
QRIS Xendit per orang, webhook terverifikasi & idempotent, status lunas live. README menjelaskan batasan payout.
Selesai bila: simulasi bayar di sandbox mengubah status di semua layar dalam < 2 detik, webhook ganda tidak dobel.

### v2 — Pesan bareng (sebelum pesan)
- Sesi titipan: penalang buka sesi + batas waktu, teman isi pesanan dari link, daftar siap salin ke aplikasi ojol.
- Setelah struk diupload, AI mencocokkan item struk ke titipan → klaim otomatis. Teman tinggal cek dan bayar.
- Akun opsional (magic link/Google) untuk riwayat bill dan grup tersimpan ("Tim Kantor", "Geng Kampus").
- PWA + web push untuk pengingat bayar.

### v3 — Lintas bill
- Saldo utang antar teman lintas bill dan penyelesaian dengan transfer paling sedikit.
- Statistik pengeluaran ("bulan ini Rp340 ribu buat kopi").
- Satu bill banyak struk (pesan dari 2 merchant).
- App mobile (Expo) memakai API yang sama, scan struk dari kamera/galeri share sheet.

### Di luar roadmap
Payout uang ke penalang (disbursement) dan menampung dana: butuh izin/kerja sama penyedia pembayaran. Ditulis di README sebagai batasan, tidak dibangun.

## Non-goals (v1.x)

- Akun/login, riwayat bill, grup tersimpan di server (v2).
- Mengumpulkan titipan sebelum pesan (v2).
- Aplikasi native, satu bill banyak struk (v3).
- Payout ke penalang (di luar roadmap).

## Anti-goals

- Teman harus install atau daftar sebelum bisa klaim item. Kalau lebih ribet dari chat WA, gagal.
- Total hasil hitung tidak sama dengan struk tanpa peringatan.
- Nama driver, plat nomor, atau alamat rumah tampil ke orang lain atau tersimpan.

## Aturan hitung

Semua nilai integer rupiah.

- `subtotal` = jumlah harga item menu.
- `totalBayar` = "Total pembayaran" di struk.
- **Default (proporsional):** bagian orang = `totalBayar × (harga item miliknya / subtotal)`. Semua orang hemat dengan persen yang sama.
- **Opsi "ongkir dibagi rata":** ongkir bersih (biaya penanganan & pengiriman − diskon ongkir, dari faktur bila ada) dibagi rata ke semua peserta; sisanya (`totalBayar − ongkirBersih`) dibagi proporsional.
- Item qty > 1 bisa diklaim per unit. Item "makan bareng" dibagi rata ke semua yang ikut klaim.
- Pembulatan: tiap bagian dibulatkan ke bawah ke rupiah; selisih ke `totalBayar` ditanggung penalang.
- Bagian penalang sendiri dihitung tapi tidak ditagih.
- Struk kertas: pajak, service, dan pembulatan ikut proporsional (sudah tercakup di rumus default). Opsi "ongkir dibagi rata" disembunyikan. Cek aritmetika menerima dua urutan umum: pajak dihitung dari subtotal, atau dari subtotal + service. Harga yang sudah termasuk pajak ("incl. tax") dikenali dan tidak dihitung dua kali.
- Tanpa faktur (screenshot saja), diskon ongkir = baris yang jelas berlabel ongkir; penalang bisa mengoreksi angkanya di layar koreksi.
- Klaim dan edit item hanya bisa sebelum bill dikunci. Setelah dikunci, angka beku dan QRIS dibuat.

Contoh acuan (struk GoFood F-3456628769, total harga 46.000, total bayar 32.500): A 29.000 → 20.489, B 10.000 → 7.065, C 7.000 → 4.946 (penalang). Jumlah 32.500.

## Alur

1. Penalang upload struk → AI ekstrak → **layar koreksi** (edit item/harga). Peringatan bila hasil cek aritmetika gagal: jumlah item ≠ total harga, atau total harga + biaya − diskon ≠ total pembayaran.
2. Penalang isi nama + dapat link bill dan link admin rahasia. Bagikan ke WA (kartu OG: nama tempat, total, "x/y lunas").
3. Teman buka link → ketik nama (disimpan di localStorage) → tap item. Avatar muncul live di semua layar.
4. Penalang kunci bill setelah semua item terklaim (item belum diklaim di-highlight).
5. Tiap orang lihat rincian + tombol QRIS. Webhook Xendit → status "Lunas" live.
6. Penalang: daftar belum bayar + tombol "Salin pengingat".

## Approaches yang dipertimbangkan

| Opsi | Kelebihan | Kekurangan | Keputusan |
|---|---|---|---|
| **Web app mobile-first (Next.js)** | Teman cukup klik link WA, tanpa install. Satu codebase. Stack yang sudah dikuasai. Deploy instan. | Tidak ada push notification native (tidak dibutuhkan v1). | **Dipilih** |
| App native (Expo) | Terasa native, akses kamera nyaman | Teman harus install app hanya untuk tap item — melanggar anti-goal utama. Review App Store. | Tidak. Bisa jadi v2 memakai API yang sama. |
| Bot WhatsApp | Tinggal di WA | WA Business API perlu verifikasi & biaya per percakapan; memilih item lewat chat kaku; susah didemokan recruiter. | Tidak |

## Stack

| Bagian | Pilihan | Alasan |
|---|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript | Sama dengan semua repo sebelumnya; Server Actions + Route Handlers cukup untuk backend. |
| UI | Tailwind 4, shadcn/ui, motion | Sudah dipakai di fading-emerald. motion untuk animasi klaim item. |
| Database + realtime | Supabase (Postgres + Realtime) via Vercel Marketplace | Satu layanan untuk DB dan realtime. Server mengirim event lewat Realtime Broadcast setelah tulis ke DB; client hanya subscribe channel per bill. |
| ORM | Drizzle | Skema & query typed, migrasi di repo. |
| AI baca struk | AI SDK 7 + Vercel AI Gateway, model vision murah (kandidat: Gemini Flash), output divalidasi zod | Pola sama dengan cek-penipuan. PDF dan gambar dikirim langsung sebagai file part. Model dipilih lewat eval. |
| Validasi angka | Fungsi TS deterministik setelah AI | AI boleh salah; aritmetika yang menentukan peringatan. |
| Payment | Xendit test mode, QRIS dinamis per peserta, webhook | Verifikasi header `x-callback-token`, idempotent berdasarkan ID QR/payment, update status + broadcast. |
| Identitas | Tanpa akun. ID bill acak panjang (nanoid). Token admin terpisah untuk penalang. Token peserta di cookie httpOnly. | Cukup aman untuk bill sementara, tanpa friksi login. |
| Anti-abuse | Vercel BotID + rate limit per IP pada endpoint AI | Endpoint AI berbiaya; harus dilindungi. |
| Kartu WA | `next/og` ImageResponse | Kartu preview dinamis per bill. |
| Test | Vitest (kalkulator, validasi, webhook), Playwright (alur 2 browser realtime) | Pola sama dengan personal-portfolio. |
| Hosting | Vercel | Sama dengan repo lain. |

## Privasi

- Gambar/PDF struk diproses lalu dibuang; tidak disimpan. Foto dikecilkan di browser (sisi terpanjang ~1600px, JPEG) sebelum dikirim, supaya cepat dan hemat token. Foto HEIC dari iPhone dikonversi di browser bila bisa; bila gagal, pengguna diminta pakai screenshot.
- Skema output AI hanya berisi: nama merchant, item (nama, qty, harga satuan), biaya, diskon, total. Nama pemesan, driver, plat, alamat, nama kasir, nomor member, dan digit kartu tidak diminta dan tidak disimpan.
- Bill dihapus otomatis 30 hari setelah dibuat.

## Perbandingan model AI (data 2026-12-10)

Sumber harga & fitur: `https://ai-gateway.vercel.sh/v1/models`. Kurs: 1 USD = Rp18.364 (open.er-api.com, 10 Des 2026 00:02 UTC; ECB 9 Des: Rp18.375). Biaya memakai asumsi ~3.000 token input + ~500 token output per struk; tokenisasi gambar beda per provider, jadi ini perkiraan kasar.

| Model | Rilis | Open weights | PDF | JSON terjamin | Rp per struk | Rp per 1.000 struk | Peran |
|---|---|---|---|---|---|---|---|
| `alibaba/qwen3.7-flash` | Jul 2026 | Tidak | Ya | Ya | ~Rp2,8 | ~Rp2.800 | Termurah; opsional di eval |
| `amazon/nova-lite` | Des 2024 | Tidak | Ya | Ya | ~Rp5,5 | ~Rp5.500 | Model lama; tidak dipakai |
| `google/gemini-2.5-flash-lite` | Jun 2025 | Tidak | Ya | Ya | ~Rp9,2 | ~Rp9.200 | Pembanding (dipakai di cek-penipuan) |
| `anthropic/claude-haiku-5.5` | Okt 2026 | Tidak | Ya | Ya | ~Rp10 | ~Rp10.100 | **Eval** |
| `openai/gpt-6-luna` | Sep 2026 | Tidak | Ya | Ya | ~Rp10 | ~Rp10.100 | **Eval** |
| `meta/muse-ember` | Nov 2026 | Tidak | Ya | Ya | ~Rp10 | ~Rp10.100 | **Eval** |
| `google/gemma-4-31b-it` | Apr 2026 | Ya | Ya | Ya | ~Rp11 | ~Rp11.400 | **Eval** (open weights terbaik) |
| `alibaba/qwen3.8-flash` | Agu 2026 | Tidak | Ya | Ya | ~Rp13 | ~Rp12.600 | **Eval** |
| `mistral/ministral-14b` | Des 2025 | Ya | Ya | Ya | ~Rp13 | ~Rp12.900 | Opsional |
| `meta/llama-4-scout` | Apr 2025 | Ya | Tidak | Ya | ~Rp15 | ~Rp15.400 | Tidak: PDF harus diubah ke gambar |
| `meta/llama-4-maverick` | Apr 2025 | Ya | Tidak | Tidak | ~Rp22 | ~Rp22.100 | Tidak: tanpa PDF dan JSON terjamin |
| `google/gemini-3.1-flash-lite` | Mei 2026 | Tidak | Ya | Ya | ~Rp28 | ~Rp27.500 | Opsional |
| `google/gemini-3.8-flash` | Sep 2026 | Tidak | Ya | Ya | ~Rp76 | ~Rp75.800 | Cadangan saat cek aritmetika gagal |
| `anthropic/claude-sonnet-5.5` | Sep 2026 | Tidak | Ya | Ya | ~Rp202 | ~Rp202.000 | Batas atas akurasi (eval saja) |

Varian "contributor" dari Meta tidak dipakai: deskripsinya menyebut input/output bisa dipakai provider, tidak cocok untuk struk.

Tidak ditemukan benchmark publik yang membandingkan model-model ini khusus untuk struk, jadi akurasi diputuskan lewat eval sendiri.

**Strategi:** model murah dipanggil dulu. Bila cek aritmetika gagal, panggil ulang sekali dengan model cadangan yang lebih kuat. Model final = yang paling murah dengan akurasi total ≥ 95% di eval.

## Eval akurasi AI

Kumpulkan 30–40 struk asli: separuh struk kertas (warung, kafe, restoran berantai; termasuk foto miring, kertas melengkung, tinta pudar) dan separuh pesanan online (GoFood, GrabFood, ShopeeFood; screenshot dan PDF), dengan data pribadi disensor. Ukur: % struk dengan total cocok, % item benar. Tabel hasil masuk README, seperti cek-penipuan.

## Skill yang ditunjukkan di portofolio

| Skill | Bukti di proyek |
|---|---|
| Fullstack Next.js | Server Actions + Route Handlers, DB, realtime, OG image dalam satu app |
| Konkurensi & realtime | Dua orang klaim unit yang sama bersamaan → hanya satu menang (constraint + transaksi DB), semua layar sinkron |
| AI yang terukur | Structured output, cek aritmetika deterministik, model cadangan, eval dengan tabel akurasi & biaya |
| Payment yang aman (v1.1) | Webhook terverifikasi, idempotent, status live |
| Privacy by design | Struk tidak disimpan, skema AI tanpa data pribadi, hapus otomatis 30 hari |
| Testing & CI | Piramida tes di bawah, semua jalan di GitHub Actions |
| UX mobile & aksesibilitas | Mobile-first, axe tanpa pelanggaran, Lighthouse mobile ≥ 90 |

## Strategi testing

Setiap lapisan menjaga risiko yang nyata:

| Lapisan | Alat | Yang dijaga |
|---|---|---|
| Unit | Vitest | Kalkulator: struk acuan GoFood = 20.489 / 7.065 / 4.946; opsi ongkir rata; item qty > 1 dan makan bareng; validasi aritmetika struk |
| Property-based | fast-check (Vitest) | Untuk input acak: jumlah semua bagian selalu = total bayar, tidak ada bagian negatif, selisih pembulatan < jumlah peserta |
| AI eval | Script `npm run eval` + fixture struk tersensor | Akurasi item & total per model, biaya per struk. Jalan manual/terjadwal, bukan tiap commit (berbiaya) |
| Integrasi | Vitest + Supabase lokal (Docker) | Klaim bersamaan pada unit sama → satu menang; kunci bill membekukan angka; webhook: token salah ditolak, kiriman ganda tidak dobel (v1.1) |
| E2E | Playwright, 3 browser context, viewport HP | Penalang upload PDF acuan (respons AI dari fixture rekaman), 2 teman klaim, perubahan muncul live, kunci, rincian benar |
| Aksesibilitas | @axe-core/playwright | Tiap halaman tanpa pelanggaran WCAG AA |
| Performa | Lighthouse CI | Skor mobile ≥ 90 di halaman bill |
| CI | GitHub Actions | lint, typecheck, unit, integrasi tiap push; E2E + axe terhadap preview deployment Vercel |

## Urutan pengerjaan

1. Kalkulator inti + input manual (tanpa AI), diuji dengan struk acuan.
2. AI baca struk + layar koreksi + eval.
3. Link bill, klaim realtime, kartu OG.
4. Kunci bill, rincian, salin ringkasan/pengingat.
5. QRIS Xendit sandbox + webhook.
6. Polish, README, deploy.

## Diserahkan ke builder

Struktur folder, desain skema tabel, nama komponen, palet warna dan copy (selama mobile-first, santai, bahasa Indonesia), pilihan model final sesuai hasil eval.

## Keputusan yang dibuat Claude (bisa dikoreksi)

Supabase untuk DB+realtime, Xendit (bukan Midtrans), pembulatan ke penalang, hapus otomatis 30 hari, struk tidak disimpan, BotID + rate limit.
