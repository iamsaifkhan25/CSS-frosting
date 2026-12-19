'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeftRight, Check, Code2, Columns2, Eye, Keyboard, Link2, MoreHorizontal, Redo2, Share2, Undo2, X } from 'lucide-react'
import CanvasBackground from '@/components/glass/CanvasBackground'
import FitToBox from '@/components/glass/FitToBox'
import GlassTemplate from '@/components/glass/GlassTemplate'
import BackdropPicker, { backdropLabel, backdropSwatch } from '@/components/generator/BackdropPicker'
import ControlPanel from '@/components/generator/ControlPanel'
import ExportPanel, { useCopy } from '@/components/generator/ExportPanel'
import Popover from '@/components/ui/Popover'
import {
  DEFAULT_BACKDROP,
  DEFAULT_PARAMS,
  backdropAverage,
  decodeBackdrop,
  decodeParams,
  encodeBackdrop,
  encodeParams,
  estimateReadability,
  type Backdrop,
  type GlassParams,
  type Readability,
} from '@/lib/glass'
import { findPreset, isTemplateId, type Preset, type TemplateId } from '@/lib/presets'
import { useHistoryState } from '@/lib/use-history'

type Viewport = 'free' | 'mobile' | 'tablet' | 'desktop'
type Dock = 'left' | 'right' | 'presentation'

interface Design {
  params: GlassParams
  template: TemplateId
}

const VIEWPORTS: Record<Exclude<Viewport, 'free'>, { width: number; height: number }> = {
  mobile: { width: 340, height: 500 },
  tablet: { width: 580, height: 400 },
  desktop: { width: 720, height: 420 },
}

const segBtn = (active: boolean) =>
  `px-2.5 py-1 rounded-md font-bold uppercase transition-colors ${active ? 'bg-white/10 text-white' : 'text-white/70 hover:text-white'}`
const iconBtn =
  'flex items-center gap-1.5 rounded-lg border border-white/10 px-2 py-1.5 font-semibold text-white/80 hover:bg-white/5 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent'

const SHORTCUTS: [string, string][] = [
  ['Ctrl/⌘ + Z', 'Undo'],
  ['Ctrl/⌘ + Shift + Z, Ctrl + Y', 'Redo'],
  ['C', 'Compare with a pinned version'],
  ['R', 'Randomize'],
]

function randomParams(): GlassParams {
  const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
  const int = (lo: number, hi: number) => Math.floor(Math.random() * (hi - lo + 1)) + lo
  const tint = pick(['#ffffff', '#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#0f172a'])
  return {
    ...DEFAULT_PARAMS,
    tint,
    opacity: int(5, 40),
    gradient: Math.random() > 0.5,
    gradientAngle: pick([90, 135, 135, 160, 180]),
    blur: int(6, 30),
    saturate: int(90, 220),
    borderWidth: pick([0.5, 1, 1, 1.5, 2]),
    borderColor: Math.random() > 0.5 ? '#ffffff' : tint,
    borderOpacity: int(10, 40),
    borderGradient: Math.random() > 0.6,
    radius: int(8, 28),
    shadowColor: pick(['#000000', '#000000', tint]),
    shadowOpacity: int(10, 45),
    shadowBlur: int(16, 60),
    noise: int(0, 8),
    highlight: pick([0, 0, 15, 30]),
  }
}

/** Is a keyboard event aimed at a field where letters and Ctrl+Z mean typing? */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true
  return target instanceof HTMLInputElement && !['range', 'checkbox', 'radio', 'button', 'color'].includes(target.type)
}

function ContrastBadge({ readability, className = '' }: { readability: Readability | null; className?: string }) {
  return (
    <div
      className={`flex items-center gap-1.5 rounded-full bg-black/70 border border-white/15 px-2.5 py-1 text-xs text-white/85 backdrop-blur ${className}`}
      data-ink="light"
      title="Estimated contrast of the preview's text on this glass over the current backdrop (WCAG 2.1). Real contrast varies across the blurred background."
    >
      <Eye className="w-3.5 h-3.5" />
      {readability ? (
        <>
          <span>
            Text contrast ≈ <strong className="text-white">{readability.ratio}:1</strong>
          </span>
          <span
            className={`font-bold ${
              readability.level === 'Fail' ? 'text-red-300' : readability.level === 'AA Large' ? 'text-amber-300' : 'text-emerald-300'
            }`}
          >
            {readability.level}
          </span>
        </>
      ) : (
        <span>Contrast can&apos;t be estimated for this image</span>
      )}
    </div>
  )
}

export default function GeneratorClient() {
  const history = useHistoryState<Design>({ params: DEFAULT_PARAMS, template: 'card' })
  const { params, template } = history.value
  const [backdrop, setBackdrop] = useState<Backdrop>(DEFAULT_BACKDROP)
  const [viewport, setViewport] = useState<Viewport>('free')
  const [freeSize, setFreeSize] = useState({ width: 460, height: 320 })
  const [dock, setDock] = useState<Dock>('left')
  const [pinned, setPinned] = useState<Design | null>(null)
  const { copied, copy } = useCopy()
  const hydrated = useRef(false)
  const { set: setDesign, replace, undo, redo } = history

  // Load state from a share link (#…), or from ?preset= links on the Presets page.
  useEffect(() => {
    const url = new URL(window.location.href)
    const hash = url.hash.slice(1)
    const preset = findPreset(url.searchParams.get('preset') ?? url.searchParams.get('comp'))
    // Defer to the next frame so this initial sync doesn't cascade renders inside the effect.
    const frame = requestAnimationFrame(() => {
      if (hash) {
        const q = new URLSearchParams(hash)
        const t = q.get('t')
        replace({ params: decodeParams(hash), template: isTemplateId(t) ? t : 'card' })
        const bg = decodeBackdrop(q)
        if (bg) setBackdrop(bg)
      } else if (preset) {
        replace({ params: preset.params, template: preset.template })
        setBackdrop({ kind: 'theme', theme: preset.canvas })
      }
      hydrated.current = true
    })
    return () => cancelAnimationFrame(frame)
  }, [replace])

  const shareHash = encodeParams(params, { t: template, ...encodeBackdrop(backdrop) })

  // Keep the address bar in sync so the URL is always shareable.
  useEffect(() => {
    if (!hydrated.current) return
    const id = setTimeout(() => {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${shareHash}`)
    }, 150)
    return () => clearTimeout(id)
  }, [shareHash])

  const setParam = useCallback(
    <K extends keyof GlassParams>(key: K, value: GlassParams[K]) => {
      setDesign((d) => ({ ...d, params: { ...d.params, [key]: value } }), key)
    },
    [setDesign],
  )

  const applyPreset = useCallback(
    (preset: Pick<Preset, 'params' | 'template' | 'canvas'>) => {
      setDesign({ params: { ...DEFAULT_PARAMS, ...preset.params }, template: preset.template })
      setBackdrop({ kind: 'theme', theme: preset.canvas })
    },
    [setDesign],
  )

  const randomize = useCallback(() => setDesign((d) => ({ ...d, params: randomParams() })), [setDesign])
  const toggleCompare = useCallback(() => setPinned((p) => (p ? null : history.value)), [history.value])

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && !e.altKey && e.key.toLowerCase() === 'z') {
        if (isTyping(e.target)) return
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (mod && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'y') {
        if (isTyping(e.target)) return
        e.preventDefault()
        redo()
      } else if (!mod && !e.altKey && !isTyping(e.target)) {
        if (e.key === 'c' || e.key === 'C') toggleCompare()
        else if (e.key === 'r' || e.key === 'R') randomize()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo, toggleCompare, randomize])

  const size = viewport === 'free' ? freeSize : VIEWPORTS[viewport]
  const average = backdropAverage(backdrop)
  const readability = average ? estimateReadability(params, average) : null
  const inkFor = (p: GlassParams) => (average && estimateReadability(p, average).textColor === 'black' ? 'dark' : 'light')
  const embedCode = () =>
    `<iframe src="${window.location.origin}/embed#${shareHash}" width="480" height="360" style="border:0;border-radius:16px;max-width:100%" title="Glass design made with CSS Frosting" loading="lazy"></iframe>`

  // Both scroll areas are positioned so absolutely positioned children (sr-only
  // labels, toggles) are clipped by them instead of stretching the page.
  const panel = (side: 'left' | 'right') => (
    <aside
      aria-label="Style controls"
      className={`relative order-2 lg:order-none lg:col-span-4 bg-panel border-white/10 p-5 lg:overflow-y-auto lg:h-[calc(100vh-4rem)] ${
        side === 'left' ? 'lg:border-r' : 'lg:border-l'
      }`}
    >
      <ControlPanel
        params={params}
        setParam={setParam}
        template={template}
        backdrop={backdrop}
        onTemplate={(t) => setDesign((d) => ({ ...d, template: t }))}
        onApply={applyPreset}
        onRandomize={randomize}
        onReset={() => setDesign((d) => ({ ...d, params: DEFAULT_PARAMS }))}
      />
    </aside>
  )

  const preview = (design: Design, key: string) => (
    <FitToBox>
      <GlassTemplate key={`${key}-${design.template}`} template={design.template} params={design.params} ink={inkFor(design.params)} editable={key === 'b'} />
    </FitToBox>
  )

  return (
    <div className="flex-1 bg-canvas text-white flex flex-col">
      <h1 className="sr-only">Glassmorphism generator</h1>
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {dock === 'left' && panel('left')}

        {/* On mobile this wrapper dissolves (display: contents) so the preview can sit
            first and stay sticky while the controls scroll underneath. */}
        <div className={`contents lg:relative lg:flex lg:flex-col lg:h-[calc(100vh-4rem)] lg:overflow-y-auto ${dock === 'presentation' ? 'lg:col-span-12' : 'lg:col-span-8'}`}>
          <section aria-label="Live preview" className="order-1 lg:order-none sticky top-16 z-20 lg:static flex flex-col h-[56vh] min-h-[360px] lg:h-auto lg:min-h-[520px] lg:flex-1 border-b border-white/10">
            {/* Toolbar: one row on desktop */}
            <div className="relative z-30 bg-panel-2 border-b border-white/10 px-3 py-2 flex items-center gap-2 text-xs">
              <div className="hidden xl:flex items-center gap-1.5" role="group" aria-label="Viewport">
                <div className="flex bg-black/45 border border-white/10 rounded-lg p-0.5">
                  {(['free', 'mobile', 'tablet', 'desktop'] as const).map((v) => (
                    <button key={v} type="button" aria-pressed={viewport === v} onClick={() => setViewport(v)} className={segBtn(viewport === v)}>
                      {v}
                    </button>
                  ))}
                </div>
                {viewport === 'free' && (
                  <Popover
                    label="Preview size"
                    buttonLabel={`Preview size ${freeSize.width} by ${freeSize.height}`}
                    button={<span className="font-mono">{freeSize.width}×{freeSize.height}</span>}
                    buttonClassName={iconBtn}
                  >
                    <div className="w-56 space-y-3">
                      {(['width', 'height'] as const).map((dim) => (
                        <label key={dim} className="flex items-center justify-between gap-3 text-white/75 capitalize">
                          {dim}
                          <input
                            type="range"
                            min={dim === 'width' ? 280 : 200}
                            max={dim === 'width' ? 800 : 600}
                            value={freeSize[dim]}
                            onChange={(e) => setFreeSize((s) => ({ ...s, [dim]: Number(e.target.value) }))}
                            className="w-32 accent-white"
                          />
                          <span className="w-10 text-right font-mono">{freeSize[dim]}</span>
                        </label>
                      ))}
                    </div>
                  </Popover>
                )}
              </div>

              <Popover
                label="Backdrop"
                buttonLabel={`Backdrop: ${backdropLabel(backdrop)}`}
                buttonClassName={iconBtn}
                button={
                  <>
                    <span aria-hidden className="h-4 w-4 rounded-full border border-white/25" style={{ background: backdropSwatch(backdrop) }} />
                    <span className="capitalize hidden sm:inline">{backdropLabel(backdrop)}</span>
                  </>
                }
              >
                <BackdropPicker value={backdrop} onChange={setBackdrop} />
              </Popover>

              <div className="ml-auto flex items-center gap-1.5">
                <button type="button" onClick={undo} disabled={!history.canUndo} aria-label="Undo" title="Undo (Ctrl/⌘ + Z)" className={iconBtn}>
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={redo} disabled={!history.canRedo} aria-label="Redo" title="Redo (Ctrl/⌘ + Shift + Z)" className={iconBtn}>
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={toggleCompare}
                  aria-pressed={!!pinned}
                  aria-label="Compare"
                  title="Pin this version and compare your changes with it (C)"
                  className={`${iconBtn} ${pinned ? 'bg-white/10 text-white border-white/25' : ''}`}
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{pinned ? 'Comparing' : 'Compare'}</span>
                </button>

                <Popover label="More options" buttonLabel="More options" button={<MoreHorizontal className="w-3.5 h-3.5" />} buttonClassName={iconBtn} align="right">
                  <div className="w-64 space-y-3">
                    <div className="hidden lg:block">
                      <p className="mb-2 font-semibold text-white/75">Controls position</p>
                      <div className="flex bg-black/45 border border-white/10 rounded-lg p-0.5 w-fit" role="group" aria-label="Controls position">
                        {(['left', 'right', 'presentation'] as const).map((d) => (
                          <button key={d} type="button" aria-pressed={dock === d} onClick={() => setDock(d)} className={segBtn(dock === d)}>
                            {d === 'presentation' ? 'Focus' : d}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="lg:border-t lg:border-white/10 lg:pt-3">
                      <p className="mb-2 flex items-center gap-1.5 font-semibold text-white/75">
                        <Keyboard className="w-3.5 h-3.5" /> Keyboard shortcuts
                      </p>
                      <dl className="space-y-1.5">
                        {SHORTCUTS.map(([keys, action]) => (
                          <div key={action} className="flex justify-between gap-3">
                            <dt className="font-mono text-white/85">{keys}</dt>
                            <dd className="text-white/70 text-right">{action}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                </Popover>

                <Popover
                  label="Share"
                  align="right"
                  buttonClassName="flex items-center gap-1.5 bg-white text-black font-bold rounded-lg px-2.5 py-1.5 hover:bg-white/90"
                  button={
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      Share
                    </>
                  }
                >
                  <div className="w-64 space-y-2">
                    <button
                      type="button"
                      onClick={() => copy('share', `${window.location.origin}/generator#${shareHash}`)}
                      className="flex w-full items-center gap-2 rounded-lg border border-white/10 px-3 py-2 font-semibold text-white/85 hover:bg-white/5"
                    >
                      {copied === 'share' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Link2 className="w-3.5 h-3.5" />}
                      <span aria-live="polite">{copied === 'share' ? 'Link copied' : 'Copy link'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copy('embed', embedCode())}
                      className="flex w-full items-center gap-2 rounded-lg border border-white/10 px-3 py-2 font-semibold text-white/85 hover:bg-white/5"
                    >
                      {copied === 'embed' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Code2 className="w-3.5 h-3.5" />}
                      <span aria-live="polite">{copied === 'embed' ? 'Embed code copied' : 'Copy embed code'}</span>
                    </button>
                    <p className="leading-relaxed text-white/70">
                      The embed is a small live card with a &ldquo;Made with CSS Frosting&rdquo; link.
                      {backdrop.kind === 'image' && !backdrop.fromUrl && ' Uploaded images stay on your device, so links use the default scene.'}
                    </p>
                  </div>
                </Popover>
              </div>
            </div>

            {/* Canvas */}
            <div className="flex-1 min-h-0 relative overflow-hidden flex items-center justify-center px-4 pt-4 pb-12 lg:p-8">
              <CanvasBackground theme={backdrop} />
              {pinned ? (
                <div className="relative z-10 grid h-full w-full grid-cols-2 gap-3 lg:gap-6">
                  {(
                    [
                      ['A', 'Pinned', pinned, 'a'],
                      ['B', 'Current', history.value, 'b'],
                    ] as const
                  ).map(([letter, label, design, key]) => (
                    <figure key={key} className="relative flex min-h-0 flex-col rounded-2xl border border-dashed border-white/25 p-3" data-ink="light">
                      <figcaption className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-white/85">
                        <span className="rounded bg-black/60 px-1.5 py-0.5 font-mono text-white">{letter}</span>
                        {label}
                      </figcaption>
                      <div className="min-h-0 flex-1">{preview(design, key)}</div>
                    </figure>
                  ))}
                  <div className="absolute left-1/2 top-2 flex -translate-x-1/2 gap-1.5" data-ink="light">
                    <button type="button" onClick={() => {
                        setPinned(history.value)
                        setDesign(pinned)
                      }} className="flex items-center gap-1 rounded-full border border-white/20 bg-black/70 px-2.5 py-1 text-xs font-semibold text-white hover:bg-black/80">
                      <ArrowLeftRight className="w-3.5 h-3.5" /> Swap
                    </button>
                    <button type="button" onClick={() => setPinned(null)} className="flex items-center gap-1 rounded-full border border-white/20 bg-black/70 px-2.5 py-1 text-xs font-semibold text-white hover:bg-black/80">
                      <X className="w-3.5 h-3.5" /> Done
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  style={{ width: size.width, height: size.height, maxWidth: '100%', maxHeight: '100%' }}
                  className="relative z-10 border border-dashed border-white/25 rounded-2xl flex items-center justify-center p-4 transition-[width,height] duration-300"
                  data-ink="light"
                >
                  {preview(history.value, 'b')}
                </div>
              )}
              <ContrastBadge readability={readability} className="absolute bottom-3 left-3 z-10" />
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
