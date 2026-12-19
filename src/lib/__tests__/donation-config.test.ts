import { describe, expect, it } from 'vitest'
import { formatUsd, parseDollarsToCents } from '../donation-config'

describe('parseDollarsToCents', () => {
  it('parses whole and two-decimal amounts', () => {
    expect(parseDollarsToCents('5')).toBe(500)
    expect(parseDollarsToCents(' 12.5 ')).toBe(1250)
    expect(parseDollarsToCents('0.29')).toBe(29)
    expect(parseDollarsToCents('19.99')).toBe(1999)
  })

  it('rejects anything else', () => {
    for (const bad of ['', 'abc', '1.234', '-5', '1e3', '$5', '5,00', '12345678']) {
      expect(parseDollarsToCents(bad)).toBeNull()
    }
  })

  it('formats cents as dollars', () => {
    expect(formatUsd(1500)).toBe('15.00')
    expect(formatUsd(100000)).toBe('1,000.00')
  })
})
