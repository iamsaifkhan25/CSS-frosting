// Shared by the browser donation form and the Worker's payment API, so the
// two sides can never disagree on currency or limits.

/** Donations are server-locked to USD (needs international payments enabled in Razorpay). */
export const PAYMENT_CURRENCY = 'USD'
/** $1.00, in cents. */
export const MIN_DONATION_CENTS = 100
/** $1,000.00, in cents. Can be lowered with RAZORPAY_MAX_DONATION_CENTS. */
export const DEFAULT_MAX_DONATION_CENTS = 100_000

/** Preset amounts on the support page, in whole dollars. */
export const DONATION_TIERS = [
  { id: 'coffee', label: 'A coffee', dollars: 5 },
  { id: 'lunch', label: 'Coffee + snack', dollars: 10 },
  { id: 'feast', label: 'A proper lunch', dollars: 25 },
] as const

export const MAX_SUPPORT_MESSAGE_LENGTH = 2000

/** Parses "12" or "12.50" into cents; returns null for anything else. */
export function parseDollarsToCents(raw: string): number | null {
  const value = raw.trim()
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(value)) return null
  const cents = Math.round(Number(value) * 100)
  return Number.isSafeInteger(cents) ? cents : null
}

export function formatUsd(cents: number): string {
  return (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
