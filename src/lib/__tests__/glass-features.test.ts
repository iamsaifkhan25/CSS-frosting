import { describe, expect, it } from 'vitest'
import {
  backdropAverage,
  decodeBackdrop,
  decodeParams,
  DEFAULT_PARAMS,
  encodeBackdrop,
  encodeParams,
  estimateReadability,
  EXPORT_FORMATS,
  exportCode,
  hexToRgb,
  paramsFromCode,
  refractionScale,
  refractionSetup,
  sanitizeName,
  toCss,
  toScss,
  toTailwind,
  toTailwindUtility,
  toTokens,
  type GlassParams,
} from '../glass'

const params = (over: Partial<GlassParams> = {}): GlassParams => ({ ...DEFAULT_PARAMS, ...over })

describe('sanitizeName', () => {
  it.each([
    [undefined, 'glass'],
    ['', 'glass'],
    ['  .My Card!  ', 'my-card'],
    ['#hero_panel', 'hero_panel'],
    ['42up', 'g-42up'],
    ['---', 'glass'],
  ])('%s → %s', (input, expected) => {
    expect(sanitizeName(input)).toBe(expected)
  })
})

describe('named exports', () => {
  it('uses the given name in CSS, SCSS, @utility and tokens', () => {
    expect(toCss(params(), { name: 'Hero Card' })).toMatch(/^\.hero-card \{/)
    const scss = toScss(params(), { name: 'panel' })
    expect(scss).toContain('@mixin panel {')
    expect(scss).toContain('@include panel;')
    expect(toTailwindUtility(params(), { name: 'frost' })).toContain('@utility frost {')
    expect(Object.keys(JSON.parse(toTokens(params(), { name: 'frost' })))).toEqual(['frost'])
  })

  it('leaves out the @supports fallback when asked', () => {
    expect(toCss(params(), { fallback: false })).not.toContain('@supports')
    expect(toScss(params(), { fallback: false })).not.toContain('@supports')
  })

  it('produces output for every listed format', () => {
    for (const f of EXPORT_FORMATS) {
      expect(exportCode(f.id, params()).length, f.id).toBeGreaterThan(20)
    }
  })

  it('emits valid design-token JSON', () => {
    const tokens = JSON.parse(toTokens(params({ blur: 24, radius: 12 })))
    expect(tokens.glass.blur).toEqual({ $type: 'dimension', $value: '24px' })
    expect(tokens.glass.radius.$value).toBe('12px')
  })
})

describe('richer glass', () => {
  it('fades between two colours at the chosen angle', () => {
    const css = toCss(params({ gradient: true, tint: '#ffffff', tint2: '#22d3ee', gradientAngle: 90 }))
    expect(css).toMatch(/linear-gradient\(90deg, rgba\(255, 255, 255, [\d.]+\) 0%, rgba\(34, 211, 238, [\d.]+\) 100%\)/)
  })

  it('adds an inset highlight to the shadow', () => {
    expect(toCss(params({ highlight: 40 }))).toMatch(/inset 0 1px 0 0 rgba\(255, 255, 255, 0\.4\)/)
    expect(toCss(params({ highlight: 0 }))).not.toMatch(/box-shadow:[^;]*inset/)
  })

  it('draws a gradient rim as an ::after layer instead of a border', () => {
    const css = toCss(params({ borderGradient: true, borderWidth: 2 }))
    expect(css).toContain('.glass::after')
    expect(css).toContain('mask-composite: exclude')
    expect(css).toContain('padding: 2px')
    expect(css).toMatch(/border: none/)
    expect(toTailwind(params({ borderGradient: true }))).toContain('after:')
  })

  it('gates liquid refraction behind a class and ships the SVG filter', () => {
    expect(toCss(params())).not.toContain('liquid-glass')
    const p = params({ refraction: 50 })
    expect(refractionScale(p)).toBe(30)
    expect(toCss(p)).toContain('.liquid-glass .glass')
    expect(toCss(p)).toMatch(/backdrop-filter: url\(#glass-refraction\)/)
    const setup = refractionSetup(p)
    expect(setup).toContain('feDisplacementMap')
    expect(setup).toContain('scale="30"')
  })

  it('counts the second tint when estimating readability', () => {
    const plain = estimateReadability(params({ opacity: 60 }), 'aurora')
    const faded = estimateReadability(params({ opacity: 60, gradient: true, tint2: '#000000' }), 'aurora')
    expect(faded.ratio).not.toBe(plain.ratio)
  })

  it('suggests dark text over a light backdrop', () => {
    const r = estimateReadability(params({ opacity: 30 }), 'daylight')
    expect(r.textColor).toBe('black')
    expect(r.ratio).toBeGreaterThanOrEqual(4.5)
  })
})

describe('share links', () => {
  it('keeps classic links short: new fields are written only when changed', () => {
    const q = encodeParams(DEFAULT_PARAMS)
    for (const key of ['c2', 'ga', 'h', 'rg', 'rf']) expect(q).not.toMatch(new RegExp(`(^|&)${key}=`))
    const changed = encodeParams(params({ highlight: 30, refraction: 20, borderGradient: true }))
    expect(changed).toMatch(/(^|&)h=30/)
    expect(changed).toMatch(/(^|&)rf=20/)
    expect(changed).toMatch(/(^|&)rg=1/)
  })

  it('round-trips the new fields', () => {
    const p = params({ gradient: true, tint2: '#22d3ee', gradientAngle: 200, highlight: 35, borderGradient: true, refraction: 60 })
    expect(decodeParams(encodeParams(p))).toEqual(p)
  })

  it('clamps the new fields', () => {
    const p = decodeParams('ga=999&h=-5&rf=400')
    expect(p.gradientAngle).toBe(360)
    expect(p.highlight).toBe(0)
    expect(p.refraction).toBe(100)
  })
})

describe('backdrops', () => {
  it('round-trips scenes, colours and https images', () => {
    for (const b of [
      { kind: 'theme', theme: 'paper' },
      { kind: 'color', color: '#336699' },
      { kind: 'image', src: 'https://example.com/a.jpg', fromUrl: true, average: null },
    ] as const) {
      expect(decodeBackdrop(new URLSearchParams(encodeBackdrop(b)).toString())).toEqual(b)
    }
  })

  it('never puts uploads or non-https images in a link', () => {
    expect(encodeBackdrop({ kind: 'image', src: 'blob:abc', fromUrl: false, average: '#ffffff' })).toEqual({ bg: 'aurora' })
    expect(decodeBackdrop('bgi=javascript:alert(1)')).toBeNull()
    expect(decodeBackdrop('bgi=http://example.com/a.jpg')).toBeNull()
    expect(decodeBackdrop('bg=nope')).toBeNull()
  })

  it('reports the average colour, or null when unknown', () => {
    expect(backdropAverage({ kind: 'color', color: '#336699' })).toEqual(hexToRgb('#336699'))
    expect(backdropAverage({ kind: 'image', src: 'https://x.test/a.png', fromUrl: true, average: null })).toBeNull()
  })
})

describe('paramsFromCode (analyzer → generator)', () => {
  it('reads plain CSS back into parameters', () => {
    const { params: p, matched } = paramsFromCode(
      `background: rgba(255, 255, 255, 0.12);
       backdrop-filter: blur(20px) saturate(160%);
       border: 2px solid rgba(255, 255, 255, 0.3);
       border-radius: 24px;
       box-shadow: 0 8px 40px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.5);`,
      'css',
    )
    expect(p).toMatchObject({
      tint: '#ffffff',
      opacity: 12,
      blur: 20,
      saturate: 160,
      borderWidth: 2,
      borderOpacity: 30,
      radius: 24,
      shadowBlur: 40,
      shadowOpacity: 25,
      highlight: 50,
    })
    expect(matched).toContain('highlight')
  })

  it('reads a two-colour gradient and its angle', () => {
    const { params: p } = paramsFromCode('background: linear-gradient(45deg, rgba(255,255,255,0.2), rgba(34,211,238,0.05));', 'css')
    expect(p.gradient).toBe(true)
    expect(p.tint2).toBe('#22d3ee')
    expect(p.gradientAngle).toBe(45)
  })

  it('round-trips the generator’s own CSS', () => {
    const src = params({ tint: '#a855f7', opacity: 18, blur: 12, saturate: 140, radius: 20, borderWidth: 1, borderOpacity: 25, noise: 0 })
    const { params: back } = paramsFromCode(toCss(src, { fallback: false }), 'css')
    expect(back).toMatchObject({ tint: '#a855f7', opacity: 18, blur: 12, saturate: 140, radius: 20, borderWidth: 1, borderOpacity: 25 })
  })

  it('understands Tailwind classes', () => {
    const { params: p } = paramsFromCode('bg-white/10 backdrop-blur-md rounded-2xl border border-white/20', 'tailwind')
    expect(p.opacity).toBe(10)
    expect(p.blur).toBe(12)
    expect(p.radius).toBe(16)
  })
})
