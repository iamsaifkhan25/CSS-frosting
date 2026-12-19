import { describe, expect, it } from 'vitest'
import { analyzeGlass, encodeParams, toCss } from '../glass'
import { findPreset, isTemplateId, PRESETS, TEMPLATES } from '../presets'

describe('presets', () => {
  it('have unique ids and valid templates', () => {
    const ids = PRESETS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const p of PRESETS) expect(isTemplateId(p.template)).toBe(true)
  })

  it('produce distinct CSS (regression: three free presets used to be identical)', () => {
    const css = PRESETS.map((p) => encodeParams(p.params))
    expect(new Set(css).size).toBe(css.length)
  })

  it('all read as glassmorphism in the analyzer', () => {
    for (const p of PRESETS) {
      expect(analyzeGlass(toCss(p.params), 'css').score, p.id).toBeGreaterThanOrEqual(85)
    }
  })

  it('resolve old paid-version ids', () => {
    expect(findPreset('glass-premium-card')?.id).toBe('elite-card')
    expect(findPreset('credit-card')?.id).toBe('frosted-card')
    expect(findPreset('nope')).toBeUndefined()
  })

  it('every template has at least one preset', () => {
    for (const t of TEMPLATES) expect(PRESETS.some((p) => p.template === t.id), t.id).toBe(true)
  })
})
