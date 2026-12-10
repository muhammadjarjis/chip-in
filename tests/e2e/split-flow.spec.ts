import { expect, test } from '@playwright/test'
import { createBill, join, newPhone, unit } from './helpers'

test('tiga HP: klaim realtime, kunci, dan tandai lunas', async ({ browser, baseURL }) => {
  const host = await newPhone(browser, baseURL)
  const a = await newPhone(browser, baseURL)
  const b = await newPhone(browser, baseURL)

  const path = await createBill(host, 'C')
  await join(a, path, 'A')
  await join(b, path, 'B')

  await unit(a, 'Paket Soto Ayam').click()
  await unit(a, 'Teh Manis Dingin').click()
  for (const item of ['Tahu Isi', 'Tahu Goreng', 'Bakwan']) await unit(b, item).click()

  // A's claim shows up on B's phone without a reload.
  await expect(unit(b, 'Teh Manis Dingin')).toContainText('A')

  await host.getByRole('button', { name: 'Sisanya punyaku' }).click()
  await expect(host.getByText('Semua item sudah ada yang punya.')).toBeVisible()
  await host.getByRole('button', { name: 'Kunci & hitung' }).click()

  await expect(a.getByText('Rp20.489').first()).toBeVisible()
  await expect(b.getByText('Rp7.065').first()).toBeVisible()

  await b.getByRole('button', { name: 'Aku udah bayar' }).click()
  await expect(b.getByRole('button', { name: 'Menunggu konfirmasi penalang' })).toBeVisible()
  // The host sees the claim live and confirms it; only then is B paid.
  await host.getByRole('button', { name: 'Terima bayar B' }).click()
  await expect(host.getByRole('button', { name: 'B lunas' })).toBeVisible()
  await expect(b.getByRole('button', { name: 'Lunas' })).toBeVisible()
})

test('link penalang memulihkan kontrol penalang di HP lain', async ({ browser, baseURL }) => {
  const host = await newPhone(browser, baseURL)
  const path = await createBill(host, 'C')
  const token = (await host.context().cookies()).find((c) => c.name.includes(path.split('/')[2]))!.value

  const other = await newPhone(browser, baseURL)
  await other.goto(`${path}/penalang/salah`)
  await expect(other.getByText('Link tidak berlaku')).toBeVisible()
  await other.goto(`${path}/penalang/${token}`)
  await expect(other.getByRole('heading', { name: 'Kamu yang nalangin' })).toBeVisible()
})

test('kunci ditolak: porsi yang belum diambil ditandai dengan teks, bukan cuma warna', async ({ browser, baseURL }) => {
  const host = await newPhone(browser, baseURL)
  await createBill(host, 'C')
  await unit(host, 'Bakwan').click()
  await host.getByRole('button', { name: 'Kunci & hitung' }).click()
  await expect(host.getByText('Masih ada 5 porsi yang belum diambil.')).toBeVisible()
  await expect(host.getByText('Belum ada yang ambil', { exact: true })).toHaveCount(5)
  await expect(unit(host, 'Bakwan')).not.toContainText('Belum ada yang ambil')
})
