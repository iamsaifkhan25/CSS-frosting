import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { handleRequest } from '../index'
import {
  MAX_WEBHOOK_BYTES,
  ORDER_CONTEXT_TTL_SECONDS,
  createOrderContext,
  isAllowedOrigin,
  readRequestBytes,
  signHmacHex,
  verifyHmacHex,
  verifyOrderContext,
  type Env,
} from '../razorpay'

const ORIGIN = 'https://cssfrosting.com'
const KEY_SECRET = 'test_key_secret'
const WEBHOOK_SECRET = 'test_webhook_secret'

function makeEnv(overrides: Partial<Env> = {}): Env {
  return {
    ASSETS: { fetch: vi.fn(async () => new Response('asset', { status: 200 })) },
    RAZORPAY_KEY_ID: 'rzp_test_abc123',
    RAZORPAY_KEY_SECRET: KEY_SECRET,
    RAZORPAY_WEBHOOK_SECRET: WEBHOOK_SECRET,
    TURNSTILE_SITE_KEY: 'site-key',
    TURNSTILE_SECRET_KEY: 'turnstile-secret',
    ...overrides,
  }
}

function post(path: string, body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: ORIGIN, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

/** Routes mocked outbound fetches by URL. */
function mockFetch(routes: Record<string, (init?: RequestInit) => Response>) {
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const key = Object.keys(routes).find((k) => url.includes(k))
    if (!key) throw new Error(`Unexpected fetch: ${url}`)
    return routes[key](init)
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

let logs: string[] = []
beforeEach(() => {
  logs = []
  vi.spyOn(console, 'log').mockImplementation((line: string) => void logs.push(line))
  vi.spyOn(console, 'error').mockImplementation((line: string) => void logs.push(line))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('HMAC helpers', () => {
  it('matches the RFC-style HMAC-SHA256 test vector', async () => {
    expect(await signHmacHex('The quick brown fox jumps over the lazy dog', 'key')).toBe(
      'f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8',
    )
  })

  it('verifies only exact 64-hex signatures', async () => {
    const sig = await signHmacHex('hello', 's')
    expect(await verifyHmacHex('hello', sig, 's')).toBe(true)
    expect(await verifyHmacHex('hello', sig.toUpperCase(), 's')).toBe(true)
    expect(await verifyHmacHex('hello!', sig, 's')).toBe(false)
    expect(await verifyHmacHex('hello', sig, 'other')).toBe(false)
    expect(await verifyHmacHex('hello', sig.slice(2), 's')).toBe(false)
    expect(await verifyHmacHex('hello', null, 's')).toBe(false)
    expect(await verifyHmacHex('hello', sig, undefined)).toBe(false)
  })
})

describe('order context', () => {
  const order = { orderId: 'order_ABC123', amount: 500, currency: 'USD' }

  it('round-trips', async () => {
    const token = await createOrderContext(order, KEY_SECRET)
    const result = await verifyOrderContext(token, KEY_SECRET)
    expect(result.valid).toBe(true)
    if (result.valid) expect(result.payload).toMatchObject(order)
  })

  it('rejects a tampered payload, a wrong secret and garbage', async () => {
    const token = await createOrderContext(order, KEY_SECRET)
    const [payload, sig] = token.split('.')
    const forged = btoa(JSON.stringify({ ...JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))), amount: 100 }))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
    expect((await verifyOrderContext(`${forged}.${sig}`, KEY_SECRET)).valid).toBe(false)
    expect((await verifyOrderContext(token, 'wrong')).valid).toBe(false)
    expect((await verifyOrderContext('nope', KEY_SECRET)).valid).toBe(false)
    expect((await verifyOrderContext(42, KEY_SECRET)).valid).toBe(false)
  })

  it('expires after the TTL', async () => {
    const now = Date.UTC(2026, 0, 1)
    const token = await createOrderContext(order, KEY_SECRET, now)
    expect((await verifyOrderContext(token, KEY_SECRET, now + (ORDER_CONTEXT_TTL_SECONDS - 1) * 1000)).valid).toBe(true)
    expect((await verifyOrderContext(token, KEY_SECRET, now + (ORDER_CONTEXT_TTL_SECONDS + 1) * 1000)).valid).toBe(false)
  })

  it('refuses a non-USD context even when signed', async () => {
    const token = await createOrderContext({ ...order, currency: 'INR' }, KEY_SECRET)
    expect((await verifyOrderContext(token, KEY_SECRET)).valid).toBe(false)
  })
})

describe('request guards', () => {
  it('defaults to same-origin and honours an allowlist', () => {
    const req = (origin?: string) => new Request(`${ORIGIN}/api/create-order`, { method: 'POST', headers: origin ? { Origin: origin } : {} })
    expect(isAllowedOrigin(req(ORIGIN), makeEnv())).toBe(true)
    expect(isAllowedOrigin(req('https://evil.example'), makeEnv())).toBe(false)
    expect(isAllowedOrigin(req(), makeEnv())).toBe(false)
    const env = makeEnv({ ALLOWED_ORIGINS: 'https://www.cssfrosting.com, http://localhost:8787' })
    expect(isAllowedOrigin(req('http://localhost:8787'), env)).toBe(true)
    expect(isAllowedOrigin(req(ORIGIN), env)).toBe(false)
  })

  it('stops reading a body past the size limit', async () => {
    const big = new Request(`${ORIGIN}/x`, { method: 'POST', body: 'a'.repeat(20) })
    expect((await readRequestBytes(big, 10)).ok).toBe(false)
    const small = new Request(`${ORIGIN}/x`, { method: 'POST', body: 'abc' })
    const result = await readRequestBytes(small, 10)
    expect(result.ok && new TextDecoder().decode(result.bytes)).toBe('abc')
  })
})

describe('router', () => {
  it('serves static assets for non-API paths', async () => {
    const env = makeEnv()
    const res = await handleRequest(new Request(`${ORIGIN}/generator`), env)
    expect(await res.text()).toBe('asset')
    expect(env.ASSETS.fetch).toHaveBeenCalledOnce()
  })

  it('returns JSON 404 for unknown API paths and 405 for wrong methods', async () => {
    const env = makeEnv()
    const missing = await handleRequest(new Request(`${ORIGIN}/api/feedback`), env)
    expect(missing.status).toBe(404)
    expect(missing.headers.get('Content-Type')).toBe('application/json')
    const wrong = await handleRequest(new Request(`${ORIGIN}/api/create-order`), env)
    expect(wrong.status).toBe(405)
    expect(wrong.headers.get('Allow')).toBe('POST')
    expect(env.ASSETS.fetch).not.toHaveBeenCalled()
  })

  it('exposes only non-secret public config', async () => {
    const res = await handleRequest(new Request(`${ORIGIN}/api/public-config`), makeEnv())
    const body = await res.json()
    expect(body).toEqual({ paymentsEnabled: true, turnstileSiteKey: 'site-key', currency: 'USD', minAmount: 100, maxAmount: 100000 })
    expect(res.headers.get('Cache-Control')).toBe('no-store')

    const off = await (await handleRequest(new Request(`${ORIGIN}/api/public-config`), makeEnv({ RAZORPAY_KEY_SECRET: undefined }))).json()
    expect(off.paymentsEnabled).toBe(false)
  })
})

describe('POST /api/create-order', () => {
  it('fails closed when not configured', async () => {
    const res = await handleRequest(post('/api/create-order', { amount: 500, turnstileToken: 't' }), makeEnv({ TURNSTILE_SECRET_KEY: undefined }))
    expect(res.status).toBe(503)
  })

  it('rejects foreign origins, bad amounts and missing Turnstile tokens', async () => {
    const env = makeEnv()
    expect((await handleRequest(post('/api/create-order', { amount: 500, turnstileToken: 't' }, { Origin: 'https://evil.example' }), env)).status).toBe(403)
    for (const amount of [99, 100001, 5.5, '500', null]) {
      const res = await handleRequest(post('/api/create-order', { amount, turnstileToken: 't' }), env)
      expect(res.status).toBe(400)
      expect((await res.json()).error.code).toBe('INVALID_AMOUNT')
    }
    const noToken = await handleRequest(post('/api/create-order', { amount: 500 }), env)
    expect((await noToken.json()).error.code).toBe('TURNSTILE_REQUIRED')
    expect((await handleRequest(post('/api/create-order', '{not json'), env)).status).toBe(400)
  })

  it('stops when Turnstile fails', async () => {
    const fetchMock = mockFetch({ 'challenges.cloudflare.com': () => json({ success: false }) })
    const res = await handleRequest(post('/api/create-order', { amount: 500, turnstileToken: 't' }), makeEnv())
    expect(res.status).toBe(403)
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('creates a USD order and returns a verifiable order context', async () => {
    let orderBody: Record<string, unknown> = {}
    let auth = ''
    mockFetch({
      'challenges.cloudflare.com': () => json({ success: true }),
      'api.razorpay.com/v1/orders': (init) => {
        orderBody = JSON.parse(String(init?.body))
        auth = new Headers(init?.headers).get('Authorization') ?? ''
        return json({ id: 'order_NEW1', amount: orderBody.amount, currency: 'USD', status: 'created' })
      },
    })
    const res = await handleRequest(post('/api/create-order', { amount: 1500, turnstileToken: 't' }), makeEnv())
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body).toMatchObject({ orderId: 'order_NEW1', amount: 1500, currency: 'USD', keyId: 'rzp_test_abc123' })
    expect(orderBody).toMatchObject({ amount: 1500, currency: 'USD', notes: { source: 'cssfrosting_donation' } })
    expect(auth).toBe(`Basic ${btoa(`rzp_test_abc123:${KEY_SECRET}`)}`)
    expect((await verifyOrderContext(body.orderContext, KEY_SECRET)).valid).toBe(true)
    expect(JSON.stringify(body)).not.toContain(KEY_SECRET)
  })

  it('refuses a provider response that does not match the request', async () => {
    mockFetch({
      'challenges.cloudflare.com': () => json({ success: true }),
      'api.razorpay.com/v1/orders': () => json({ id: 'order_X', amount: 999, currency: 'USD' }),
    })
    const res = await handleRequest(post('/api/create-order', { amount: 1500, turnstileToken: 't' }), makeEnv())
    expect(res.status).toBe(502)
  })
})

describe('POST /api/verify-payment', () => {
  const orderId = 'order_PAY1'
  const paymentId = 'pay_ABC1'

  async function verifyRequest(overrides: Record<string, unknown> = {}) {
    const orderContext = await createOrderContext({ orderId, amount: 500, currency: 'USD' }, KEY_SECRET)
    const signature = await signHmacHex(`${orderId}|${paymentId}`, KEY_SECRET)
    return post('/api/verify-payment', {
      razorpay_payment_id: paymentId,
      razorpay_order_id: orderId,
      razorpay_signature: signature,
      orderContext,
      ...overrides,
    })
  }

  const payment = (extra: Record<string, unknown>) => () =>
    json({ id: paymentId, order_id: orderId, amount: 500, currency: 'USD', ...extra })

  it('confirms a captured payment', async () => {
    mockFetch({ [`/payments/${paymentId}`]: payment({ status: 'captured', captured: true }) })
    const res = await handleRequest(await verifyRequest(), makeEnv())
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ verified: true, confirmed: true, status: 'captured', paymentId, amount: 500 })
  })

  it('reports an authorized payment as pending with 202', async () => {
    mockFetch({ [`/payments/${paymentId}`]: payment({ status: 'authorized', captured: false }) })
    const res = await handleRequest(await verifyRequest(), makeEnv())
    expect(res.status).toBe(202)
    expect(await res.json()).toMatchObject({ confirmed: false, status: 'authorized' })
  })

  it('reports failed payments', async () => {
    mockFetch({ [`/payments/${paymentId}`]: payment({ status: 'failed', captured: false }) })
    expect((await handleRequest(await verifyRequest(), makeEnv())).status).toBe(402)
  })

  it('rejects a bad signature without calling Razorpay', async () => {
    const fetchMock = mockFetch({})
    const res = await handleRequest(await verifyRequest({ razorpay_signature: 'f'.repeat(64) }), makeEnv())
    expect((await res.json()).error.code).toBe('PAYMENT_SIGNATURE_INVALID')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a callback for a different order than the signed context', async () => {
    const res = await handleRequest(await verifyRequest({ razorpay_order_id: 'order_OTHER' }), makeEnv())
    expect((await res.json()).error.code).toBe('ORDER_CONTEXT_INVALID')
  })

  it('rejects a payment whose amount differs from the order', async () => {
    mockFetch({ [`/payments/${paymentId}`]: payment({ status: 'captured', captured: true, amount: 100 }) })
    const res = await handleRequest(await verifyRequest(), makeEnv())
    expect((await res.json()).error.code).toBe('PAYMENT_SIGNATURE_INVALID')
  })
})

describe('POST /api/webhook/razorpay', () => {
  const event = {
    event: 'payment.captured',
    payload: {
      payment: {
        entity: { id: 'pay_W1', order_id: 'order_W1', amount: 500, currency: 'USD', status: 'captured', email: 'payer@example.com', contact: '+15555550100' },
      },
    },
  }

  async function webhook(body: string, signature?: string, env = makeEnv()) {
    const sig = signature ?? (await signHmacHex(body, WEBHOOK_SECRET))
    return handleRequest(
      new Request(`${ORIGIN}/api/webhook/razorpay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': sig, 'X-Razorpay-Event-Id': 'evt_1' },
        body,
      }),
      env,
    )
  }

  it('accepts a signed event and logs it without payer details', async () => {
    const res = await webhook(JSON.stringify(event))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ received: true, tracked: true })
    const line = JSON.parse(logs.at(-1) ?? '{}')
    expect(line).toMatchObject({ scope: 'razorpay-donations', action: 'webhook_received', eventType: 'payment.captured', paymentId: 'pay_W1', orderId: 'order_W1', amount: 500 })
    expect(logs.join('\n')).not.toMatch(/payer@example\.com|5555550100/)
  })

  it('verifies the raw bytes, not re-serialised JSON', async () => {
    const raw = JSON.stringify(event, null, 2)
    const sigOfCompact = await signHmacHex(JSON.stringify(event), WEBHOOK_SECRET)
    expect((await webhook(raw, sigOfCompact)).status).toBe(400)
    expect((await webhook(raw)).status).toBe(200)
  })

  it('rejects unsigned or wrongly signed events', async () => {
    expect((await webhook(JSON.stringify(event), 'not-a-signature')).status).toBe(400)
    expect((await webhook(JSON.stringify(event), await signHmacHex(JSON.stringify(event), KEY_SECRET))).status).toBe(400)
  })

  it('acknowledges but does not track other events', async () => {
    const res = await webhook(JSON.stringify({ event: 'refund.created', payload: {} }))
    expect(await res.json()).toEqual({ received: true, tracked: false })
  })

  it('fails closed without a webhook secret and rejects oversized bodies', async () => {
    expect((await webhook('{}', undefined, makeEnv({ RAZORPAY_WEBHOOK_SECRET: undefined }))).status).toBe(503)
    expect((await webhook('x'.repeat(MAX_WEBHOOK_BYTES + 1))).status).toBe(400)
  })
})
