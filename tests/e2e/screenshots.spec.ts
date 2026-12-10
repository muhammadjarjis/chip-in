import { expect, test, type Browser } from '@playwright/test'
import { createBill, join, unit, uploadToReview, viewport } from './helpers'

// Regenerates the README screenshots: SCREENSHOTS=1 npx playwright test screenshots
test.skip(!process.env.SCREENSHOTS, 'set SCREENSHOTS=1 to regenerate README screenshots')

const phone = async (browser: Browser, baseURL: string | undefined) =>
  (await browser.newContext({ viewport, baseURL, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage()
const shot = (name: string) => ({ path: `docs/screenshots/${name}.png` })

test('README screenshots', async ({ browser, baseURL }) => {
  const host = await phone(browser, baseURL)
  await host.goto('/')
  await host.screenshot(shot('1-home'))

  await uploadToReview(host)
  await host.screenshot(shot('2-review'))

  const raka = await phone(browser, baseURL)
  const nisa = await phone(browser, baseURL)
  const path = await createBill(host, 'Dimas')
  await join(raka, path, 'Raka')
  await join(nisa, path, 'Nisa')
  await unit(raka, 'Paket Soto Ayam').click()
  await unit(raka, 'Teh Manis Dingin').click()
  for (const item of ['Tahu Isi', 'Tahu Goreng']) await unit(nisa, item).click()
  await expect(unit(nisa, 'Teh Manis Dingin')).toContainText('R')
  await expect(unit(nisa, 'Tahu Goreng')).toContainText('N')
  await nisa.waitForTimeout(600) // let the stamp spring settle
  await nisa.screenshot(shot('3-claim'))

  await unit(nisa, 'Bakwan').click()
  await host.getByRole('button', { name: 'Sisanya punyaku' }).click()
  await expect(host.getByText('Semua item sudah ada yang punya.')).toBeVisible()
  await host.getByRole('button', { name: 'Kunci & hitung' }).click()
  await nisa.getByRole('button', { name: 'Aku udah bayar' }).click()
  await host.getByRole('button', { name: 'Terima bayar Nisa' }).click()
  await raka.getByRole('button', { name: 'Aku udah bayar' }).click()
  await expect(host.getByRole('button', { name: 'Tolak bayar Raka' })).toBeVisible()
  await host.getByRole('heading', { name: 'Semua orang' }).scrollIntoViewIfNeeded()
  await host.screenshot(shot('4-breakdown'))
})
