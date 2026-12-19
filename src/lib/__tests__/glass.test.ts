import { describe, expect, it } from 'vitest'
import {
  alphaValues,
  analyzeGlass,
  contrastRatio,
  decodeParams,
  DEFAULT_PARAMS,
  encodeParams,
  estimateReadability,
  exportCode,
  hexToHsv,
  hexToRgb,
  hsvToHex,
  normalizeHex,
  parseColor,
  parseDeclarations,
  previewStyleFromCode,
  readabilityFromCode,
  tailwindToDeclarations,
  toCss,
  toCssVariables,
  toReactStyle,
  toStyled,
  toTailwind,
  type GlassParams,
} from '../glass'

const params = (over: Partial<GlassParams> = {}): GlassParams => ({ ...DEFAULT_PARAMS, ...over })

describe('colour helpers', () => {
  it('normalizes hex input', () => {
    expect(normalizeHex('#FFF')).toBe('#ffffff')
    expect(normalizeHex('a1b2c3')).toBe('#a1b2c3')
    expect(normalizeHex('#12')).toBeNull()
    expect(normalizeHex('zzzzzz')).toBeNull()
  })

  it('round-trips hex through HSV (integer HSV, so within one or two steps)', () => {
    for (const hex of ['#ffffff', '#000000', '#ff0000', '#22d3ee', '#7c3aed']) {
      const { h, s, v } = hexToHsv(hex)
      const back = hexToRgb(hsvToHex(h, s, v))
      const orig = hexToRgb(hex)
      for (const k of ['r', 'g', 'b'] as const) expect(Math.abs(back[k] - orig[k])).toBeLessThanOrEqual(2)
    }
  })

  it('computes WCAG contrast ratios', () => {
    expect(contrastRatio({ r: 255, g: 255, b: 255 }, { r: 0, g: 0, b: 0 })).toBeCloseTo(21, 5)
    expect(contrastRatio({ r: 119, g: 119, b: 119 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(4.48, 2)
  })
})

describe('alphaValues', () => {
  it.each([
    ['rgba(255, 255, 255, 0.1)', [0.1]],
    ['rgb(255 255 255 / 10%)', [0.1]],
    ['hsl(220 50% 50% / .25)', [0.25]],
    ['#ffffff1a', [0x1a / 255]],
    ['#fff8', [0x88 / 255]],
    ['transparent', [0]],
    ['color-mix(in oklab, oklch(70% 0.1 200) 15%, transparent)', [0.15]],
    ['#121212', []],
    ['rgb(10, 10, 10)', [1]],
  ])('%s', (value, expected) => {
    const got = alphaValues(value)
    expect(got).toHaveLength(expected.length)
    got.forEach((a, i) => expect(a).toBeCloseTo(expected[i], 3))
  })
})

describe('parseColor', () => {
  it('parses the syntaxes the analyzer sees', () => {
    expect(parseColor('#ff000080')).toEqual({ rgb: { r: 255, g: 0, b: 0 }, alpha: 128 / 255 })
    expect(parseColor('rgb(0 128 255 / 50%)')).toEqual({ rgb: { r: 0, g: 128, b: 255 }, alpha: 0.5 })
    expect(parseColor('rgba(0, 0, 0, 0.3)')?.alpha).toBeCloseTo(0.3)
    expect(parseColor('white')).toEqual({ rgb: { r: 255, g: 255, b: 255 }, alpha: 1 })
    expect(parseColor('not-a-colour')).toBeNull()
  })

  it('converts OKLCH to sRGB', () => {
    // Tailwind v4 white and a mid cyan
    expect(parseColor('oklch(100% 0 0)')?.rgb).toEqual({ r: 255, g: 255, b: 255 })
    const cyan = parseColor('oklch(71.5% 0.143 215.221)')!.rgb
    expect(cyan.b).toBeGreaterThan(cyan.r)
    expect(cyan.g).toBeGreaterThan(cyan.r)
  })

  it('applies color-mix percentage to alpha', () => {
    expect(parseColor('color-mix(in oklab, #ffffff 20%, transparent)')?.alpha).toBeCloseTo(0.2)
  })
})

describe('parseDeclarations', () => {
  it('reads plain declarations and ignores comments', () => {
    const d = parseDeclarations('/* card */ background: rgba(0,0,0,.2); backdrop-filter: blur(8px);')
    expect(d).toEqual({ background: 'rgba(0,0,0,.2)', 'backdrop-filter': 'blur(8px)' })
  })

  it('reads a styled-components template and a CSS rule', () => {
    const styled = 'const P = styled.div`\n  border-radius: 12px;\n  box-shadow: 0 4px 8px rgba(0,0,0,.2);\n`;'
    expect(parseDeclarations(styled)).toMatchObject({ 'border-radius': '12px', 'box-shadow': '0 4px 8px rgba(0,0,0,.2)' })
    expect(parseDeclarations('.glass { color: red; }')).toEqual({ color: 'red' })
  })

  it('ignores nested rules (regression: styled export with grain scored 0)', () => {
    const d = parseDeclarations('const P = styled.div`\n  backdrop-filter: blur(8px);\n  &::before {\n    opacity: 0.1;\n  }\n  color: red;\n`')
    expect(d).toEqual({ 'backdrop-filter': 'blur(8px)', color: 'red' })
    const css = parseDeclarations('.a { color: red; } .a::before { opacity: 0.1; }')
    expect(css).toEqual({ color: 'red' })
  })

  it('keeps semicolons inside url() and data URIs intact', () => {
    const d = parseDeclarations('background-image: url("data:image/svg+xml;utf8,<svg/>"); color: red;')
    expect(d['background-image']).toContain('utf8')
    expect(d.color).toBe('red')
  })
})

describe('tailwindToDeclarations', () => {
  it('maps palette colours with opacity, blur, border, radius and shadow', () => {
    const d = tailwindToDeclarations('bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl shadow-lg')
    expect(d['background-color']).toMatch(/color-mix\(in oklab, #fff 10%, transparent\)/)
    expect(d['backdrop-filter']).toBe('blur(12px)')
    expect(d['border-width']).toBe('1px')
    expect(d['border-color']).toMatch(/20%/)
    expect(d['border-radius']).toBe('1rem')
    expect(d['box-shadow']).toBeTruthy()
  })

  it('understands arbitrary values', () => {
    const d = tailwindToDeclarations('bg-[rgba(255,255,255,0.12)] backdrop-blur-[18px] rounded-[20px] shadow-[0_8px_32px_0_rgba(0,0,0,0.3)]')
    expect(d['background-color']).toBe('rgba(255,255,255,0.12)')
    expect(d['backdrop-filter']).toBe('blur(18px)')
    expect(d['border-radius']).toBe('20px')
    expect(d['box-shadow']).toBe('0 8px 32px 0 rgba(0,0,0,0.3)')
  })

  it('ignores variants it cannot preview', () => {
    expect(tailwindToDeclarations('hover:bg-white/50 md:backdrop-blur-xl')).toEqual({})
  })
})

describe('analyzeGlass', () => {
  it('gives a full score to complete glass CSS', () => {
    const r = analyzeGlass(
      'background: rgba(255,255,255,.1); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border: 1px solid rgba(255,255,255,.2); box-shadow: 0 8px 32px rgba(0,0,0,.3);',
      'css',
    )
    expect(r.score).toBe(100)
    expect(r.rating).toBe('pure')
    expect(r.suggestions).toEqual([])
    expect(r.notes).toEqual([])
  })

  it('scores modern rgb() space syntax (regression: was "not translucent")', () => {
    const r = analyzeGlass('background: rgb(255 255 255 / 8%); backdrop-filter: blur(1rem);', 'css')
    expect(r.hasBackground).toBe(true)
    expect(r.hasBlur).toBe(true)
    expect(r.score).toBe(70)
  })

  it('rejects an opaque card', () => {
    const r = analyzeGlass('background-color: #121212; border: 1px solid #222; box-shadow: 0 4px 10px rgba(0,0,0,.5);', 'css')
    expect(r.hasBackground).toBe(false)
    expect(r.hasBlur).toBe(false)
    expect(r.hasBorder).toBe(false)
    expect(r.rating).toBe('none')
    expect(r.suggestions.length).toBeGreaterThanOrEqual(3)
  })

  it('adds non-scoring notes', () => {
    const r = analyzeGlass('background: rgba(255,255,255,.01); backdrop-filter: blur(80px);', 'css')
    expect(r.notes.join(' ')).toMatch(/webkit/i)
    expect(r.notes.join(' ')).toMatch(/80px/)
    expect(r.notes.join(' ')).toMatch(/invisible/)
  })

  it('treats blur(0) as no blur', () => {
    expect(analyzeGlass('backdrop-filter: blur(0px);', 'css').hasBlur).toBe(false)
  })
})

describe('exporters', () => {
  const p = params({ noise: 0 })

  it('CSS includes the -webkit- prefix and an @supports fallback', () => {
    const css = toCss(p)
    expect(css).toContain('-webkit-backdrop-filter: blur(16px)')
    expect(css).toContain('@supports not')
    expect(toCss(p, { fallback: false })).not.toContain('@supports')
  })

  it('exports noise as a ::before layer only when grain is on', () => {
    expect(toCss(p)).not.toContain('::before')
    const withNoise = toCss(params({ noise: 6 }))
    expect(withNoise).toContain('.glass::before')
    expect(withNoise).toContain('isolation: isolate')
    expect(toTailwind(params({ noise: 6 }))).toContain('before:bg-[url(')
  })

  it('omits saturate at 100% and the border at width 0', () => {
    const css = toCss(params({ saturate: 100, borderWidth: 0 }))
    expect(css).not.toContain('saturate(')
    expect(css).toMatch(/border: none|border: 0/)
  })

  it('React style matches the CSS values', () => {
    const s = toReactStyle(p)
    expect(s.backdropFilter).toBe('blur(16px) saturate(120%)')
    expect(s.WebkitBackdropFilter).toBe(s.backdropFilter)
    expect(s.borderRadius).toBe('16px')
  })

  it('CSS variables and styled-components carry the same blur', () => {
    expect(toCssVariables(p)).toContain('--glass-blur: 16px')
    expect(toStyled(p)).toContain('backdrop-filter: blur(16px) saturate(120%);')
  })

  it('dispatches by format', () => {
    expect(exportCode('css', p)).toBe(toCss(p))
    expect(exportCode('tailwind', p)).toBe(toTailwind(p))
  })
})

describe('round trip: exported code is recognised by the analyzer', () => {
  const cases: [string, GlassParams][] = [
    ['default', params()],
    ['gradient', params({ gradient: true, tint: '#22d3ee', opacity: 20 })],
    ['dark tint', params({ tint: '#0f172a', opacity: 40, blur: 24 })],
  ]
  it.each(cases)('%s', (_name, p) => {
    expect(analyzeGlass(toCss(p, { fallback: false }), 'css').score).toBe(100)
    expect(analyzeGlass(toStyled(p), 'styled').score).toBe(100)
    expect(analyzeGlass(toTailwind({ ...p, noise: 0 }), 'tailwind').score).toBe(100)
  })

  it('previews Tailwind output as inline style', () => {
    const style = previewStyleFromCode(toTailwind(params({ noise: 0 })), 'tailwind')
    expect(style.backdropFilter).toBe('blur(16px) saturate(120%)')
    expect(style.borderRadius).toBe('16px')
  })
})

describe('readability', () => {
  it('rates a light fill over a dark backdrop as readable white text', () => {
    const r = estimateReadability(params({ tint: '#ffffff', opacity: 15 }), 'aurora')
    expect(r.textColor).toBe('white')
    expect(['AA', 'AAA']).toContain(r.level)
  })

  it('flags a near-opaque white panel for white text', () => {
    const r = estimateReadability(params({ tint: '#ffffff', opacity: 90 }), 'aurora')
    expect(r.textColor).toBe('black')
  })

  it('estimates analyzer input, including Tailwind palette colours', () => {
    expect(readabilityFromCode('background: rgba(255,255,255,0.1);', 'css', 'ocean')?.level).toMatch(/AA/)
    expect(readabilityFromCode('bg-cyan-500/10 backdrop-blur-xl', 'tailwind', 'aurora')).not.toBeNull()
    expect(readabilityFromCode('backdrop-filter: blur(4px);', 'css', 'aurora')).toBeNull()
  })
})

describe('share-link codec', () => {
  it('round-trips parameters and extra keys', () => {
    const p = params({ tint: '#7c3aed', opacity: 33, gradient: true, blur: 21, noise: 7 })
    const hash = encodeParams(p, { t: 'card' })
    expect(hash).toContain('t=card')
    expect(decodeParams(hash)).toEqual(p)
  })

  it('clamps out-of-range values and ignores junk', () => {
    const p = decodeParams('b=999&o=-5&c=nothex&r=abc&zz=1')
    expect(p.blur).toBe(40)
    expect(p.opacity).toBe(0)
    expect(p.tint).toBe(DEFAULT_PARAMS.tint)
    expect(p.radius).toBe(DEFAULT_PARAMS.radius)
  })

  it('accepts a leading #', () => {
    expect(decodeParams('#b=10').blur).toBe(10)
  })
})
