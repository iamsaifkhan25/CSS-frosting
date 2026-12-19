import { SITE } from './site'

export interface FeedbackInput {
  name: string
  email: string
  message: string
  pageSource: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateFeedback({ name, email, message }: FeedbackInput): string | null {
  if (!name.trim() || !email.trim() || !message.trim()) return 'Name, email and message are all required.'
  if (!EMAIL_RE.test(email.trim())) return 'Please enter a valid email address.'
  if (message.length > 5000) return 'Please keep your message under 5,000 characters.'
  return null
}

/**
 * Sends a message straight from the browser to FormSubmit's AJAX endpoint, so the
 * site needs no backend of its own.
 */
export async function sendFeedback(input: FeedbackInput): Promise<void> {
  const problem = validateFeedback(input)
  if (problem) throw new Error(problem)

  const res = await fetch(`https://formsubmit.co/ajax/${SITE.contactEmail}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      name: input.name.trim(),
      email: input.email.trim(),
      message: input.message.trim(),
      _subject: `[CSS Frosting] Message from ${input.name.trim()}`,
      _template: 'box',
      source: input.pageSource,
    }),
  })
  let data: { success?: string | boolean; message?: string } = {}
  try {
    data = await res.json()
  } catch {
    // non-JSON response; handled below
  }
  if (!res.ok || data.success === 'false' || data.success === false) {
    throw new Error(data.message || 'The message could not be sent. Please email me directly instead.')
  }
}
