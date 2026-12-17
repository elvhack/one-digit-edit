import { pathToFileURL } from 'node:url'
import { expect, test, type Page } from '@playwright/test'
import fixtures from '../src/lib/demo/fixtures.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }
import fr from '../src/i18n/fr.json' with { type: 'json' }

const { alternate, correction, initial } = fixtures
const local = 'http://127.0.0.1:3034'

function button(page: Page, name: string | RegExp) {
  return page.getByRole('button', { name })
}

test('the hosted build has no active database endpoint', async ({ request }) => {
  const url = '/api/snapshots'
  expect((await request.get(url)).status()).toBe(404)
  expect((await request.post(url, { data: initial })).status()).toBe(404)
  expect((await request.delete(url)).status()).toBe(404)
})

test('one date changes the verdict, one passage is reused, and a replay is free', async ({
  page,
}) => {
  await page.goto('/')
  const counts = page.locator('dd')
  await expect(page.getByText(en.review)).toBeVisible()
  await expect(counts).toHaveText(['2', '0', '2'])
  const pickup = page.getByLabel(en.pickupDate)
  await expect(pickup).toHaveValue(initial.pickupDate)
  await button(page, 'Try June 10').click()
  await expect(pickup).toHaveValue(correction)
  await expect(page.getByText(en.review)).toBeHidden()
  await button(page, en.check).click()
  await expect(page.getByText(en.clear)).toBeVisible()
  await expect(counts).toHaveText(['1', '1', '3'])
  await button(page, en.again).click()
  await expect(counts).toHaveText(['0', '2', '3'])
  await pickup.fill(initial.deathDate)
  await button(page, en.check).click()
  await expect(page.getByText(en.sameDay)).toBeVisible()
  await button(page, en.history).click()
  await expect(page.getByRole('listitem')).toHaveCount(2)
  await button(page, en.restore).last().click()
  await expect(pickup).toHaveValue(correction)
})

for (const target of ['demo', 'offline']) {
  test(
    target + ' switches language and character without a database request',
    async ({ page, context }) => {
      const calls: string[] = []
      const offline = target === 'offline'
      page.on('request', (request) => {
        if (request.url().includes('/api/') || (offline && request.url().startsWith('http')))
          calls.push(request.url())
      })
      await page.setViewportSize({ width: 360, height: 800 })
      await context.setOffline(offline)
      await page.goto(offline ? pathToFileURL('dist/index.html').href : '/demo')
      await button(page, /Replace with Anna/).click()
      await button(page, fr.fr).click()
      await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
      const name = page.getByLabel(fr.name)
      await expect(name).toHaveValue(alternate)
      await expect(page.locator('article p')).toHaveText([/Anna/, /Anna/])
      await button(page, fr.check).click()
      await expect(page.getByText(fr.saved)).toBeVisible()
      await page.reload()
      await expect(name).toHaveValue(alternate)
      await name.fill('Anaïs de la Tour')
      await page.getByLabel(fr.deathDate).fill('2028-02-29')
      await page.getByLabel(fr.pickupDate).fill('2028-03-01')
      await button(page, fr.check).click()
      await expect(page.getByText(/un jour après/)).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        360,
      )
      await button(page, fr.history).click()
      page.once('dialog', (dialog) => dialog.accept())
      await button(page, fr.reset).click()
      await expect(name).toHaveValue(initial.character)
      await page.reload()
      await expect(name).toHaveValue(initial.character)
      expect(calls).toEqual([])
    },
  )
}

test('a storage failure is visible and does not prevent comparison', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage disabled', 'SecurityError')
      },
    })
  })
  await page.goto('/demo')
  const alert = page.getByRole('main').getByRole('alert')
  await expect(alert).toHaveText(en.error)
  await page.getByLabel(en.pickupDate).fill(correction)
  await button(page, en.check).click()
  await expect(page.getByText(en.clear)).toBeVisible()
  await expect(alert).toHaveText(en.error)
  await expect(page.getByText(en.saved)).toBeHidden()
})

test('PostgreSQL persists across browsers and /demo stays isolated', async ({
  page,
  browser,
  request,
}) => {
  test.skip(!process.env.TEST_APP_DATABASE_URL, 'Run npm run test:e2e for an isolated cluster')
  const url = local + '/api/snapshots'
  const headers = { origin: local }
  expect(
    (
      await request.post(url, { data: initial, headers: { origin: 'https://example.org' } })
    ).status(),
  ).toBe(403)
  expect(
    (await request.post(url, { data: { ...initial, accountId: 'other' }, headers })).status(),
  ).toBe(400)
  expect(
    (await request.post(url, { data: { ...initial, deathDate: '2024-02-30' }, headers })).status(),
  ).toBe(400)
  await page.goto(local)
  await expect(page.getByText(en.postgres, { exact: true })).toBeVisible()
  await button(page, /Replace with Anna/).click()
  await button(page, en.check).click()
  await expect(page.getByText(en.saved)).toBeVisible()
  await page.goto(local + '/demo')
  await expect(page.getByText(en.review)).toBeVisible()
  await expect(page.getByLabel(en.name)).toHaveValue(initial.character)
  await button(page, en.check).click()
  await expect(page.getByText(en.saved)).toBeVisible()
  const fresh = await browser.newPage({ locale: 'en-US' })
  try {
    await fresh.goto(local)
    await expect(fresh.getByLabel(en.name)).toHaveValue(alternate)
    await button(fresh, en.history).click()
    fresh.once('dialog', (dialog) => dialog.accept())
    await button(fresh, en.reset).click()
    await expect(fresh.getByLabel(en.name)).toHaveValue(initial.character)
    expect(await (await request.get(url)).json()).toEqual([])
  } finally {
    await fresh.close()
  }
})
