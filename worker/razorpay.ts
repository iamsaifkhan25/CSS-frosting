/* ==========================================================================
   Razorpay donations: shared server utilities (ported from Open Study Deck).

   There is no payment database. Razorpay is the durable ledger, and an
   expiring HMAC-signed "order context" lets /api/verify-payment recover the
   exact server-created order details without trusting browser state.

   Never log secrets, signatures, Turnstile tokens, or Razorpay payloads that
   may contain payer data. Logs carry only provider IDs, amount, currency,
   status and event ID.
   ========================================================================== */

import { DEFAULT_MAX_DONATION_CENTS, MIN_DONATION_CENTS, PAYMENT_CURRENCY } from '../src/lib/donation-config'

export { PAYMENT_CURRENCY, MIN_DONATION_CENTS }

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
  RAZORPAY_KEY_ID?: string
  RAZORPAY_KEY_SECRET?: string
  RAZORPAY_WEBHOOK_SECRET?: string
  RAZORPAY_MAX_DONATION_CENTS?: string
  TURNSTILE_SITE_KEY?: string
  TURNSTILE_SECRET_KEY?: string
  ALLOWED_ORIGINS?: string
  PAYMENT_ALLOWED_ORIGINS?: string
}

export const MAX_PAYMENT_JSON_BYTES = 8 * 1024
export const MAX_WEBHOOK_BYTES = 256 * 1024
export const ORDER_CONTEXT_TTL_SECONDS = 2 * 60 * 60

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1'
const RAZORPAY_TIMEOUT_MS = 10_000
const ORDER_CONTEXT_DOMAIN = 'cssfrosting:razorpay-order-context:v1'
const encoder = new TextEncoder()
const decoder = new TextDecoder()

export const PAYMENT_JSON_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
}

const PAYMENT_ERRORS = {
  INVALID_REQUEST: { status: 400, message: 'The payment request is invalid.' },
  INVALID_AMOUNT: { status: 400, message: 'Enter a donation amount within the allowed range.' },
  ORIGIN_NOT_ALLOWED: { status: 403, message: 'This payment request is not allowed.' },
  TURNSTILE_REQUIRED: { status: 400, message: 'Please complete the verification challenge and try again.' },
  TURNSTILE_FAILED: { status: 403, message: 'Verification failed. Please retry the challenge.' },
  ORDER_CONTEXT_INVALID: { status: 400, message: 'The payment session is invalid or has expired. Please start again.' },
  PAYMENT_SIGNATURE_INVALID: { status: 400, message: 'The payment could not be authenticated.' },
  PAYMENT_NOT_CONFIRMED: { status: 409, message: 'The payment has not been confirmed yet.' },
  PAYMENT_FAILED: { status: 402, message: 'Razorpay reported that the payment failed.' },
  PAYMENT_CONFIGURATION_ERROR: { status: 503, message: 'Payments are temporarily unavailable.' },
  PAYMENT_PROVIDER_ERROR: { status: 502, message: 'Razorpay could not be reached. Please try again.' },
  METHOD_NOT_ALLOWED: { status: 405, message: 'Method not allowed.' },
  NOT_FOUND: { status: 404, message: 'Not found.' },
  UNKNOWN_ERROR: { status: 500, message: 'Payment processing failed. Please try again.' },
} as const

export type PaymentErrorCode = keyof typeof PAYMENT_ERRORS

export function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...PAYMENT_JSON_HEADERS, ...extraHeaders } })
}

export function errorResponse(code: PaymentErrorCode, extra: Record<string, unknown> = {}, allow?: string): Response {
  const def = PAYMENT_ERRORS[code] ?? PAYMENT_ERRORS.UNKNOWN_ERROR
  return jsonResponse({ error: { code, message: def.message, ...extra } }, def.status, allow ? { Allow: allow } : {})
}

export function logPaymentEvent(level: 'log' | 'error', details: Record<string, unknown>): void {
  console[level](JSON.stringify({ scope: 'razorpay-donations', ...details }))
}

export function getMaxDonationCents(env: Env): number {
  const configured = Number(env.RAZORPAY_MAX_DONATION_CENTS)
  return Number.isSafeInteger(configured) && configured >= MIN_DONATION_CENTS ? configured : DEFAULT_MAX_DONATION_CENTS
}

export function isValidDonationAmount(amount: unknown, max: number): amount is number {
  return typeof amount === 'number' && Number.isSafeInteger(amount) && amount >= MIN_DONATION_CENTS && amount <= max
}

/** Browser requests must come from an allowed origin (defaults to the request's own origin). */
export function isAllowedOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get('Origin')
  if (!origin) return false
  const configured = String(env.PAYMENT_ALLOWED_ORIGINS || env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
  if (configured.length > 0) return configured.includes(origin)
  try {
    return new URL(request.url).origin === origin
  } catch {
    return false
  }
}

/** Reads the body as raw bytes with a hard size limit (checked while streaming). */
export async function readRequestBytes(request: Request, maxBytes: number): Promise<{ ok: true; bytes: Uint8Array } | { ok: false }> {
  const declared = request.headers.get('Content-Length')
  if (declared !== null) {
    const n = Number(declared)
    if (!Number.isSafeInteger(n) || n < 0 || n > maxBytes) return { ok: false }
  }
  if (!request.body) return { ok: true, bytes: new Uint8Array() }

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel()
        return { ok: false }
      }
      chunks.push(value)
    }
  } catch {
    return { ok: false }
  }
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const c of chunks) {
    bytes.set(c, offset)
    offset += c.byteLength
  }
  return { ok: true, bytes }
}

export async function readJsonRequest(
  request: Request,
  maxBytes = MAX_PAYMENT_JSON_BYTES,
): Promise<{ ok: true; value: Record<string, unknown> } | { ok: false; response: Response }> {
  const type = request.headers.get('Content-Type') || ''
  if (!type.toLowerCase().startsWith('application/json')) return { ok: false, response: errorResponse('INVALID_REQUEST') }
  const body = await readRequestBytes(request, maxBytes)
  if (!body.ok) return { ok: false, response: errorResponse('INVALID_REQUEST') }
  try {
    const value: unknown = JSON.parse(decoder.decode(body.bytes))
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, response: errorResponse('INVALID_REQUEST') }
    return { ok: true, value: value as Record<string, unknown> }
  } catch {
    return { ok: false, response: errorResponse('INVALID_REQUEST') }
  }
}

/* --------------------------------- HMAC ---------------------------------- */

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function hexToBytes(value: unknown): Uint8Array | null {
  if (typeof value !== 'string' || !/^[a-f0-9]{64}$/i.test(value)) return null
  const out = new Uint8Array(32)
  for (let i = 0; i < 64; i += 2) out[i / 2] = parseInt(value.slice(i, i + 2), 16)
  return out
}

function importHmacKey(secret: string, usage: 'sign' | 'verify') {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [usage])
}

function toBytes(message: string | Uint8Array): Uint8Array {
  return typeof message === 'string' ? encoder.encode(message) : message
}

export async function signHmacHex(message: string | Uint8Array, secret: string): Promise<string> {
  const key = await importHmacKey(secret, 'sign')
  return bytesToHex(new Uint8Array(await crypto.subtle.sign('HMAC', key, toBytes(message) as BufferSource)))
}

/** Constant-time HMAC-SHA256 check (crypto.subtle.verify) of a hex signature. */
export async function verifyHmacHex(message: string | Uint8Array, signature: unknown, secret: string | undefined): Promise<boolean> {
  const sig = hexToBytes(signature)
  if (!sig || !secret) return false
  try {
    const key = await importHmacKey(secret, 'verify')
    return await crypto.subtle.verify('HMAC', key, sig as BufferSource, toBytes(message) as BufferSource)
  } catch {
    return false
  }
}

/* ----------------------------- Order context ----------------------------- */

function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function fromBase64Url(value: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4)
  try {
    return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0))
  } catch {
    return null
  }
}

export const isRazorpayOrderId = (v: unknown): v is string => typeof v === 'string' && /^order_[A-Za-z0-9]+$/.test(v)
export const isRazorpayPaymentId = (v: unknown): v is string => typeof v === 'string' && /^pay_[A-Za-z0-9]+$/.test(v)

export interface OrderContext {
  v: 1
  orderId: string
  amount: number
  currency: string
  iat: number
  exp: number
}

export async function createOrderContext(
  order: { orderId: string; amount: number; currency: string },
  secret: string,
  nowMs = Date.now(),
): Promise<string> {
  const iat = Math.floor(nowMs / 1000)
  const payload: OrderContext = { v: 1, ...order, iat, exp: iat + ORDER_CONTEXT_TTL_SECONDS }
  const encoded = toBase64Url(encoder.encode(JSON.stringify(payload)))
  const signature = await signHmacHex(`${ORDER_CONTEXT_DOMAIN}.${encoded}`, secret)
  return `${encoded}.${signature}`
}

export async function verifyOrderContext(
  token: unknown,
  secret: string,
  nowMs = Date.now(),
): Promise<{ valid: true; payload: OrderContext } | { valid: false }> {
  if (typeof token !== 'string' || token.length > 2048) return { valid: false }
  const parts = token.split('.')
  if (parts.length !== 2) return { valid: false }
  const [encoded, signature] = parts
  if (!(await verifyHmacHex(`${ORDER_CONTEXT_DOMAIN}.${encoded}`, signature, secret))) return { valid: false }
  const bytes = fromBase64Url(encoded)
  if (!bytes) return { valid: false }
  try {
    const p = JSON.parse(decoder.decode(bytes)) as OrderContext
    const now = Math.floor(nowMs / 1000)
    const ok =
      p?.v === 1 &&
      isRazorpayOrderId(p.orderId) &&
      Number.isSafeInteger(p.amount) &&
      p.amount >= MIN_DONATION_CENTS &&
      p.currency === PAYMENT_CURRENCY &&
      Number.isSafeInteger(p.iat) &&
      Number.isSafeInteger(p.exp) &&
      p.iat <= now + 300 &&
      p.exp >= now
    return ok ? { valid: true, payload: p } : { valid: false }
  } catch {
    return { valid: false }
  }
}

/* ------------------------------ Razorpay API ----------------------------- */

export interface ProviderResult {
  ok: boolean
  status: number
  data: Record<string, unknown> | null
  configurationError?: boolean
  authenticationError?: boolean
  networkError?: boolean
}

export async function fetchRazorpayJson(
  env: Env,
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<ProviderResult> {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return { ok: false, status: 0, data: null, configurationError: true }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), RAZORPAY_TIMEOUT_MS)
  try {
    const res = await fetch(`${RAZORPAY_API_BASE}${path}`, {
      method: options.method || 'GET',
      headers: {
        Authorization: `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    })
    let data: Record<string, unknown> | null = null
    try {
      data = (await res.json()) as Record<string, unknown>
    } catch {
      data = null
    }
    return { ok: res.ok, status: res.status, data, authenticationError: res.status === 401 || res.status === 403 }
  } catch {
    return { ok: false, status: 0, data: null, networkError: true }
  } finally {
    clearTimeout(timer)
  }
}
