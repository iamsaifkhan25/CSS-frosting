/* Cloudflare Turnstile server-side check. The widget completing in the
   browser is never trusted on its own; every order needs this to pass.
   Fails closed and never throws. */

const SITEVERIFY_ENDPOINT = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export interface TurnstileResult {
  success: boolean
  reason?: 'missing-token' | 'missing-secret' | 'siteverify-http-error' | 'network'
  errorCodes?: string[]
}

export async function verifyTurnstileToken(token: unknown, secretKey: string | undefined, remoteIp?: string): Promise<TurnstileResult> {
  if (!token || typeof token !== 'string') return { success: false, reason: 'missing-token' }
  if (!secretKey) return { success: false, reason: 'missing-secret' }

  try {
    const form = new URLSearchParams()
    form.append('secret', secretKey)
    form.append('response', token)
    if (remoteIp) form.append('remoteip', remoteIp)

    const res = await fetch(SITEVERIFY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    })
    if (!res.ok) return { success: false, reason: 'siteverify-http-error' }

    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] } | null
    return { success: data?.success === true, errorCodes: data?.['error-codes'] ?? [] }
  } catch {
    return { success: false, reason: 'network' }
  }
}
