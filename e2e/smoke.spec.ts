import { expect, test, type Page } from '@playwright/test'

const PAGES = [
  '/',
  '/generator',
  '/presets',
  '/presets/frosted-card',
  '/presets/liquid-lens',
  '/analyzer',
  '/docs',
  '/about',
  '/contact',
  '/projects',
  '/privacy',
  '/terms',
  '/support',
  '/embed',
]

/** Fails the test on uncaught errors and on any API call other than the support page's config lookup. */
function guard(page: Page) {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('request', (r) => {
    const { pathname } = new URL(r.url())
    if (pathname.startsWith('/api/') && pathname !== '/api/public-config') problems.push(`unexpected API call: ${r.url()}`)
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

test('the site theme toggles to light and stays light after a reload', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Switch to light theme' }).first().click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(246, 246, 248)')
  await page.getByRole('button', { name: 'Switch to dark theme' }).first().click()
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'light')
})

test('home hero previews presets live', async ({ page }) => {
  await page.goto('/')
  const chips = page.getByRole('group', { name: 'Try a preset' })
  await chips.getByRole('button', { name: 'Liquid Lens' }).click()
  await expect(chips.getByRole('button', { name: 'Liquid Lens' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('backdrop-filter: blur(6px) saturate(180%);')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Customize' }).first()).toHaveAttribute('href', '/generator?preset=liquid-lens')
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

  test('the desktop page does not scroll past the panels', async ({ page, isMobile }) => {
    test.skip(isMobile, 'on mobile the whole page scrolls by design')
    await page.goto('/generator')
    const extra = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
    expect(extra).toBeLessThanOrEqual(0)
  })

  test('undo and redo step through changes', async ({ page }) => {
    await page.goto('/generator')
    const blur = page.getByRole('slider', { name: 'Blur' })
    await blur.focus()
    await page.keyboard.press('ArrowRight')
    await expect(blur).toHaveValue('17')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(blur).toHaveValue('16')
    await page.getByRole('button', { name: 'Redo' }).click()
    await expect(blur).toHaveValue('17')
  })

  test('compare pins a version beside the live one', async ({ page }) => {
    await page.goto('/generator')
    const compare = page.getByRole('button', { name: 'Compare', exact: true })
    await compare.click()
    await expect(compare).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Swap' })).toBeVisible()
    await page.getByRole('button', { name: 'Done' }).click()
    await expect(compare).toHaveAttribute('aria-pressed', 'false')
  })

  test('a solid backdrop colour goes into the share link', async ({ page }) => {
    await page.goto('/generator')
    await page.getByRole('button', { name: /^Backdrop:/ }).click()
    await page.getByRole('textbox', { name: 'Backdrop colour hex value' }).fill('#F5F5F5')
    await expect(page).toHaveURL(/bgc=f5f5f5/)
    await expect(page.getByRole('button', { name: /^Backdrop:/ })).toHaveAccessibleName(/#f5f5f5/i)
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
  await expect(page.locator('main li')).toHaveCount(14)
  await page.getByRole('link', { name: 'Customize' }).first().click()
  await expect(page).toHaveURL(/\/generator/)
  await expect(page.getByRole('slider', { name: 'Blur' })).toBeVisible()
})

test('a preset has its own page with share image and code', async ({ page }) => {
  await page.goto('/presets/liquid-lens')
  await expect(page.getByRole('heading', { level: 1, name: 'Liquid Lens' })).toBeVisible()
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/presets\/liquid-lens\/opengraph-image/)
  await expect(page.locator('pre').first()).toContainText('blur(6px)')
  await page.getByRole('link', { name: 'Customize in the generator' }).click()
  await expect(page).toHaveURL(/\/generator/)
  await expect(page.getByRole('slider', { name: 'Blur' })).toHaveValue('6')
})

test('the embed card links back to the editable design', async ({ page }) => {
  await page.goto('/embed#t=card&b=27')
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Made with CSS Frosting/ })).toHaveAttribute('href', /\/generator#.*b=27/)
})

test('analyzer hands pasted code to the generator', async ({ page }) => {
  await page.goto('/analyzer')
  await page.getByRole('button', { name: 'Modern rgb()' }).click()
  await page.getByRole('link', { name: 'Open in the generator' }).click()
  await expect(page).toHaveURL(/\/generator#/)
  await expect(page.getByRole('slider', { name: 'Blur' })).toHaveValue('16')
  await expect(page.getByRole('slider', { name: 'Fill opacity' })).toHaveValue('8')
})

test('analyzer is available and scores modern CSS', async ({ page }) => {
  await page.goto('/analyzer')
  await expect(page.getByText(/trial|unlock/i)).toHaveCount(0)
  await page.getByRole('button', { name: 'Modern rgb()' }).click()
  await expect(page.getByText('Full glassmorphism').first()).toBeVisible()
  await page.getByRole('button', { name: 'Not glass' }).click()
  await expect(page.getByText('Not glassmorphism').first()).toBeVisible()
})

test.describe('support page', () => {
  const CONFIG = { paymentsEnabled: true, turnstileSiteKey: 'test-site-key', currency: 'USD', minAmount: 100, maxAmount: 100000 }

  test('says payments are off when the API is not there', async ({ page }) => {
    await page.goto('/support')
    await expect(page.getByText('Online payments are switched off right now')).toBeVisible()
    await expect(page.getByRole('button', { name: /^Support with/ })).toHaveCount(0)
  })

  test('validates a custom amount before contacting anything', async ({ page }) => {
    const orders: string[] = []
    await page.route('**/api/public-config', (r) => r.fulfill({ json: CONFIG }))
    await page.route('**/api/create-order', (r) => (orders.push(r.request().url()), r.abort()))
    await page.route(/challenges\.cloudflare\.com|checkout\.razorpay\.com/, (r) => r.abort())
    await page.goto('/support')
    await page.getByText('Custom', { exact: true }).click()
    await page.getByLabel('Custom amount').fill('0.50')
    await page.getByRole('button', { name: /^Support/ }).click()
    await expect(page.locator('form [role=alert]')).toContainText('Enter an amount between $1.00 and $1,000.00')
    expect(orders).toEqual([])
  })

  test('runs the whole checkout flow and only thanks after verification', async ({ page }) => {
    const calls: Record<string, unknown>[] = []
    await page.route('**/api/public-config', (r) => r.fulfill({ json: CONFIG }))
    // Stand-ins for the Turnstile and Razorpay Checkout scripts.
    await page.route(/challenges\.cloudflare\.com/, (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: 'window.turnstile={render:(el,o)=>{setTimeout(()=>o.callback("tok_1"),10);return "w1"},reset(){},remove(){}}',
      }),
    )
    await page.route(/checkout\.razorpay\.com/, (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: `window.Razorpay=function(o){this.on=function(){};this.open=function(){window.__rzp=o;setTimeout(()=>o.handler({razorpay_payment_id:"pay_E2E",razorpay_order_id:o.order_id,razorpay_signature:"${'a'.repeat(64)}"}),10)}}`,
      }),
    )
    await page.route('**/api/create-order', async (r) => {
      const body = r.request().postDataJSON()
      calls.push({ step: 'create', ...body })
      await r.fulfill({ json: { orderId: 'order_E2E', amount: body.amount, currency: 'USD', keyId: 'rzp_test_e2e', orderContext: 'ctx.sig' } })
    })
    await page.route('**/api/verify-payment', async (r) => {
      calls.push({ step: 'verify', ...r.request().postDataJSON() })
      await r.fulfill({ json: { verified: true, confirmed: true, status: 'captured', paymentId: 'pay_E2E', orderId: 'order_E2E', amount: 1000, currency: 'USD' } })
    })

    await page.goto('/support')
    await page.getByText('$10', { exact: true }).click()
    await page.getByLabel('Note (optional)').fill('Love the analyzer')
    await page.getByRole('button', { name: 'Support with $10.00' }).click()

    await expect(page.getByText('Thank you! $10.00 received.')).toBeVisible()
    await expect(page.getByText('pay_E2E')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Email my note' })).toHaveAttribute('href', /Love%20the%20analyzer/)
    expect(calls).toEqual([
      { step: 'create', amount: 1000, turnstileToken: 'tok_1' },
      { step: 'verify', razorpay_payment_id: 'pay_E2E', razorpay_order_id: 'order_E2E', razorpay_signature: 'a'.repeat(64), orderContext: 'ctx.sig' },
    ])
    const opts = await page.evaluate(() => (window as unknown as { __rzp: Record<string, unknown> }).__rzp)
    expect(opts).toMatchObject({ key: 'rzp_test_e2e', amount: 1000, currency: 'USD', order_id: 'order_E2E' })
  })
})
