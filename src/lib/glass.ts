// Core glassmorphism engine shared by the Generator, Presets gallery and Analyzer.
// Everything here is pure (no React state, no DOM access), so it is unit-testable.

import type { CSSProperties } from 'react'
import { TAILWIND_PALETTE } from './tailwind-palette'

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

export type CanvasTheme = 'aurora' | 'sunset' | 'ocean' | 'cyberpunk'
export const CANVAS_THEMES: CanvasTheme[] = ['aurora', 'sunset', 'ocean', 'cyberpunk']

/**
 * Every glass style the generator can produce. Percent values are stored as
 * integers (0–100) so the UI never has to deal with float rounding noise.
 */
export interface GlassParams {
  tint: string // hex colour of the glass fill
  opacity: number // fill alpha, 0–100 %
  gradient: boolean // diagonal sheen: fill fades to 30 % of `opacity`
  blur: number // backdrop blur, px
  saturate: number // backdrop saturation, %
  borderWidth: number // px
  borderColor: string // hex
  borderOpacity: number // 0–100 %
  radius: number // px
  shadowColor: string // hex
  shadowOpacity: number // 0–100 %
  shadowBlur: number // px (y-offset is derived as blur / 4)
  noise: number // frosted grain overlay opacity, 0–20 %
}

export const DEFAULT_PARAMS: GlassParams = {
  tint: '#ffffff',
  opacity: 15,
  gradient: false,
  blur: 16,
  saturate: 120,
  borderWidth: 1,
  borderColor: '#ffffff',
  borderOpacity: 20,
  radius: 16,
  shadowColor: '#000000',
  shadowOpacity: 20,
  shadowBlur: 32,
  noise: 4,
}

/** Slider bounds — also used to clamp values decoded from share links. */
export const PARAM_LIMITS = {
  opacity: [0, 100],
  blur: [0, 40],
  saturate: [50, 300],
  borderWidth: [0, 5],
  borderOpacity: [0, 100],
  radius: [0, 40],
  shadowOpacity: [0, 100],
  shadowBlur: [0, 80],
  noise: [0, 20],
} as const satisfies Partial<Record<keyof GlassParams, readonly [number, number]>>

/* -------------------------------------------------------------------------- */
/*                                Colour utils                                */
/* -------------------------------------------------------------------------- */

export interface RGB {
  r: number
  g: number
  b: number
}

export function normalizeHex(hex: string): string | null {
  const clean = hex.trim().replace(/^#/, '').toLowerCase()
  if (/^[0-9a-f]{3}$/.test(clean)) {
    return '#' + clean.split('').map((c) => c + c).join('')
  }
  if (/^[0-9a-f]{6}$/.test(clean)) return '#' + clean
  return null
}

export function hexToRgb(hex: string): RGB {
  const norm = normalizeHex(hex) ?? '#ffffff'
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16),
  }
}

export function rgbToHex({ r, g, b }: RGB): string {
  const h = (c: number) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')
  return `#${h(r)}${h(g)}${h(b)}`
}

export function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const { r: R, g: G, b: B } = hexToRgb(hex)
  const r = R / 255
  const g = G / 255
  const b = B / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }
  return { h: Math.round(h * 360), s: Math.round(max === 0 ? 0 : (d / max) * 100), v: Math.round(max * 100) }
}

export function hsvToHex(h: number, s: number, v: number): string {
  const hh = (((h % 360) + 360) % 360) / 360
  const ss = s / 100
  const vv = v / 100
  const i = Math.floor(hh * 6)
  const f = hh * 6 - i
  const p = vv * (1 - ss)
  const q = vv * (1 - f * ss)
  const t = vv * (1 - (1 - f) * ss)
  const table: [number, number, number][] = [
    [vv, t, p],
    [q, vv, p],
    [p, vv, t],
    [p, q, vv],
    [t, p, vv],
    [vv, p, q],
  ]
  const [r, g, b] = table[i % 6]
  return rgbToHex({ r: r * 255, g: g * 255, b: b * 255 })
}

/** Formats an alpha value without float noise: 0.15, 0.045, 1. */
export function fmtAlpha(alpha: number): string {
  return String(Number(Math.max(0, Math.min(1, alpha)).toFixed(3)))
}

export function rgba(hex: string, alpha: number, compact = false): string {
  const { r, g, b } = hexToRgb(hex)
  const sep = compact ? ',' : ', '
  return `rgba(${r}${sep}${g}${sep}${b}${sep}${fmtAlpha(alpha)})`
}

/* -------------------------------------------------------------------------- */
/*                          Params → CSS declarations                         */
/* -------------------------------------------------------------------------- */

export interface GlassDeclarations {
  background: string
  backdropFilter: string
  border: string
  boxShadow: string
  borderRadius: string
}

function backgroundValue(p: GlassParams, compact = false): string {
  const a = p.opacity / 100
  if (!p.gradient) return rgba(p.tint, a, compact)
  const sep = compact ? ',' : ', '
  return `linear-gradient(135deg${sep}${rgba(p.tint, a, compact)} 0%${sep}${rgba(p.tint, a * 0.3, compact)} 100%)`
}

function shadowParts(p: GlassParams) {
  return { y: Math.round(p.shadowBlur / 4), blur: p.shadowBlur }
}

export function buildDeclarations(p: GlassParams): GlassDeclarations {
  const { y, blur } = shadowParts(p)
  const backdrop = p.saturate === 100 ? `blur(${p.blur}px)` : `blur(${p.blur}px) saturate(${p.saturate}%)`
  return {
    background: backgroundValue(p),
    backdropFilter: backdrop,
    border: p.borderWidth > 0 ? `${p.borderWidth}px solid ${rgba(p.borderColor, p.borderOpacity / 100)}` : 'none',
    boxShadow:
      p.shadowOpacity > 0 && blur > 0 ? `0 ${y}px ${blur}px 0 ${rgba(p.shadowColor, p.shadowOpacity / 100)}` : 'none',
    borderRadius: `${p.radius}px`,
  }
}

/** Inline style object used for live previews (and the React export). */
export function toReactStyle(p: GlassParams): CSSProperties {
  const d = buildDeclarations(p)
  return {
    background: d.background,
    backdropFilter: d.backdropFilter,
    WebkitBackdropFilter: d.backdropFilter,
    border: d.border,
    boxShadow: d.boxShadow,
    borderRadius: d.borderRadius,
  }
}

/** Fractal-noise SVG used for the frosted grain overlay. Fully URL-encoded so it
 * is also a valid Tailwind arbitrary value (no spaces, quotes or parentheses). */
const NOISE_SVG =
  "<svg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>"
export const NOISE_DATA_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(NOISE_SVG).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')

/** A dark, nearly opaque version of the tint for browsers without backdrop-filter,
 * so white text stays readable. */
function fallbackBackground(p: GlassParams): string {
  const { r, g, b } = hexToRgb(p.tint)
  const mix = (c: number) => Math.round(c * 0.18 + 12)
  return `rgba(${mix(r)}, ${mix(g)}, ${mix(b)}, 0.92)`
}

/* -------------------------------------------------------------------------- */
/*                                  Exporters                                 */
/* -------------------------------------------------------------------------- */

export type ExportFormat = 'css' | 'tailwind' | 'react' | 'styled' | 'variables'

export interface ExportOptions {
  selector?: string
  fallback?: boolean // include an @supports fallback for browsers without backdrop-filter
}

function noiseRule(selector: string, p: GlassParams, indent = ''): string {
  return `${indent}${selector}::before {
${indent}  content: "";
${indent}  position: absolute;
${indent}  inset: 0;
${indent}  z-index: -1;
${indent}  border-radius: inherit;
${indent}  background-image: url("${NOISE_DATA_URL}");
${indent}  opacity: ${fmtAlpha(p.noise / 100)};
${indent}  pointer-events: none;
${indent}}`
}

function fallbackRule(selector: string, p: GlassParams): string {
  return `/* Browsers without backdrop-filter get a solid, readable fill */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  ${selector} {
    background: ${fallbackBackground(p)};
  }
}`
}

export function toCss(p: GlassParams, { selector = '.glass', fallback = true }: ExportOptions = {}): string {
  const d = buildDeclarations(p)
  const lines = [
    `${selector} {`,
    `  background: ${d.background};`,
    `  backdrop-filter: ${d.backdropFilter};`,
    `  -webkit-backdrop-filter: ${d.backdropFilter};`,
    `  border: ${d.border};`,
    `  border-radius: ${d.borderRadius};`,
    `  box-shadow: ${d.boxShadow};`,
  ]
  if (p.noise > 0) lines.push('  position: relative;', '  isolation: isolate;')
  lines.push('}')
  const blocks = [lines.join('\n')]
  if (p.noise > 0) blocks.push(noiseRule(selector, p))
  if (fallback) blocks.push(fallbackRule(selector, p))
  return blocks.join('\n\n')
}

export function toTailwind(p: GlassParams): string {
  const { y, blur } = shadowParts(p)
  const classes = [`bg-[${backgroundValue(p, true).replace(/ /g, '_')}]`, `backdrop-blur-[${p.blur}px]`]
  if (p.saturate !== 100) classes.push(`backdrop-saturate-[${p.saturate}%]`)
  if (p.borderWidth > 0) {
    classes.push(`border-[${p.borderWidth}px]`, `border-[${rgba(p.borderColor, p.borderOpacity / 100, true)}]`)
  }
  classes.push(`rounded-[${p.radius}px]`)
  if (p.shadowOpacity > 0 && blur > 0) {
    classes.push(`shadow-[0_${y}px_${blur}px_0_${rgba(p.shadowColor, p.shadowOpacity / 100, true)}]`)
  }
  if (p.noise > 0) {
    classes.push(
      'relative',
      'isolate',
      'before:absolute',
      'before:inset-0',
      'before:-z-10',
      'before:rounded-[inherit]',
      'before:pointer-events-none',
      `before:opacity-[${fmtAlpha(p.noise / 100)}]`,
      `before:bg-[url(${NOISE_DATA_URL})]`,
    )
  }
  return classes.join(' ')
}

export function toReact(p: GlassParams): string {
  const s = toReactStyle(p)
  const entries = Object.entries(s).map(([k, v]) => `  ${k}: '${v}',`)
  let out = `const glassStyle: React.CSSProperties = {\n${entries.join('\n')}\n}\n\n`
  if (p.noise > 0) {
    out += `// Optional frosted grain: render inside the glass element\nconst noiseStyle: React.CSSProperties = {\n  position: 'absolute',\n  inset: 0,\n  zIndex: -1,\n  borderRadius: 'inherit',\n  backgroundImage: 'url("${NOISE_DATA_URL}")',\n  opacity: ${fmtAlpha(p.noise / 100)},\n  pointerEvents: 'none',\n}\n\n`
    out += `export function GlassPanel({ children }: { children: React.ReactNode }) {\n  return (\n    <div style={{ ...glassStyle, position: 'relative', isolation: 'isolate' }}>\n      <span aria-hidden style={noiseStyle} />\n      {children}\n    </div>\n  )\n}`
  } else {
    out += `export function GlassPanel({ children }: { children: React.ReactNode }) {\n  return <div style={glassStyle}>{children}</div>\n}`
  }
  return out
}

export function toStyled(p: GlassParams): string {
  const d = buildDeclarations(p)
  const lines = [
    `import styled from 'styled-components'`,
    '',
    'export const GlassPanel = styled.div`',
    `  background: ${d.background};`,
    `  backdrop-filter: ${d.backdropFilter};`,
    `  -webkit-backdrop-filter: ${d.backdropFilter};`,
    `  border: ${d.border};`,
    `  border-radius: ${d.borderRadius};`,
    `  box-shadow: ${d.boxShadow};`,
  ]
  if (p.noise > 0) {
    lines.push('  position: relative;', '  isolation: isolate;', '', noiseRule('&', p, '  '))
  }
  lines.push('`')
  return lines.join('\n')
}

export function toCssVariables(p: GlassParams, { selector = '.glass', fallback = true }: ExportOptions = {}): string {
  const d = buildDeclarations(p)
  const vars = [
    ':root {',
    `  --glass-bg: ${d.background};`,
    `  --glass-blur: ${p.blur}px;`,
    `  --glass-saturate: ${p.saturate}%;`,
    `  --glass-border: ${d.border};`,
    `  --glass-radius: ${d.borderRadius};`,
    `  --glass-shadow: ${d.boxShadow};`,
  ]
  if (p.noise > 0) vars.push(`  --glass-noise-opacity: ${fmtAlpha(p.noise / 100)};`)
  vars.push('}')
  const rule = [
    `${selector} {`,
    '  background: var(--glass-bg);',
    '  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));',
    '  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));',
    '  border: var(--glass-border);',
    '  border-radius: var(--glass-radius);',
    '  box-shadow: var(--glass-shadow);',
  ]
  if (p.noise > 0) rule.push('  position: relative;', '  isolation: isolate;')
  rule.push('}')
  const blocks = [vars.join('\n'), rule.join('\n')]
  if (p.noise > 0) {
    blocks.push(noiseRule(selector, p).replace(/opacity: [^;]+;/, 'opacity: var(--glass-noise-opacity);'))
  }
  if (fallback) blocks.push(fallbackRule(selector, p))
  return blocks.join('\n\n')
}

export function exportCode(format: ExportFormat, p: GlassParams, opts?: ExportOptions): string {
  switch (format) {
    case 'css':
      return toCss(p, opts)
    case 'tailwind':
      return toTailwind(p)
    case 'react':
      return toReact(p)
    case 'styled':
      return toStyled(p)
    case 'variables':
      return toCssVariables(p, opts)
  }
}

/* -------------------------------------------------------------------------- */
/*                          Readability (WCAG contrast)                        */
/* -------------------------------------------------------------------------- */

/** Rough average colour of each preview canvas, used to estimate what sits
 * behind (and is blurred into) the glass. */
export const CANVAS_BACKDROP: Record<CanvasTheme, string> = {
  aurora: '#1c2140',
  sunset: '#3a1708',
  ocean: '#06283b',
  cyberpunk: '#2b0b38',
}

function channel(c: number) {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

export function relativeLuminance({ r, g, b }: RGB): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrastRatio(a: RGB, b: RGB): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

/** Alpha-composites `top` (with alpha) over an opaque `bottom` colour. */
export function composite(top: RGB, alpha: number, bottom: RGB): RGB {
  return {
    r: top.r * alpha + bottom.r * (1 - alpha),
    g: top.g * alpha + bottom.g * (1 - alpha),
    b: top.b * alpha + bottom.b * (1 - alpha),
  }
}

export interface Readability {
  ratio: number
  level: 'AAA' | 'AA' | 'AA Large' | 'Fail'
  textColor: 'white' | 'black'
}

/** Estimated contrast of white (or black, whichever is better) text on the glass
 * panel when it sits over the given canvas. Uses the panel's average fill alpha. */
export function estimateReadability(p: GlassParams, canvas: CanvasTheme): Readability {
  const avgAlpha = p.gradient ? (p.opacity / 100) * 0.65 : p.opacity / 100
  return rateContrast(composite(hexToRgb(p.tint), avgAlpha, hexToRgb(CANVAS_BACKDROP[canvas])))
}

/** Readability of a contrast ratio, rounded to two decimals. */
function rateContrast(surface: RGB): Readability {
  const white = contrastRatio(surface, { r: 255, g: 255, b: 255 })
  const black = contrastRatio(surface, { r: 0, g: 0, b: 0 })
  const ratio = Math.max(white, black)
  const level = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA Large' : 'Fail'
  return { ratio: Math.round(ratio * 100) / 100, level, textColor: white >= black ? 'white' : 'black' }
}

const clamp255 = (n: number) => Math.round(Math.min(255, Math.max(0, n)))

/** OKLCH (L in 0–1) to sRGB. */
function oklchToRgb(l: number, c: number, hDeg: number): RGB {
  const h = (hDeg * Math.PI) / 180
  const a = c * Math.cos(h)
  const b = c * Math.sin(h)
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  const lin = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ]
  const [r, g, bl] = lin.map((x) => {
    const v = Math.min(1, Math.max(0, x))
    return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)
  })
  return { r: clamp255(r), g: clamp255(g), b: clamp255(bl) }
}

interface ParsedColor {
  rgb: RGB
  alpha: number
}

/** Parses one CSS colour: hex, rgb()/rgba() (comma or space syntax), oklch(),
 * Tailwind's `color-mix(in oklab, X N%, transparent)`, white/black/transparent. */
export function parseColor(input: string): ParsedColor | null {
  const s = input.trim().toLowerCase()
  if (s === 'transparent') return { rgb: { r: 0, g: 0, b: 0 }, alpha: 0 }
  if (s === 'white') return { rgb: { r: 255, g: 255, b: 255 }, alpha: 1 }
  if (s === 'black') return { rgb: { r: 0, g: 0, b: 0 }, alpha: 1 }

  const mix = s.match(/^color-mix\(\s*in\s+[a-z]+\s*,\s*(.+?)\s+(\d+(?:\.\d+)?)%\s*,\s*transparent\s*\)$/)
  if (mix) {
    const inner = parseColor(mix[1])
    return inner ? { rgb: inner.rgb, alpha: inner.alpha * (parseFloat(mix[2]) / 100) } : null
  }

  const hex = s.match(/^#([0-9a-f]{3,8})$/)
  if (hex) {
    let h = hex[1]
    if (h.length === 3 || h.length === 4) h = [...h].map((ch) => ch + ch).join('')
    if (h.length !== 6 && h.length !== 8) return null
    return {
      rgb: { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) },
      alpha: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1,
    }
  }

  const fn = s.match(/^(rgba?|oklch)\((.*)\)$/)
  if (!fn) return null
  const [main, alphaPart] = fn[2].includes('/') ? fn[2].split('/') : [fn[2], undefined]
  const parts = main.split(/[\s,]+/).filter(Boolean)
  let alpha = alphaPart !== undefined ? parseAlpha(alphaPart) : 1
  if (fn[1] !== 'oklch' && parts.length === 4) alpha = parseAlpha(parts.pop()!)
  if (parts.length !== 3) return null
  const num = (p: string, scale: number) => (p.endsWith('%') ? (parseFloat(p) / 100) * scale : parseFloat(p))
  if (fn[1] === 'oklch') {
    const rgb = oklchToRgb(num(parts[0], 1), num(parts[1], 0.4), parseFloat(parts[2]))
    return { rgb, alpha }
  }
  const [r, g, b] = parts.map((p) => num(p, 255))
  if (![r, g, b].every(Number.isFinite)) return null
  return { rgb: { r: clamp255(r), g: clamp255(g), b: clamp255(b) }, alpha }
}

const COLOR_TOKEN = /color-mix\((?:[^()]|\([^()]*\))*\)|(?:rgba?|oklch)\([^()]*\)|#[0-9a-f]{3,8}\b|\b(?:white|black|transparent)\b/gi

/** Estimated text contrast for analyzer input: the colours in the background
 * (averaged across a gradient) composited over the given canvas. Returns null
 * when no colour can be read. */
export function readabilityFromCode(code: string, mode: InputMode, canvas: CanvasTheme): Readability | null {
  const decls = mode === 'tailwind' ? tailwindToDeclarations(code) : parseDeclarations(code)
  const bg = decls['background'] ?? decls['background-color'] ?? decls['background-image']
  if (!bg) return null
  const colors = (bg.match(COLOR_TOKEN) ?? []).map(parseColor).filter((c): c is ParsedColor => c !== null)
  if (!colors.length) return null
  const backdrop = hexToRgb(CANVAS_BACKDROP[canvas])
  const layers = colors.map((c) => composite(c.rgb, c.alpha, backdrop))
  const avg = {
    r: layers.reduce((n, c) => n + c.r, 0) / layers.length,
    g: layers.reduce((n, c) => n + c.g, 0) / layers.length,
    b: layers.reduce((n, c) => n + c.b, 0) / layers.length,
  }
  return rateContrast(avg)
}

/* -------------------------------------------------------------------------- */
/*                               Share-link codec                             */
/* -------------------------------------------------------------------------- */

const KEY_MAP: Record<keyof GlassParams, string> = {
  tint: 'c',
  opacity: 'o',
  gradient: 'g',
  blur: 'b',
  saturate: 's',
  borderWidth: 'bw',
  borderColor: 'bc',
  borderOpacity: 'bo',
  radius: 'r',
  shadowColor: 'sc',
  shadowOpacity: 'so',
  shadowBlur: 'sb',
  noise: 'n',
}

export function encodeParams(p: GlassParams, extra: Record<string, string> = {}): string {
  const q = new URLSearchParams(extra)
  for (const [key, short] of Object.entries(KEY_MAP) as [keyof GlassParams, string][]) {
    const v = p[key]
    if (typeof v === 'boolean') q.set(short, v ? '1' : '0')
    else if (typeof v === 'string') q.set(short, v.replace('#', ''))
    else q.set(short, String(v))
  }
  return q.toString()
}

function clamp(key: keyof typeof PARAM_LIMITS, n: number) {
  const [lo, hi] = PARAM_LIMITS[key]
  return Math.max(lo, Math.min(hi, n))
}

/** Decodes a share string. Unknown or invalid fields fall back to `base`. */
export function decodeParams(input: string, base: GlassParams = DEFAULT_PARAMS): GlassParams {
  const q = new URLSearchParams(input.replace(/^[#?]/, ''))
  const next: GlassParams = { ...base }
  for (const [key, short] of Object.entries(KEY_MAP) as [keyof GlassParams, string][]) {
    const raw = q.get(short)
    if (raw === null) continue
    const current = base[key]
    if (typeof current === 'boolean') {
      ;(next as unknown as Record<string, unknown>)[key] = raw === '1'
    } else if (typeof current === 'string') {
      const hex = normalizeHex(raw)
      if (hex) (next as unknown as Record<string, unknown>)[key] = hex
    } else {
      const n = Number(raw)
      if (Number.isFinite(n)) {
        ;(next as unknown as Record<string, unknown>)[key] = clamp(key as keyof typeof PARAM_LIMITS, n)
      }
    }
  }
  return next
}

/* -------------------------------------------------------------------------- */
/*                         Parsing user-supplied styles                        */
/* -------------------------------------------------------------------------- */

/** Properties the analyzer preview is allowed to apply (layout props are ignored
 * so pasted code can't break the preview box). */
const PREVIEW_PROPS = ['background', 'backdrop-filter', '-webkit-backdrop-filter', 'border', 'box-shadow', 'opacity', 'color', 'outline']

function splitTopLevel(input: string, sep: string): string[] {
  const parts: string[] = []
  let depth = 0
  let quote: string | null = null
  let buf = ''
  for (const ch of input) {
    if (quote) {
      if (ch === quote) quote = null
    } else if (ch === '"' || ch === "'") {
      quote = ch
    } else if (ch === '(') {
      depth++
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1)
    } else if (ch === sep && depth === 0) {
      parts.push(buf)
      buf = ''
      continue
    }
    buf += ch
  }
  if (buf.trim()) parts.push(buf)
  return parts
}

/**
 * Extracts `property: value` pairs from plain declarations, a full rule
 * (`.x { … }`) or a styled-components template literal.
 */
export function parseDeclarations(code: string): Record<string, string> {
  let body = code.replace(/\/\*[\s\S]*?\*\//g, '')
  const template = body.match(/`([\s\S]*?)`/)
  if (template) {
    body = template[1]
  } else {
    // `.selector { … }`: take the first rule's body, matching braces so that
    // nested rules don't cut it short.
    const open = body.indexOf('{')
    if (open !== -1) {
      let depth = 0
      let close = body.length
      for (let i = open; i < body.length; i++) {
        if (body[i] === '{') depth++
        else if (body[i] === '}' && --depth === 0) {
          close = i
          break
        }
      }
      body = body.slice(open + 1, close)
    }
  }
  // Drop nested rules such as `&::before { … }`; only the element's own
  // declarations are analysed.
  let prev
  do {
    prev = body
    body = body.replace(/[^;{}]*\{[^{}]*\}/g, '')
  } while (body !== prev)
  const out: Record<string, string> = {}
  for (const raw of splitTopLevel(body.replace(/^\s*\/\/.*$/gm, ''), ';')) {
    const idx = raw.indexOf(':')
    if (idx === -1) continue
    const prop = raw.slice(0, idx).trim().toLowerCase()
    const value = raw.slice(idx + 1).trim()
    if (!prop || !value || !/^-?[a-z-]+$/.test(prop)) continue
    out[prop] = value
  }
  return out
}

function toCamel(prop: string): string {
  if (prop.startsWith('-webkit-')) return 'Webkit' + toCamel(prop.slice(8)).replace(/^./, (c) => c.toUpperCase())
  return prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
}

export function declarationsToStyle(decls: Record<string, string>): CSSProperties {
  const style: Record<string, string> = {}
  for (const [prop, value] of Object.entries(decls)) {
    if (PREVIEW_PROPS.some((p) => prop === p || prop.startsWith(p + '-'))) {
      style[toCamel(prop)] = value
    }
  }
  return style as CSSProperties
}

/* ------------------------------- Tailwind ---------------------------------- */

const TW_BLUR: Record<string, string> = { xs: '4px', sm: '8px', '': '8px', md: '12px', lg: '16px', xl: '24px', '2xl': '40px', '3xl': '64px', none: '0' }
const TW_RADIUS: Record<string, string> = { xs: '0.125rem', sm: '0.25rem', '': '0.25rem', md: '0.375rem', lg: '0.5rem', xl: '0.75rem', '2xl': '1rem', '3xl': '1.5rem', '4xl': '2rem', full: '9999px', none: '0' }
const TW_SHADOW: Record<string, string> = {
  '2xs': '0 1px rgb(0 0 0 / 0.05)',
  xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  sm: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  '': '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  none: 'none',
}

function arbitrary(value: string): string {
  return value.replace(/_/g, ' ')
}

/** Resolves a Tailwind colour token like `white/10`, `cyan-500/[0.2]` or `[rgba(…)]`. */
function twColor(token: string): string | null {
  if (token.startsWith('[') && token.endsWith(']')) return arbitrary(token.slice(1, -1))
  if (token === 'transparent') return 'transparent'
  const [name, op] = token.split('/')
  const base = TAILWIND_PALETTE[name]
  if (!base) return null
  if (!op) return base
  let pct: number
  if (op.startsWith('[')) {
    const inner = op.slice(1, -1)
    pct = inner.endsWith('%') ? parseFloat(inner) : parseFloat(inner) * 100
  } else {
    pct = parseFloat(op)
  }
  if (!Number.isFinite(pct)) return base
  return `color-mix(in oklab, ${base} ${pct}%, transparent)`
}

/**
 * Converts the visual subset of Tailwind v4 utilities into CSS declarations.
 * Unknown classes are ignored. Variants (`hover:`, `md:` …) are ignored.
 */
export function tailwindToDeclarations(classString: string): Record<string, string> {
  const decls: Record<string, string> = {}
  const filters: { blur?: string; saturate?: string } = {}
  for (const raw of classString.split(/\s+/).filter(Boolean)) {
    if (raw.includes(':') && !raw.startsWith('[')) continue // variants
    const cls = raw.replace(/^!/, '')
    let m: RegExpMatchArray | null
    if ((m = cls.match(/^backdrop-blur(?:-(.+))?$/))) {
      const key = m[1] ?? ''
      filters.blur = key.startsWith('[') ? arbitrary(key.slice(1, -1)) : TW_BLUR[key]
    } else if ((m = cls.match(/^backdrop-saturate-(.+)$/))) {
      filters.saturate = m[1].startsWith('[') ? arbitrary(m[1].slice(1, -1)) : `${m[1]}%`
    } else if ((m = cls.match(/^bg-(.+)$/))) {
      const val = m[1]
      if (val.startsWith('[') && /gradient|url\(/.test(val)) decls['background-image'] = arbitrary(val.slice(1, -1))
      else {
        const color = twColor(val)
        if (color) decls['background-color'] = color
      }
    } else if (cls === 'border') {
      decls['border-width'] = '1px'
      decls['border-style'] = decls['border-style'] ?? 'solid'
    } else if ((m = cls.match(/^border-(\d+)$/))) {
      decls['border-width'] = `${m[1]}px`
      decls['border-style'] = decls['border-style'] ?? 'solid'
    } else if ((m = cls.match(/^border-\[(\d*\.?\d+(?:px|rem|em))\]$/))) {
      decls['border-width'] = m[1]
      decls['border-style'] = decls['border-style'] ?? 'solid'
    } else if ((m = cls.match(/^border-(solid|dashed|dotted|double|none)$/))) {
      decls['border-style'] = m[1]
    } else if ((m = cls.match(/^border-(.+)$/))) {
      const color = twColor(m[1])
      if (color) decls['border-color'] = color
    } else if ((m = cls.match(/^rounded(?:-(.+))?$/))) {
      const key = m[1] ?? ''
      const v = key.startsWith('[') ? arbitrary(key.slice(1, -1)) : TW_RADIUS[key]
      if (v) decls['border-radius'] = v
    } else if ((m = cls.match(/^shadow(?:-(.+))?$/))) {
      const key = m[1] ?? ''
      const v = key.startsWith('[') ? arbitrary(key.slice(1, -1)) : TW_SHADOW[key]
      if (v) decls['box-shadow'] = v
    } else if ((m = cls.match(/^opacity-(\d+)$/))) {
      decls['opacity'] = String(Number(m[1]) / 100)
    }
  }
  if (decls['border-width'] && !decls['border-color']) decls['border-color'] = 'currentColor'
  const filterParts = [filters.blur && `blur(${filters.blur})`, filters.saturate && `saturate(${filters.saturate})`].filter(Boolean)
  if (filterParts.length) {
    decls['backdrop-filter'] = filterParts.join(' ')
    decls['-webkit-backdrop-filter'] = decls['backdrop-filter']
  }
  return decls
}

/* -------------------------------------------------------------------------- */
/*                                  Analyzer                                  */
/* -------------------------------------------------------------------------- */

export type InputMode = 'css' | 'tailwind' | 'styled'

export interface AnalysisResult {
  score: number
  rating: 'pure' | 'standard' | 'partial' | 'none'
  hasBackground: boolean
  backgroundScore: number
  hasBlur: boolean
  blurScore: number
  hasBorder: boolean
  borderScore: number
  hasShadow: boolean
  shadowScore: number
  suggestions: string[]
  notes: string[]
}

const COLOR_FN = /(rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\(((?:[^()]|\([^()]*\))*)\)/gi

function parseAlpha(raw: string): number {
  const s = raw.trim()
  if (s.endsWith('%')) return parseFloat(s) / 100
  const n = parseFloat(s)
  return Number.isFinite(n) ? n : 1
}

/** Every alpha value found in a CSS value (colour functions, hex, `transparent`). */
export function alphaValues(value: string): number[] {
  const alphas: number[] = []
  // `color-mix(in oklab, <colour> 10%, transparent)` (Tailwind's opacity modifier)
  // is a single colour with 10 % alpha — handle it first so its parts aren't
  // counted separately.
  const v = value
    .toLowerCase()
    .replace(/color-mix\(\s*in\s+[a-z]+\s*,((?:[^()]|\([^()]*\))*?)\s(\d+(?:\.\d+)?)%\s*,\s*transparent\s*\)/g, (_m, _c, pct: string) => {
      alphas.push(parseFloat(pct) / 100)
      return ' '
    })
  for (const m of v.matchAll(COLOR_FN)) {
    const fn = m[1]
    const args = m[2]
    if (args.includes('/')) {
      alphas.push(parseAlpha(args.slice(args.lastIndexOf('/') + 1)))
    } else if ((fn === 'rgba' || fn === 'hsla' || fn === 'rgb' || fn === 'hsl') && args.split(',').length === 4) {
      alphas.push(parseAlpha(args.split(',')[3]))
    } else {
      alphas.push(1)
    }
  }
  for (const m of v.matchAll(/#([0-9a-f]{8}|[0-9a-f]{4})\b/g)) {
    const hex = m[1]
    alphas.push(hex.length === 8 ? parseInt(hex.slice(6), 16) / 255 : parseInt(hex[3] + hex[3], 16) / 255)
  }
  if (/\btransparent\b/.test(v)) alphas.push(0)
  return alphas
}

const TRANSLUCENT_MAX = 0.85

function isTranslucent(value: string): boolean {
  return alphaValues(value).some((a) => a < TRANSLUCENT_MAX)
}

function hasValue(v: string | undefined): v is string {
  return !!v && !/^(none|0|initial|inherit|unset)$/i.test(v.trim())
}

export function analyzeGlass(code: string, mode: InputMode): AnalysisResult {
  const decls = mode === 'tailwind' ? tailwindToDeclarations(code) : parseDeclarations(code)
  const suggestions: string[] = []
  const notes: string[] = []
  const tw = mode === 'tailwind'

  const backgrounds = ['background', 'background-color', 'background-image'].map((k) => decls[k]).filter(hasValue)
  const translucentValues = backgrounds.flatMap(alphaValues)
  const hasBackground = backgrounds.some(isTranslucent)

  const filter = decls['backdrop-filter'] ?? decls['-webkit-backdrop-filter'] ?? ''
  const blurMatch = filter.match(/blur\(\s*([\d.]+)\s*(px|rem|em)?\s*\)/i)
  const blurPx = blurMatch ? parseFloat(blurMatch[1]) * (blurMatch[2] === 'rem' || blurMatch[2] === 'em' ? 16 : 1) : 0
  const hasBlur = blurPx > 0

  const borderValues = Object.entries(decls)
    .filter(([k]) => /^border(-(top|right|bottom|left))?(-color)?$/.test(k))
    .map(([, v]) => v)
    .filter(hasValue)
  const hasBorder = borderValues.some(isTranslucent)

  const hasShadow = hasValue(decls['box-shadow'])

  const bgScore = hasBackground ? 30 : 0
  const blurScore = hasBlur ? 40 : 0
  const borderScore = hasBorder ? 15 : 0
  const shadowScore = hasShadow ? 15 : 0
  const score = bgScore + blurScore + borderScore + shadowScore

  if (!hasBackground) {
    suggestions.push(
      tw
        ? 'Give the background some transparency so content behind can show through (e.g. bg-white/10 or bg-black/20).'
        : 'Use a translucent background with rgba(), hsl(… / a) or a gradient (e.g. background: rgba(255, 255, 255, 0.1);).',
    )
  }
  if (!hasBlur) {
    suggestions.push(
      tw
        ? 'Add a backdrop blur to create the frosted effect (e.g. backdrop-blur-md or backdrop-blur-xl).'
        : 'Add backdrop-filter: blur(…) to frost what is behind the element (e.g. backdrop-filter: blur(16px);).',
    )
  }
  if (!hasBorder) {
    suggestions.push(
      tw
        ? 'Add a light, translucent border to catch the edge (e.g. border border-white/10).'
        : 'Add a thin translucent border to define the edge (e.g. border: 1px solid rgba(255, 255, 255, 0.1);).',
    )
  }
  if (!hasShadow) {
    suggestions.push(
      tw
        ? 'Add a soft shadow to lift the panel (e.g. shadow-xl or shadow-2xl).'
        : 'Add a soft box-shadow to lift the panel (e.g. box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);).',
    )
  }

  // Extra, non-scored hints
  if (!tw && decls['backdrop-filter'] && !decls['-webkit-backdrop-filter']) {
    notes.push('Safari before version 18 needs -webkit-backdrop-filter as well as backdrop-filter.')
  }
  if (blurPx > 40) notes.push(`A ${blurPx}px blur is expensive to render on low-end devices. Under 40px usually looks the same.`)
  if (hasBackground && translucentValues.length && Math.min(...translucentValues) > 0.5) {
    notes.push('The fill is fairly opaque (over 50%), so the glass effect will be subtle.')
  }
  if (hasBackground && translucentValues.length && Math.max(...translucentValues) < 0.03) {
    notes.push('The fill is almost invisible (under 3%). Text on it may be hard to read over busy backgrounds.')
  }

  const rating: AnalysisResult['rating'] = score >= 85 ? 'pure' : score >= 70 ? 'standard' : score >= 40 ? 'partial' : 'none'
  return {
    score,
    rating,
    hasBackground,
    backgroundScore: bgScore,
    hasBlur,
    blurScore,
    hasBorder,
    borderScore,
    hasShadow,
    shadowScore,
    suggestions,
    notes,
  }
}

/** Inline style for the analyzer preview, whatever the input mode. */
export function previewStyleFromCode(code: string, mode: InputMode): CSSProperties {
  const decls = mode === 'tailwind' ? tailwindToDeclarations(code) : parseDeclarations(code)
  return declarationsToStyle(decls)
}
