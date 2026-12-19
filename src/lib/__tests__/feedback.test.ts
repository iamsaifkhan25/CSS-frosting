import { describe, expect, it } from 'vitest'
import { validateFeedback } from '../feedback'

const base = { name: 'Ada', email: 'ada@example.com', message: 'Hello', pageSource: 'test' }

describe('validateFeedback', () => {
  it('accepts a complete message', () => {
    expect(validateFeedback(base)).toBeNull()
  })
  it('rejects missing fields, bad emails and very long messages', () => {
    expect(validateFeedback({ ...base, name: '  ' })).toMatch(/required/)
    expect(validateFeedback({ ...base, email: 'nope' })).toMatch(/valid email/)
    expect(validateFeedback({ ...base, message: 'x'.repeat(5001) })).toMatch(/5,000/)
  })
})
