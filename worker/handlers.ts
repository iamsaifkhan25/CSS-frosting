/* The four donation endpoints. See docs/RAZORPAY_DONATIONS.md for the flow. */

import {
  MAX_WEBHOOK_BYTES,
  MIN_DONATION_CENTS,
  PAYMENT_CURRENCY,
  createOrderContext,
  errorResponse,
  fetchRazorpayJson,
  getMaxDonationCents,
  isAllowedOrigin,
  isRazorpayOrderId,
  isRazorpayPaymentId,
  isValidDonationAmount,
  jsonResponse,
  logPaymentEvent,
  readJsonRequest,
  readRequestBytes,
  verifyHmacHex,
  verifyOrderContext,
  type Env,
  type ProviderResult,
} from './razorpay'
import { verifyTurnstileToken } from './turnstile'

function providerError(provider: ProviderResult): Response {
  return errorResponse(provider.configurationError || provider.authenticationError ? 'PAYMENT_CONFIGURATION_ERROR' : 'PAYMENT_PROVIDER_ERROR')
}

export function paymentsConfigured(env: Env): boolean {
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY)
}

/* GET /api/public-config: non-secret values the support page needs. */
export function handlePublicConfig(env: Env): Response {
  return jsonResponse({
    paymentsEnabled: paymentsConfigured(env),
    turnstileSiteKey: env.TURNSTILE_SITE_KEY || null,
    currency: PAYMENT_CURRENCY,
    minAmount: MIN_DONATION_CENTS,
    maxAmount: getMaxDonationCents(env),
  })
}

/* POST /api/create-order: Turnstile, then a server-priced USD order. */
export async function handleCreateOrder(request: Request, env: Env): Promise<Response> {
  try {
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.TURNSTILE_SECRET_KEY) {
      logPaymentEvent('error', { action: 'create_order', result: 'configuration_error' })
      return errorResponse('PAYMENT_CONFIGURATION_ERROR')
    }
    if (!isAllowedOrigin(request, env)) return errorResponse('ORIGIN_NOT_ALLOWED')

    const parsed = await readJsonRequest(request)
    if (!parsed.ok) return parsed.response

    const { amount, turnstileToken } = parsed.value
    const maxAmount = getMaxDonationCents(env)
    if (!isValidDonationAmount(amount, maxAmount)) {
      return errorResponse('INVALID_AMOUNT', { minimum: MIN_DONATION_CENTS, maximum: maxAmount, currency: PAYMENT_CURRENCY })
    }
    if (!turnstileToken || typeof turnstileToken !== 'string') return errorResponse('TURNSTILE_REQUIRED')

    const remoteIp = request.headers.get('CF-Connecting-IP') || undefined
    const turnstile = await verifyTurnstileToken(turnstileToken, env.TURNSTILE_SECRET_KEY, remoteIp)
    if (!turnstile.success) return errorResponse('TURNSTILE_FAILED')

    const provider = await fetchRazorpayJson(env, '/orders', {
      method: 'POST',
      body: {
        amount,
        currency: PAYMENT_CURRENCY,
        receipt: `don_${crypto.randomUUID().replace(/-/g, '').slice(0, 32)}`,
        notes: { source: 'cssfrosting_donation' },
      },
    })
    if (!provider.ok || !provider.data) {
      logPaymentEvent('error', { action: 'create_order', result: 'provider_error', providerStatus: provider.status || null })
      return providerError(provider)
    }

    const order = provider.data
    if (!isRazorpayOrderId(order.id) || order.amount !== amount || order.currency !== PAYMENT_CURRENCY) {
      logPaymentEvent('error', { action: 'create_order', result: 'invalid_provider_response', providerStatus: provider.status })
      return errorResponse('PAYMENT_PROVIDER_ERROR')
    }

    const orderContext = await createOrderContext({ orderId: order.id, amount, currency: PAYMENT_CURRENCY }, env.RAZORPAY_KEY_SECRET)
    logPaymentEvent('log', { action: 'order_created', orderId: order.id, amount, currency: PAYMENT_CURRENCY })

    return jsonResponse({ orderId: order.id, amount, currency: PAYMENT_CURRENCY, keyId: env.RAZORPAY_KEY_ID, orderContext })
  } catch {
    logPaymentEvent('error', { action: 'create_order', result: 'unhandled_error' })
    return errorResponse('UNKNOWN_ERROR')
  }
}

/* POST /api/verify-payment: checks Checkout's signature, then asks Razorpay
   for the payment's real state. The browser callback alone proves nothing. */
export async function handleVerifyPayment(request: Request, env: Env): Promise<Response> {
  try {
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      logPaymentEvent('error', { action: 'verify_payment', result: 'configuration_error' })
      return errorResponse('PAYMENT_CONFIGURATION_ERROR')
    }
    if (!isAllowedOrigin(request, env)) return errorResponse('ORIGIN_NOT_ALLOWED')

    const parsed = await readJsonRequest(request)
    if (!parsed.ok) return parsed.response

    const {
      razorpay_payment_id: paymentId,
      razorpay_order_id: callbackOrderId,
      razorpay_signature: signature,
      orderContext,
    } = parsed.value
    if (!isRazorpayPaymentId(paymentId) || !isRazorpayOrderId(callbackOrderId) || typeof signature !== 'string') {
      return errorResponse('INVALID_REQUEST')
    }

    const ctx = await verifyOrderContext(orderContext, env.RAZORPAY_KEY_SECRET)
    if (!ctx.valid || callbackOrderId !== ctx.payload.orderId) return errorResponse('ORDER_CONTEXT_INVALID')
    const { orderId, amount } = ctx.payload

    if (!(await verifyHmacHex(`${orderId}|${paymentId}`, signature, env.RAZORPAY_KEY_SECRET))) {
      logPaymentEvent('error', { action: 'verify_payment', result: 'signature_invalid', orderId, paymentId })
      return errorResponse('PAYMENT_SIGNATURE_INVALID')
    }

    const provider = await fetchRazorpayJson(env, `/payments/${encodeURIComponent(paymentId)}`)
    if (!provider.ok || !provider.data) {
      logPaymentEvent('error', { action: 'verify_payment', result: 'provider_error', orderId, paymentId, providerStatus: provider.status || null })
      return providerError(provider)
    }

    const payment = provider.data
    const matches =
      payment.id === paymentId && payment.order_id === orderId && payment.amount === amount && payment.currency === PAYMENT_CURRENCY
    if (!matches) {
      logPaymentEvent('error', { action: 'verify_payment', result: 'provider_details_mismatch', orderId, paymentId })
      return errorResponse('PAYMENT_SIGNATURE_INVALID')
    }

    const summary = { verified: true, orderId, paymentId, amount, currency: PAYMENT_CURRENCY }
    if (payment.status === 'captured' && payment.captured === true) {
      logPaymentEvent('log', { action: 'payment_confirmed', orderId, paymentId, amount, currency: PAYMENT_CURRENCY, status: 'captured' })
      return jsonResponse({ ...summary, confirmed: true, status: 'captured' })
    }
    if (payment.status === 'authorized') {
      logPaymentEvent('log', { action: 'payment_pending_capture', orderId, paymentId, amount, currency: PAYMENT_CURRENCY, status: 'authorized' })
      return jsonResponse({ ...summary, confirmed: false, status: 'authorized' }, 202)
    }
    if (payment.status === 'failed') return errorResponse('PAYMENT_FAILED')
    return errorResponse('PAYMENT_NOT_CONFIRMED', { providerStatus: typeof payment.status === 'string' ? payment.status : 'unknown' })
  } catch {
    logPaymentEvent('error', { action: 'verify_payment', result: 'unhandled_error' })
    return errorResponse('UNKNOWN_ERROR')
  }
}

const TRACKED_EVENTS = new Set(['payment.authorized', 'payment.captured', 'payment.failed', 'order.paid'])

type Entity = Record<string, unknown>
function getEntity(payload: unknown, name: string): Entity | null {
  const entity = (payload as Record<string, { entity?: unknown }> | null)?.[name]?.entity
  return entity && typeof entity === 'object' ? (entity as Entity) : null
}
const str = (v: unknown) => (typeof v === 'string' ? v : null)
const int = (v: unknown) => (Number.isSafeInteger(v) ? (v as number) : null)

/* POST /api/webhook/razorpay: verifies the raw bytes before parsing, then
   writes one structured, non-PII log line. No side effects, so duplicate or
   out-of-order deliveries are harmless. */
export async function handleWebhook(request: Request, env: Env): Promise<Response> {
  try {
    if (!env.RAZORPAY_WEBHOOK_SECRET) {
      logPaymentEvent('error', { action: 'webhook', result: 'configuration_error' })
      return errorResponse('PAYMENT_CONFIGURATION_ERROR')
    }

    const body = await readRequestBytes(request, MAX_WEBHOOK_BYTES)
    if (!body.ok) return errorResponse('INVALID_REQUEST')

    const valid = await verifyHmacHex(body.bytes, request.headers.get('X-Razorpay-Signature'), env.RAZORPAY_WEBHOOK_SECRET)
    if (!valid) {
      logPaymentEvent('error', { action: 'webhook', result: 'signature_invalid' })
      return errorResponse('PAYMENT_SIGNATURE_INVALID')
    }

    let event: unknown
    try {
      event = JSON.parse(new TextDecoder().decode(body.bytes))
    } catch {
      return errorResponse('INVALID_REQUEST')
    }
    if (!event || typeof event !== 'object' || Array.isArray(event)) return errorResponse('INVALID_REQUEST')

    const { event: type, payload } = event as { event?: unknown; payload?: unknown }
    const eventType = str(type) ?? 'unknown'
    const eventId = request.headers.get('X-Razorpay-Event-Id') || null

    if (!TRACKED_EVENTS.has(eventType)) {
      logPaymentEvent('log', { action: 'webhook_ignored', eventId, eventType })
      return jsonResponse({ received: true, tracked: false })
    }

    const payment = getEntity(payload, 'payment')
    const order = getEntity(payload, 'order')
    logPaymentEvent(eventType === 'payment.failed' ? 'error' : 'log', {
      action: 'webhook_received',
      eventId,
      eventType,
      paymentId: str(payment?.id),
      orderId: str(payment?.order_id) ?? str(order?.id),
      amount: int(payment?.amount) ?? int(order?.amount),
      currency: str(payment?.currency) ?? str(order?.currency),
      status: str(payment?.status) ?? str(order?.status),
    })
    return jsonResponse({ received: true, tracked: true })
  } catch {
    logPaymentEvent('error', { action: 'webhook', result: 'unhandled_error' })
    return errorResponse('UNKNOWN_ERROR')
  }
}
