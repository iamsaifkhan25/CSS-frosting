'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Eye, Link2 } from 'lucide-react'
import CanvasBackground from '@/components/glass/CanvasBackground'
import FitToBox from '@/components/glass/FitToBox'
import GlassTemplate from '@/components/glass/GlassTemplate'
import ControlPanel from '@/components/generator/ControlPanel'
import ExportPanel, { useCopy } from '@/components/generator/ExportPanel'
import {
  CANVAS_THEMES,
  DEFAULT_PARAMS,
  decodeParams,
  encodeParams,
  estimateReadability,
  toReactStyle,
  type CanvasTheme,
  type GlassParams,
} from '@/lib/glass'
import { findPreset, isTemplateId, type Preset, type TemplateId } from '@/lib/presets'

type Viewport = 'free' | 'mobile' | 'tablet' | 'desktop'
type Dock = 'left' | 'right' | 'presentation'

const VIEWPORTS: Record<Exclude<Viewport, 'free'>, { width: number; height: number }> = {
  mobile: { width: 340, height: 500 },
  tablet: { width: 580, height: 400 },
  desktop: { width: 720, height: 420 },
}

const segBtn = (active: boolean) =>
  `px-2.5 py-1 rounded-md font-bold uppercase transition-colors ${active ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white'}`

function randomParams(): GlassParams {
  const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
  const int = (lo: number, hi: number) => Math.floor(Math.random() * (hi - lo + 1)) + lo
  const tint = pick(['#ffffff', '#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#0f172a'])
  return {
    tint,
    opacity: int(5, 40),
    gradient: Math.random() > 0.5,
    blur: int(6, 30),
    saturate: int(90, 220),
    borderWidth: pick([0.5, 1, 1, 1.5, 2]),
    borderColor: Math.random() > 0.5 ? '#ffffff' : tint,
    borderOpacity: int(10, 40),
    radius: int(8, 28),
    shadowColor: pick(['#000000', '#000000', tint]),
    shadowOpacity: int(10, 45),
    shadowBlur: int(16, 60),
    noise: int(0, 8),
  }
}

export default function GeneratorClient() {
  const [params, setParams] = useState<GlassParams>(DEFAULT_PARAMS)
  const [template, setTemplate] = useState<TemplateId>('card')
  const [canvas, setCanvas] = useState<CanvasTheme>('aurora')
  const [viewport, setViewport] = useState<Viewport>('free')
  const [freeSize, setFreeSize] = useState({ width: 460, height: 320 })
  const [dock, setDock] = useState<Dock>('left')
  const { copied, copy } = useCopy()
  const hydrated = useRef(false)

  // Load state from a share link (#…), or from ?preset= links on the Presets page.
  useEffect(() => {
    const url = new URL(window.location.href)
    const hash = url.hash.slice(1)
    const preset = findPreset(url.searchParams.get('preset') ?? url.searchParams.get('comp'))
    // Defer to the next frame so this initial sync doesn't cascade renders inside the effect.
    const frame = requestAnimationFrame(() => {
      if (hash) {
        const q = new URLSearchParams(hash)
        setParams(decodeParams(hash))
        const t = q.get('t')
        if (isTemplateId(t)) setTemplate(t)
        const bg = q.get('bg') as CanvasTheme | null
        if (bg && CANVAS_THEMES.includes(bg)) setCanvas(bg)
      } else if (preset) {
        setParams(preset.params)
        setTemplate(preset.template)
        setCanvas(preset.canvas)
      }
      hydrated.current = true
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const shareHash = encodeParams(params, { t: template, bg: canvas })

  // Keep the address bar in sync so the URL is always shareable.
  useEffect(() => {
    if (!hydrated.current) return
    const id = setTimeout(() => {
      window.history.replaceState(null, '', `${window.location.pathname}#${shareHash}`)
    }, 150)
    return () => clearTimeout(id)
  }, [shareHash])

  const setParam = useCallback(<K extends keyof GlassParams>(key: K, value: GlassParams[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }))
  }, [])

  const applyPreset = useCallback((preset: Pick<Preset, 'params' | 'template' | 'canvas'>) => {
    setParams(preset.params)
    setTemplate(preset.template)
    setCanvas(preset.canvas)
  }, [])

  const size = viewport === 'free' ? freeSize : VIEWPORTS[viewport]
  const readability = estimateReadability(params, canvas)
  const style = toReactStyle(params)

  const panel = (side: 'left' | 'right') => (
    <aside
      aria-label="Style controls"
      className={`order-2 lg:order-none lg:col-span-4 bg-[#080808] border-white/10 p-5 lg:overflow-y-auto lg:h-[calc(100vh-4rem)] ${
        side === 'left' ? 'lg:border-r' : 'lg:border-l'
      }`}
    >
      <ControlPanel
        params={params}
        setParam={setParam}
        template={template}
        canvas={canvas}
        onTemplate={setTemplate}
        onApply={applyPreset}
        onRandomize={() => setParams(randomParams())}
        onReset={() => setParams(DEFAULT_PARAMS)}
      />
    </aside>
  )

  return (
    <div className="flex-1 bg-[#0a0a0a] text-white flex flex-col">
      <h1 className="sr-only">Glassmorphism generator</h1>
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {dock === 'left' && panel('left')}

        {/* On mobile this wrapper dissolves (display: contents) so the preview can sit
            first and stay sticky while the controls scroll underneath. */}
        <div className={`contents lg:flex lg:flex-col lg:h-[calc(100vh-4rem)] lg:overflow-y-auto ${dock === 'presentation' ? 'lg:col-span-12' : 'lg:col-span-8'}`}>
          <section aria-label="Live preview" className="order-1 lg:order-none sticky top-16 z-20 lg:static flex flex-col h-[52vh] min-h-[340px] lg:h-auto lg:min-h-[520px] lg:flex-1 border-b border-white/10">
            {/* Toolbar */}
            <div className="bg-[#0c0c0c] border-b border-white/10 px-4 py-2.5 flex items-center justify-between flex-wrap gap-x-4 gap-y-2 text-[10px]">
              <div className="hidden lg:flex items-center gap-2">
                <span className="uppercase tracking-wider text-white/50 font-semibold">Viewport</span>
                <div className="flex bg-black/45 border border-white/10 rounded-lg p-0.5">
                  {(['free', 'mobile', 'tablet', 'desktop'] as const).map((v) => (
                    <button key={v} aria-pressed={viewport === v} onClick={() => setViewport(v)} className={segBtn(viewport === v)}>
                      {v}
                    </button>
                  ))}
                </div>
                {viewport === 'free' && (
                  <div className="flex items-center gap-2 ml-1">
                    <label className="flex items-center gap-1 text-white/50 font-mono">
                      W
                      <input type="range" min={280} max={800} value={freeSize.width} onChange={(e) => setFreeSize((s) => ({ ...s, width: Number(e.target.value) }))} className="w-16 accent-white" />
                    </label>
                    <label className="flex items-center gap-1 text-white/50 font-mono">
                      H
                      <input type="range" min={200} max={600} value={freeSize.height} onChange={(e) => setFreeSize((s) => ({ ...s, height: Number(e.target.value) }))} className="w-16 accent-white" />
                    </label>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="uppercase tracking-wider text-white/50 font-semibold">Backdrop</span>
                <div className="flex bg-black/45 border border-white/10 rounded-lg p-0.5">
                  {CANVAS_THEMES.map((t) => (
                    <button key={t} aria-pressed={canvas === t} onClick={() => setCanvas(t)} className={segBtn(canvas === t)}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="hidden lg:flex bg-black/45 border border-white/10 rounded-lg p-0.5" role="group" aria-label="Controls position">
                  {(['left', 'right', 'presentation'] as const).map((d) => (
                    <button key={d} aria-pressed={dock === d} onClick={() => setDock(d)} className={segBtn(dock === d)}>
                      {d === 'presentation' ? 'Focus' : d}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => copy('share', `${window.location.origin}/generator#${shareHash}`)}
                  className="flex items-center gap-1.5 bg-white text-black font-bold rounded-lg px-2.5 py-1.5 hover:bg-white/90"
                >
                  {copied === 'share' ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                  <span aria-live="polite">{copied === 'share' ? 'Link copied' : 'Share'}</span>
                </button>
              </div>
            </div>

            {/* Canvas */}
            <div className="flex-1 min-h-0 relative overflow-hidden flex items-center justify-center px-4 pt-4 pb-11 lg:p-8">
              <CanvasBackground theme={canvas} />
              <div
                style={{ width: size.width, height: size.height, maxWidth: '100%', maxHeight: '100%' }}
                className="relative z-10 border border-dashed border-white/20 rounded-2xl flex items-center justify-center p-4 transition-[width,height] duration-300"
              >
                <span className="hidden lg:block absolute -top-5 left-0 text-[10px] font-mono text-white/45">
                  {size.width} × {size.height}
                </span>
                <FitToBox>
                  <GlassTemplate key={template} template={template} style={style} noise={params.noise} editable />
                </FitToBox>
              </div>
              <div
                className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5 rounded-full bg-black/60 border border-white/10 px-2.5 py-1 text-[10px] text-white/75 backdrop-blur"
                title="Estimated contrast of white or black text on this glass over the current backdrop (WCAG 2.1). Real contrast varies across the blurred background."
              >
                <Eye className="w-3 h-3" />
                <span>
                  Text contrast ≈ <strong className="text-white">{readability.ratio}:1</strong>
                </span>
                <span
                  className={`font-bold ${
                    readability.level === 'Fail' ? 'text-red-400' : readability.level === 'AA Large' ? 'text-amber-300' : 'text-emerald-300'
                  }`}
                >
                  {readability.level}
                </span>
              </div>
            </div>
          </section>

          <div className="order-3 lg:order-none">
            <ExportPanel params={params} />
          </div>
        </div>

        {dock === 'right' && panel('right')}
        {dock === 'presentation' && <div className="order-2 lg:hidden">{panel('left')}</div>}
      </main>
      <noscript>
        <p className="p-6 text-sm text-white/70">The generator needs JavaScript to run.</p>
      </noscript>
    </div>
  )
}
