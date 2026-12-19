import { DEFAULT_PARAMS, type CanvasTheme, type GlassParams } from './glass'

/** Mock UI components the glass style can be previewed on. */
export type TemplateId =
  | 'card'
  | 'login'
  | 'sidebar'
  | 'buttons'
  | 'navbar'
  | 'tooltip'
  | 'elite-card'
  | 'server'
  | 'pricing'
  | 'player'
  | 'wallet'
  | 'analytics'

export const TEMPLATES: { id: TemplateId; name: string; group: 'basic' | 'showcase' }[] = [
  { id: 'card', name: 'Card', group: 'basic' },
  { id: 'login', name: 'Modal', group: 'basic' },
  { id: 'sidebar', name: 'Sidebar', group: 'basic' },
  { id: 'buttons', name: 'Buttons', group: 'basic' },
  { id: 'navbar', name: 'Navbar', group: 'basic' },
  { id: 'tooltip', name: 'Tooltip', group: 'basic' },
  { id: 'elite-card', name: 'Elite Card', group: 'showcase' },
  { id: 'server', name: 'Live Status', group: 'showcase' },
  { id: 'pricing', name: 'Pricing', group: 'showcase' },
  { id: 'player', name: 'Music HUD', group: 'showcase' },
  { id: 'wallet', name: 'Wallet', group: 'showcase' },
  { id: 'analytics', name: 'Analytics', group: 'showcase' },
]

export function isTemplateId(id: string | null | undefined): id is TemplateId {
  return !!id && TEMPLATES.some((t) => t.id === id)
}

export interface Preset {
  id: string
  name: string
  description: string
  template: TemplateId
  canvas: CanvasTheme
  group: 'essentials' | 'showcase'
  params: GlassParams
}

const p = (overrides: Partial<GlassParams>): GlassParams => ({ ...DEFAULT_PARAMS, ...overrides })

export const PRESETS: Preset[] = [
  {
    id: 'frosted-card',
    name: 'Frosted Card',
    description: 'The classic glass card: a light white tint, 16px blur and a hairline border. A safe default for most dark UIs.',
    template: 'card',
    canvas: 'aurora',
    group: 'essentials',
    params: p({}),
  },
  {
    id: 'login-modal',
    name: 'Login Modal',
    description: 'A denser, more opaque panel for forms and dialogs, where readable labels matter more than see-through.',
    template: 'login',
    canvas: 'ocean',
    group: 'essentials',
    params: p({ opacity: 22, blur: 24, saturate: 140, borderOpacity: 25, radius: 20, shadowOpacity: 35, shadowBlur: 48, noise: 3 }),
  },
  {
    id: 'sidebar',
    name: 'Sidebar Navigator',
    description: 'A dark-tinted vertical panel with heavy blur, so navigation stays legible over busy backgrounds.',
    template: 'sidebar',
    canvas: 'cyberpunk',
    group: 'essentials',
    params: p({ tint: '#0f172a', opacity: 45, blur: 28, saturate: 160, borderOpacity: 12, radius: 18, shadowOpacity: 40, noise: 2 }),
  },
  {
    id: 'button-group',
    name: 'Frosted Button Group',
    description: 'Light, low-blur glass for small surfaces like pills, tags and toolbars.',
    template: 'buttons',
    canvas: 'aurora',
    group: 'essentials',
    params: p({ opacity: 8, blur: 8, saturate: 110, borderOpacity: 12, radius: 12, shadowOpacity: 15, shadowBlur: 16, noise: 0 }),
  },
  {
    id: 'navbar',
    name: 'Translucent Header',
    description: 'A dark top bar with strong blur, the pattern used by most sticky headers (including this site).',
    template: 'navbar',
    canvas: 'ocean',
    group: 'essentials',
    params: p({ tint: '#0a0a0a', opacity: 50, blur: 20, saturate: 180, borderOpacity: 8, radius: 14, shadowOpacity: 25, shadowBlur: 24, noise: 0 }),
  },
  {
    id: 'tooltip',
    name: 'Tooltip HUD',
    description: 'A compact, shiny popover with a slightly brighter edge for hints and contextual alerts.',
    template: 'tooltip',
    canvas: 'cyberpunk',
    group: 'essentials',
    params: p({ opacity: 12, blur: 12, borderOpacity: 25, radius: 12, shadowOpacity: 30, shadowBlur: 20, noise: 2 }),
  },
  {
    id: 'daylight-panel',
    name: 'Daylight Panel',
    description: 'Bright, milky glass for light interfaces: a denser white fill, a gradient rim and an inner highlight, with dark text.',
    template: 'login',
    canvas: 'daylight',
    group: 'essentials',
    params: p({ opacity: 40, gradient: true, gradientAngle: 160, blur: 20, saturate: 150, borderOpacity: 70, borderGradient: true, radius: 20, shadowColor: '#1e1b4b', shadowOpacity: 12, shadowBlur: 40, noise: 2, highlight: 60 }),
  },
  {
    id: 'elite-card',
    name: 'Elite Gold Card',
    description: 'A gradient sheen with a gold edge and a warm glow. Shows how border and shadow colour change the mood.',
    template: 'elite-card',
    canvas: 'sunset',
    group: 'showcase',
    params: p({ opacity: 10, gradient: true, blur: 20, saturate: 160, borderColor: '#ffd700', borderOpacity: 25, radius: 20, shadowColor: '#eab308', shadowOpacity: 15, shadowBlur: 40, noise: 3 }),
  },
  {
    id: 'server-widget',
    name: 'Live Server Widget',
    description: 'A monitoring HUD with a subtle gradient and a deep drop shadow, built to hold a sparkline.',
    template: 'server',
    canvas: 'cyberpunk',
    group: 'showcase',
    params: p({ opacity: 8, gradient: true, blur: 18, saturate: 140, borderOpacity: 15, radius: 24, shadowOpacity: 40, shadowBlur: 32, noise: 2 }),
  },
  {
    id: 'cyber-pricing',
    name: 'Cyber Pricing Panel',
    description: 'Cyan-tinted glass with a neon edge and a coloured glow, made for highlighting a pricing tier.',
    template: 'pricing',
    canvas: 'cyberpunk',
    group: 'showcase',
    params: p({ tint: '#06b6d4', opacity: 8, gradient: true, blur: 24, saturate: 180, borderColor: '#06b6d4', borderOpacity: 25, radius: 24, shadowColor: '#06b6d4', shadowOpacity: 15, shadowBlur: 45, noise: 0 }),
  },
  {
    id: 'aura-player',
    name: 'Aura Music HUD',
    description: 'Rose-tinted media controls with a matching glow, so the panel feels lit from inside.',
    template: 'player',
    canvas: 'aurora',
    group: 'showcase',
    params: p({ tint: '#f43f5e', opacity: 10, gradient: true, blur: 16, saturate: 150, borderColor: '#f43f5e', borderOpacity: 20, radius: 20, shadowColor: '#f43f5e', shadowOpacity: 20, shadowBlur: 36, noise: 2 }),
  },
  {
    id: 'defi-wallet',
    name: 'DeFi Wallet Panel',
    description: 'A very soft, high-blur panel with a bright silver edge and a long, dark shadow.',
    template: 'wallet',
    canvas: 'sunset',
    group: 'showcase',
    params: p({ opacity: 12, gradient: true, blur: 30, borderOpacity: 25, radius: 28, shadowOpacity: 40, shadowBlur: 50, noise: 4 }),
  },
  {
    id: 'liquid-lens',
    name: 'Liquid Lens',
    description: 'Thick, clear glass that bends what is behind it, with a bright rim and a specular highlight. The refraction shows in Chromium browsers.',
    template: 'card',
    canvas: 'aurora',
    group: 'showcase',
    params: p({ opacity: 6, gradient: true, blur: 6, saturate: 180, borderOpacity: 60, borderGradient: true, radius: 24, shadowOpacity: 30, shadowBlur: 48, noise: 0, highlight: 45, refraction: 55 }),
  },
  {
    id: 'cosmic-analytics',
    name: 'Cosmic Analytics Hub',
    description: 'A deep navy, fairly opaque console with a blue rim, for data-heavy dashboards.',
    template: 'analytics',
    canvas: 'ocean',
    group: 'showcase',
    params: p({ tint: '#0f172a', opacity: 60, gradient: true, blur: 28, saturate: 200, borderColor: '#3b82f6', borderOpacity: 20, radius: 22, shadowColor: '#3b82f6', shadowOpacity: 15, shadowBlur: 35, noise: 0 }),
  },
]

export function findPreset(id: string | null | undefined): Preset | undefined {
  if (!id) return undefined
  return PRESETS.find((preset) => preset.id === id) ?? PRESETS.find((preset) => preset.id === LEGACY_IDS[id])
}

/** Preset ids used by links from the earlier (paid) version of the site. */
const LEGACY_IDS: Record<string, string> = {
  'credit-card': 'frosted-card',
  'dashboard-sidebar': 'sidebar',
  'glass-button-group': 'button-group',
  'glass-navbar': 'navbar',
  'glass-tooltip': 'tooltip',
  'glass-premium-card': 'elite-card',
  'glass-premium-modal': 'server-widget',
  'glass-premium-pricing': 'cyber-pricing',
  'glass-premium-player': 'aura-player',
  'glass-premium-wallet': 'defi-wallet',
  'glass-premium-analytics': 'cosmic-analytics',
}
