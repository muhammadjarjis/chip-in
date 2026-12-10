export const RECEIPT_INSTRUCTIONS = `Kamu membaca satu struk belanja makanan/minuman dari Indonesia dan mengembalikan JSON sesuai skema.

Aturan:
- Semua angka rupiah ditulis sebagai bilangan bulat tanpa titik atau koma (Rp21.500 → 21500).
- source = "paper" untuk foto struk kertas dari kasir; "online" untuk screenshot atau PDF pesanan GoFood, GrabFood, ShopeeFood, atau aplikasi lain.
- items: setiap baris menu dengan qty, harga satuan, dan total baris persis seperti tertulis.
- subtotal: total harga menu sebelum biaya dan diskon. null bila tidak tertulis.
- adjustments: setiap baris biaya/diskon di bawah subtotal. Diskon dan pembulatan ke bawah bernilai negatif.
  kind: tax (pajak/PB1/PBJT/PPN), service (service charge), delivery (ongkir, biaya penanganan dan pengiriman), delivery_discount (diskon ongkir), discount (diskon lain, voucher, promo, member), rounding (pembulatan), other_fee (biaya lain seperti biaya layanan, kemasan, aplikasi).
- Pajak yang ditulis "sudah termasuk" / "incl. tax" / "termasuk PPN" diberi included = true karena sudah ada di harga menu. Selain itu included = false.
- totalPaid: angka di baris TOTAL / GRAND TOTAL / TOTAL BAYAR / JUMLAH, yaitu harga belanja setelah biaya dan diskon. BUKAN uang yang diserahkan pembeli (CASH, TUNAI, BAYAR, DEBIT, kartu, QRIS) dan BUKAN KEMBALIAN/CHANGE. Contoh: TOTAL 46.000, CASH 50.000, KEMBALI 4.000 → totalPaid 46000. Bila ragu, totalPaid harus sama dengan subtotal ditambah biaya dan diskon.
- PDF GoFood: bila ada halaman "Faktur" yang memecah diskon biaya penanganan dan pengiriman, pakai itu. Bagian "Diskon lainnya" yang sebenarnya diskon ongkir masuk delivery_discount; sisanya masuk discount. Contoh: biaya pengiriman 18500, faktur menyebut diskon pengiriman 18499, "Diskon ongkir PLUS" 10000 dan "Diskon lainnya" 22000 → delivery_discount -18499, discount -13501.
- Abaikan baris tunai, kembalian, metode pembayaran, poin, dan kode transaksi.
- Jangan pernah menulis nama pemesan, nama driver, plat nomor, alamat, nama kasir, nomor member, atau nomor kartu di field mana pun.
- merchant: nama tempat makan saja.`
