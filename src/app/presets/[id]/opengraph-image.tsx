import { ImageResponse } from 'next/og'
import { buildDeclarations, hexToRgb, LIGHT_THEMES, type CanvasTheme } from '@/lib/glass'
import { PRESETS } from '@/lib/presets'

export const alt = 'Glassmorphism preset preview'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const dynamic = 'force-static'

export function generateStaticParams() {
  return PRESETS.map((p) => ({ id: p.id }))
}

/** Backdrops approximated with gradients: the image renderer has no backdrop-filter. */
const SCENE: Record<CanvasTheme, string> = {
  aurora: 'linear-gradient(135deg, #0e7490 0%, #1e1b4b 45%, #86198f 100%)',
  sunset: 'linear-gradient(135deg, #9a3412 0%, #3a1708 55%, #0a0a0a 100%)',
  ocean: 'linear-gradient(135deg, #0f766e 0%, #06283b 55%, #020617 100%)',
  cyberpunk: 'linear-gradient(135deg, #a21caf 0%, #2b0b38 55%, #0e7490 100%)',
  daylight: 'linear-gradient(135deg, #bae6fd 0%, #f5f3ff 50%, #fbcfe8 100%)',
  paper: 'linear-gradient(135deg, #fed7aa 0%, #f3ede2 50%, #99f6e4 100%)',
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const preset = PRESETS.find((p) => p.id === id) ?? PRESETS[0]
  const d = buildDeclarations(preset.params)
  const light = LIGHT_THEMES.includes(preset.canvas)
  const ink = light ? '#0b0b12' : '#ffffff'
  const { r, g, b } = hexToRgb(preset.params.tint)
  // Without backdrop blur, a slightly denser fill keeps the panel reading as glass.
  const alpha = Math.min(0.75, preset.params.opacity / 100 + 0.12)
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: SCENE[preset.canvas] }}>
        <div style={{ position: 'absolute', top: 90, left: 160, width: 260, height: 260, borderRadius: 999, background: light ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.22)' }} />
        <div style={{ position: 'absolute', bottom: 80, right: 170, width: 180, height: 180, borderRadius: 40, background: light ? 'rgba(15,23,42,0.14)' : 'rgba(255,255,255,0.16)' }} />
        <div
          style={{
            width: 760,
            height: 400,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: 56,
            borderRadius: Math.max(preset.params.radius * 1.6, 24),
            background: `rgba(${r}, ${g}, ${b}, ${alpha})`,
            border: d.border === 'none' ? `1.5px solid rgba(255,255,255,0.45)` : d.border,
            boxShadow: '0 30px 80px rgba(0,0,0,0.35)',
            color: ink,
          }}
        >
          <div style={{ display: 'flex', fontSize: 26, letterSpacing: 4, opacity: 0.8 }}>CSS FROSTING · PRESET</div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 72, fontWeight: 700, lineHeight: 1.05 }}>{preset.name}</div>
            <div style={{ display: 'flex', fontSize: 28, marginTop: 18, opacity: 0.85 }}>{`backdrop-filter: ${d.backdropFilter}`}</div>
          </div>
        </div>
      </div>
    ),
    size,
  )
}
