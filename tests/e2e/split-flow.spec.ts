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
  await expect(host.getByRole('button', { name: 'B lunas' })).toBeVisible()
})
