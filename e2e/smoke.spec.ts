import { expect, test, type Page } from '@playwright/test'

const PAGES = ['/', '/generator', '/presets', '/analyzer', '/docs', '/about', '/contact', '/projects', '/privacy', '/terms']

/** Fails the test on uncaught errors and on any request to a (removed) backend route. */
function guard(page: Page) {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) problems.push(`backend call: ${r.url()}`)
  })
  return problems
}

for (const path of PAGES) {
  test(`${path} renders without errors or horizontal overflow`, async ({ page }) => {
    const problems = guard(page)
    await page.goto(path)
    await expect(page.locator('h1').first()).toBeAttached()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    expect(problems).toEqual([])
  })
}

test('body uses Geist on a dark background, even in light colour scheme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const { font, bg } = await page.evaluate(() => {
    const cs = getComputedStyle(document.body)
    return { font: cs.fontFamily, bg: cs.backgroundColor }
  })
  expect(font).toContain('Geist')
  expect(bg).toBe('rgb(10, 10, 10)')
})

test.describe('generator', () => {
  test('a slider drags to its maximum, keeps focus on arrow keys, and updates the code', async ({ page, isMobile }) => {
    test.skip(isMobile, 'mouse drag is a desktop check')
    await page.goto('/generator')
    const blur = page.getByRole('slider', { name: 'Blur' })
    await blur.scrollIntoViewIfNeeded()
    const box = (await blur.boundingBox())!
    await page.mouse.move(box.x + 4, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 })
    await page.mouse.move(box.x + box.width + 20, box.y + box.height / 2, { steps: 6 })
    await page.mouse.up()
    await expect(blur).toHaveValue('40')

    await blur.focus()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(blur).toBeFocused()
    await expect(blur).toHaveValue('38')
    await expect(page.locator('pre').first()).toContainText('blur(38px)')
  })

  test('settings are restored from a share link', async ({ page }) => {
    await page.goto('/generator#t=pricing&bg=sunset&b=27&o=33')
    await expect(page.getByRole('slider', { name: 'Blur' })).toHaveValue('27')
    await expect(page.getByRole('slider', { name: 'Fill opacity' })).toHaveValue('33')
    await expect(page.locator('pre').first()).toContainText('blur(27px)')
  })

  test('shows the preview before the controls on mobile', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile layout only')
    await page.goto('/generator')
    const preview = page.getByRole('region', { name: 'Live preview' })
    const top = (await preview.boundingBox())!.y
    expect(top).toBeLessThan(page.viewportSize()!.height / 2)
  })
})

test('a preset opens in the generator', async ({ page }) => {
  await page.goto('/presets')
  await expect(page.locator('main li')).toHaveCount(12)
  await page.getByRole('link', { name: 'Customize' }).first().click()
  await expect(page).toHaveURL(/\/generator/)
  await expect(page.getByRole('slider', { name: 'Blur' })).toBeVisible()
})

test('analyzer is available and scores modern CSS', async ({ page }) => {
  await page.goto('/analyzer')
  await expect(page.getByText(/trial|unlock/i)).toHaveCount(0)
  await page.getByRole('button', { name: 'Modern rgb()' }).click()
  await expect(page.getByText('Full glassmorphism').first()).toBeVisible()
  await page.getByRole('button', { name: 'Not glass' }).click()
  await expect(page.getByText('Not glassmorphism').first()).toBeVisible()
})
