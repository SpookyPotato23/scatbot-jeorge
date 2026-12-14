import { test, expect, type Page } from '@playwright/test'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).first()
async function tab(p: Page, name: string) {
  await p.locator('nav').getByText(name, { exact: true }).click()
  await expect(
    p.getByRole('heading', { name: name === 'Home' ? 'Overview' : name, exact: true }),
  ).toBeVisible()
}
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await button(page, 'Get started').click()
  await expect(page.getByText('Overview')).toBeVisible()
})
test('install assets, offline reload, log, edit, duplicate, delete and restore', async ({
  page: p,
  context,
}) => {
  const manifest = await (await p.request.get('/manifest.webmanifest')).json()
  expect(manifest.display).toBe('standalone')
  for (const icon of manifest.icons)
    expect((await p.request.get(icon.src)).headers()['content-type']).toBe('image/png')
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await p.reload()
  await tab(p, 'Log')
  await button(p, 'Heavy').click()
  await expect(p.getByText('Seek emergency care now', { exact: true })).toBeVisible()
  await p.getByLabel('Blood appearance').selectOption('Bright red')
  await p.getByLabel('Toilet paper roughness').fill('7')
  await p.getByLabel('Pain', { exact: true }).fill('0')
  await p.getByLabel('Notes', { exact: false }).fill('Test entry')
  await button(p, 'Additional details').click()
  await button(p, 'Yes').click()
  await p.getByLabel('Number of wipes').fill('4')
  await button(p, 'Save entry').click()
  const first = p.locator('.recent .list button').first()
  await first.click()
  await expect(p.getByText('Test entry', { exact: true })).toBeVisible()
  await button(p, 'Edit').click()
  await button(p, 'Light').click()
  await button(p, 'Save changes').click()
  await expect(first).toContainText('Light')
  await first.click()
  await button(p, 'Duplicate').click()
  await button(p, 'Save entry').click()
  await expect(p.locator('.recent .list button')).toHaveCount(2)
  await first.click()
  await button(p, 'Delete entry').click()
  await expect(p.getByText('Delete entry?')).toBeVisible()
  await button(p, 'Delete entry').click()
  await expect(p.locator('.recent .list button')).toHaveCount(1)
  await tab(p, 'Settings')
  const download = p.waitForEvent('download')
  await button(p, 'Export JSON backup').click()
  const path = await (await download).path()
  await button(p, 'Delete all data').click()
  await p.getByRole('dialog').getByText('Delete all data', { exact: true }).click()
  await expect(p.getByText('Data deleted')).toBeVisible()
  await p.locator('input[type=file]').setInputFiles(path)
  await button(p, 'Replace data').click()
  await expect(p.getByText('Backup restored')).toBeVisible()
  await p.reload()
  await expect(first).toContainText('Roughness 7 · Pain 0')
  await tab(p, 'Insights')
  await expect(p.getByText('Insufficient data', { exact: true })).toBeVisible()
})
test('no movement days, demo insights, themes and mobile overflow', async ({ page: p }) => {
  await tab(p, 'Log')
  await button(p, 'No movements').click()
  await button(p, 'Save day').click()
  await button(p, 'History').click()
  await expect(p.getByText('No bowel movements', { exact: true })).toBeVisible()
  await button(p, 'Date range').click()
  await button(p, 'All time').click()
  await tab(p, 'Settings')
  await button(p, 'Dark').click()
  await expect(p.locator('html')).toHaveAttribute('data-theme', 'dark')
  await p.getByRole('switch').click()
  await expect(p.locator('.demo')).toBeVisible()
  await tab(p, 'Insights')
  await button(p, '30 days').click()
  await expect(p.locator('.plot')).toHaveCount(9)
  await expect(p.locator('.recharts-rectangle').first()).toBeVisible()
  await button(p, '90 days').click()
  await button(p, 'All time').click()
  await expect(p.getByText('Changes over time')).toBeVisible()
  for (const screen of ['Home', 'Log', 'Insights', 'Settings']) {
    await tab(p, screen)
    for (const width of [320, 375, 430, 1280]) {
      await p.setViewportSize({ width, height: 800 })
      await p.waitForTimeout(300)
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
        screen,
      ).toBeLessThanOrEqual(width)
    }
  }
  await p.getByRole('switch').click()
  await tab(p, 'Home')
  await expect(p.getByText('No entries yet')).toBeVisible()
})
test('Pages fallback, self-contained assets, CSV and printable report', async ({ page: p }) => {
  const response = await p.goto('/history', { waitUntil: 'networkidle' })
  expect(response?.headers()['content-security-policy']).toContain("connect-src 'self'")
  await expect(p.getByText('Overview')).toBeVisible()
  await tab(p, 'Settings')
  await p.getByRole('switch').click()
  await expect(p.locator('.demo')).toBeVisible()
  const exportFile = p.waitForEvent('download')
  await button(p, 'Export CSV').click()
  expect((await exportFile).suggestedFilename()).toMatch(/demo.*\.csv/)
  await p.emulateMedia({ media: 'print' })
  await expect(p.locator('table')).toBeVisible()
  await expect(p.locator('tbody tr').first()).toBeVisible()
  await expect(p.locator('nav')).toBeHidden()
  expect(
    await p.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .filter((r) => new URL(r.name).origin !== location.origin)
        .map((r) => r.name),
    ),
  ).toEqual([])
})
test('simulated iPhone safe areas keep controls clear of both edges', async ({ page: p }) => {
  await expect(p.locator('meta[name=viewport]')).toHaveAttribute('content', /viewport-fit=cover/)
  await p.evaluate(() => {
    const rules = Array.from(document.styleSheets)
      .flatMap((sheet) => Array.from(sheet.cssRules).map((rule) => rule.cssText))
      .join('\n')
    const simulated = document.createElement('style')
    simulated.textContent = rules
      .replace(/env\(safe-area-inset-top[^)]*\)/g, '59px')
      .replace(/env\(safe-area-inset-bottom[^)]*\)/g, '34px')
    document.head.append(simulated)
  })
  await tab(p, 'Log')
  expect((await p.locator('header').boundingBox())!.y).toBeGreaterThanOrEqual(59)
  const nav = (await p.locator('nav button').first().boundingBox())!
  expect(nav.y + nav.height).toBeLessThanOrEqual(844 - 34)
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const save = (await button(p, 'Save entry').boundingBox())!
  expect(save.y + save.height).toBeLessThanOrEqual(nav.y)
})
