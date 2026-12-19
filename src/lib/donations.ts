/* Browser side of the Razorpay donation flow (ported from Open Study Deck).

   A Checkout "success" callback is provisional. Only /api/verify-payment, which
   checks the signature and then asks Razorpay for the captured state, decides
   whether a payment is confirmed. */

import { MIN_DONATION_CENTS, PAYMENT_CURRENCY, formatUsd } from './donation-config'

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js'
const TURNSTILE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const REQUEST_TIMEOUT_MS = 12_000
const SCRIPT_TIMEOUT_MS = 15_000
const TURNSTILE_TIMEOUT_MS = 30_000
export const VERIFY_RETRY_DELAYS_MS = [0, 1500, 3000]

/* ------------------------------ Third-party ------------------------------ */

export interface RazorpaySuccess {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

interface RazorpayInstance {
  open(): void
  on(event: 'payment.failed', handler: (response: { error?: { reason?: string } }) => void): void
}

interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string
  reset(widgetId: string): void
  remove(widgetId: string): void
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance
    turnstile?: TurnstileApi
  }
}

export class PaymentFlowError extends Error {
  code: string
  details: Record<string, unknown> | null
  constructor(message: string, code = 'UNKNOWN_ERROR', details: Record<string, unknown> | null = null) {
    super(message)
    this.name = 'PaymentFlowError'
    this.code = code
    this.details = details
  }
}

const scriptPromises = new Map<string, Promise<boolean>>()

function loadScriptOnce(src: string, isReady: () => boolean): Promise<boolean> {
  if (isReady()) return Promise.resolve(true)
  const existing = scriptPromises.get(src)
  if (existing) return existing

  const promise = new Promise<boolean>((resolve) => {
    let script = Array.from(document.scripts).find((s) => s.src === src)
    if (!script) {
      script = document.createElement('script')
      script.src = src
      script.async = true
      document.body.appendChild(script)
    }
    let settled = false
    const finish = (ok: boolean) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      const loaded = ok && isReady()
      if (!loaded) {
        script?.remove()
        scriptPromises.delete(src)
      }
      resolve(loaded)
    }
    const timer = window.setTimeout(() => finish(false), SCRIPT_TIMEOUT_MS)
    script.addEventListener('load', () => finish(true), { once: true })
    script.addEventListener('error', () => finish(false), { once: true })
    if (isReady()) finish(true)
  })
  scriptPromises.set(src, promise)
  return promise
}

export const loadRazorpayCheckout = () => loadScriptOnce(RAZORPAY_SCRIPT_URL, () => Boolean(window.Razorpay))
const loadTurnstile = () => loadScriptOnce(TURNSTILE_SCRIPT_URL, () => Boolean(window.turnstile))

/* --------------------------------- API ----------------------------------- */

async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } catch {
    throw new PaymentFlowError('The payment service could not be reached.', 'NETWORK_ERROR')
  } finally {
    window.clearTimeout(timer)
  }
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    const data: unknown = await response.json()
    if (data && typeof data === 'object') return data as Record<string, unknown>
  } catch {
    // fall through
  }
  throw new PaymentFlowError('The payment service returned an invalid response.', 'INVALID_RESPONSE')
}

async function postJson(url: string, body: unknown): Promise<{ status: number; payload: Record<string, unknown> }> {
  const response = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const payload = await readJson(response)
  if (!response.ok) {
    const error = (payload.error ?? null) as { code?: string; message?: string } | null
    throw new PaymentFlowError(error?.message || 'The payment request failed.', error?.code || 'PAYMENT_REQUEST_FAILED', error)
  }
  return { status: response.status, payload }
}

export interface PublicConfig {
  paymentsEnabled: boolean
  turnstileSiteKey: string | null
  currency: string
  minAmount: number
  maxAmount: number
}

export async function getPublicConfig(): Promise<PublicConfig> {
  const response = await fetchWithTimeout('/api/public-config', { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new PaymentFlowError('Payments are temporarily unavailable.', 'PAYMENT_CONFIGURATION_ERROR')
  const data = await readJson(response)
  return {
    paymentsEnabled: data.paymentsEnabled === true,
    turnstileSiteKey: typeof data.turnstileSiteKey === 'string' && data.turnstileSiteKey ? data.turnstileSiteKey : null,
    currency: typeof data.currency === 'string' ? data.currency : PAYMENT_CURRENCY,
    minAmount: Number.isSafeInteger(data.minAmount) ? (data.minAmount as number) : MIN_DONATION_CENTS,
    maxAmount: Number.isSafeInteger(data.maxAmount) ? (data.maxAmount as number) : 100_000,
  }
}

export interface CreatedOrder {
  orderId: string
  amount: number
  currency: string
  keyId: string
  orderContext: string
}

export async function createOrder(amount: number, turnstileToken: string): Promise<CreatedOrder> {
  const { payload } = await postJson('/api/create-order', { amount, turnstileToken })
  const valid =
    typeof payload.orderId === 'string' &&
    typeof payload.orderContext === 'string' &&
    typeof payload.keyId === 'string' &&
    payload.amount === amount &&
    payload.currency === PAYMENT_CURRENCY
  if (!valid) throw new PaymentFlowError('The order response was invalid.', 'INVALID_RESPONSE')
  return payload as unknown as CreatedOrder
}

export interface VerifyResult {
  confirmed: boolean
  status: string
  paymentId?: string
}

/** Retries while Razorpay still reports "authorized" (auto-capture can lag a moment). */
export async function verifyWithRetry(
  callback: RazorpaySuccess,
  orderContext: string,
  delays: number[] = VERIFY_RETRY_DELAYS_MS,
): Promise<VerifyResult> {
  let last: Record<string, unknown> = {}
  for (const delay of delays) {
    if (delay > 0) await new Promise((r) => window.setTimeout(r, delay))
    const { status, payload } = await postJson('/api/verify-payment', { ...callback, orderContext })
    last = payload
    if (payload.confirmed === true) break
    if (status !== 202 || payload.status !== 'authorized') break
  }
  return {
    confirmed: last.confirmed === true,
    status: typeof last.status === 'string' ? last.status : 'unknown',
    paymentId: typeof last.paymentId === 'string' ? last.paymentId : undefined,
  }
}

/* ------------------------------- Turnstile ------------------------------- */

/** Renders an invisible-unless-needed Turnstile widget and hands out single-use tokens. */
export function createTurnstileController(container: HTMLElement, siteKey: string) {
  let widgetId: string | null = null
  let token: string | null = null
  let pending: { promise: Promise<string>; resolve: (t: string) => void; reject: (e: Error) => void; timer: number } | null = null

  const settle = (error: Error | null, next?: string) => {
    if (!pending) return
    const current = pending
    pending = null
    window.clearTimeout(current.timer)
    if (error) current.reject(error)
    else current.resolve(next as string)
  }

  async function getToken(): Promise<string> {
    if (token) return token
    if (pending) return pending.promise

    const loaded = await loadTurnstile()
    if (!loaded || !window.turnstile) throw new PaymentFlowError('The security check could not load.', 'TURNSTILE_LOAD_FAILED')
    if (pending) return (pending as { promise: Promise<string> }).promise

    let resolve!: (t: string) => void
    let reject!: (e: Error) => void
    const promise = new Promise<string>((res, rej) => {
      resolve = res
      reject = rej
    })
    // Keep a prewarm call from surfacing as an unhandled rejection.
    promise.catch(() => {})
    pending = {
      promise,
      resolve,
      reject,
      timer: window.setTimeout(() => {
        token = null
        settle(new PaymentFlowError('The security check timed out.', 'TURNSTILE_TIMEOUT'))
      }, TURNSTILE_TIMEOUT_MS),
    }

    try {
      if (widgetId === null) {
        widgetId = window.turnstile.render(container, {
          sitekey: siteKey,
          theme: 'dark',
          size: 'flexible',
          appearance: 'interaction-only',
          callback: (next: string) => {
            token = next
            settle(null, next)
          },
          'expired-callback': () => {
            token = null
          },
          'error-callback': () => {
            token = null
            settle(new PaymentFlowError('The security check failed.', 'TURNSTILE_FAILED'))
          },
        })
      } else {
        window.turnstile.reset(widgetId)
      }
    } catch {
      token = null
      settle(new PaymentFlowError('The security check failed to start.', 'TURNSTILE_FAILED'))
    }
    return promise
  }

  /** Tokens are single-use: reset after every order attempt. */
  function reset() {
    token = null
    settle(new PaymentFlowError('The security check was reset.', 'TURNSTILE_RESET'))
    if (window.turnstile && widgetId !== null) {
      try {
        window.turnstile.reset(widgetId)
      } catch {
        // The next submission retries.
      }
    }
  }

  function destroy() {
    settle(new PaymentFlowError('The security check was removed.', 'TURNSTILE_RESET'))
    if (window.turnstile && widgetId !== null) {
      try {
        window.turnstile.remove(widgetId)
      } catch {
        // ignore
      }
    }
    widgetId = null
    token = null
  }

  return { getToken, reset, destroy }
}

/* -------------------------------- Messages ------------------------------- */

export function userMessageForError(error: unknown): string {
  const e = error instanceof PaymentFlowError ? error : null
  switch (e?.code) {
    case 'INVALID_AMOUNT': {
      const max = e.details?.maximum
      return Number.isSafeInteger(max) ? `Enter an amount between $1.00 and $${formatUsd(max as number)}.` : e.message
    }
    case 'TURNSTILE_REQUIRED':
    case 'TURNSTILE_FAILED':
    case 'TURNSTILE_TIMEOUT':
    case 'TURNSTILE_LOAD_FAILED':
      return 'The security check did not pass. Please try again.'
    case 'PAYMENT_CONFIGURATION_ERROR':
      return 'Payments are temporarily unavailable. Please try again later.'
    case 'PAYMENT_PROVIDER_ERROR':
    case 'NETWORK_ERROR':
      return 'Razorpay could not be reached. Please try again shortly.'
    case 'RAZORPAY_LOAD_FAILED':
      return 'Razorpay Checkout could not load. A content blocker may be stopping it.'
    case 'ORDER_CONTEXT_INVALID':
      return 'This payment session expired. Please start again.'
    case 'PAYMENT_SIGNATURE_INVALID':
      return 'The payment could not be authenticated. Please check your Razorpay receipt before trying again.'
    case 'PAYMENT_FAILED':
      return 'Razorpay reported that the payment failed. You have not been charged.'
    case 'ORIGIN_NOT_ALLOWED':
      return 'Payments can only be made from cssfrosting.com.'
    default:
      return 'The payment could not be completed. Please try again.'
  }
}
