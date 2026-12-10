import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { createBill, uploadToReview } from './helpers'

const wcagAA = (page: Page) => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()

test.use({ viewport: { width: 390, height: 844 } })

test('beranda', async ({ page }) => {
  await page.goto('/')
  expect((await wcagAA(page)).violations).toEqual([])
})

test('layar koreksi', async ({ page }) => {
  await uploadToReview(page)
  expect((await wcagAA(page)).violations).toEqual([])
})

test('halaman bill sebelum dan sesudah dikunci', async ({ page }) => {
  await createBill(page, 'C')
  expect((await wcagAA(page)).violations).toEqual([])
  await page.getByRole('button', { name: 'Sisanya punyaku' }).click()
  await page.getByRole('button', { name: 'Kunci & hitung' }).click()
  await expect(page.getByRole('heading', { name: 'Semua orang' })).toBeVisible()
  expect((await wcagAA(page)).violations).toEqual([])
})
