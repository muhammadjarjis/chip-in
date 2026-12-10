import { expect, type Browser, type Page } from '@playwright/test'

export const viewport = { width: 390, height: 844 }

export async function newPhone(browser: Browser, baseURL: string | undefined) {
  const context = await browser.newContext({ viewport, baseURL, isMobile: true, hasTouch: true })
  return context.newPage()
}

/** A synthetic receipt drawn in the page, so no real receipt is ever committed. */
async function syntheticReceipt(page: Page) {
  const b64 = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 360
    c.height = 480
    const x = c.getContext('2d')!
    x.fillStyle = '#fff'
    x.fillRect(0, 0, 360, 480)
    x.fillStyle = '#000'
    x.font = '18px monospace'
    ;['STRUK CONTOH', 'Soto ayam 21.500', 'TOTAL 32.500'].forEach((t, i) => x.fillText(t, 24, 48 + i * 40))
    return c.toDataURL('image/jpeg', 0.7).split(',')[1]
  })
  return Buffer.from(b64, 'base64')
}

export async function uploadToReview(page: Page) {
  await page.goto('/')
  await page.locator('input[type=file]').setInputFiles({ name: 'struk.jpg', mimeType: 'image/jpeg', buffer: await syntheticReceipt(page) })
  await expect(page.getByLabel('Nama item 6')).toBeVisible({ timeout: 15_000 })
}

export async function createBill(page: Page, hostName: string) {
  await uploadToReview(page)
  await page.getByRole('button', { name: 'Lanjut' }).click()
  await page.getByLabel('Nama kamu').fill(hostName)
  await page.getByRole('button', { name: 'Bikin link patungan' }).click()
  await page.waitForURL(/\/b\/[\w-]{12}$/)
  return new URL(page.url()).pathname
}

export async function join(page: Page, path: string, name: string) {
  await page.goto(path)
  await page.getByLabel('Nama kamu').fill(name)
  await page.getByRole('button', { name: 'Gabung' }).click()
  await expect(page.getByText('Bagian kamu sementara')).toBeVisible()
}

export const unit = (page: Page, item: string) => page.getByRole('button', { name: new RegExp(`^${item}`) }).and(page.locator('[aria-pressed]'))
