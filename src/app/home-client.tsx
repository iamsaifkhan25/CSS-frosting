'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, Copy, LayoutGrid, Paintbrush, Sparkles } from 'lucide-react'
import Footer from '@/components/Footer'
import CanvasBackground from '@/components/glass/CanvasBackground'
import FitToBox from '@/components/glass/FitToBox'
import GlassTemplate from '@/components/glass/GlassTemplate'
import { useCopy } from '@/components/generator/ExportPanel'
import { EXPORT_FORMATS, LIGHT_THEMES, buildDeclarations, toCss } from '@/lib/glass'
import { PRESETS, TEMPLATES, findPreset, type Preset } from '@/lib/presets'

/** Presets the hero can switch between, chosen to show the range of the engine. */
const HERO_IDS = ['frosted-card', 'liquid-lens', 'daylight-panel', 'elite-card', 'cyber-pricing', 'aura-player']
const HERO_PRESETS = HERO_IDS.map((id) => findPreset(id)).filter((p): p is Preset => !!p)

const TOOLS = [
  {
    href: '/generator',
    icon: Paintbrush,
    accent: 'bg-purple-500/10 border-purple-500/25 text-purple-300',
    title: 'Generator',
    body: `Sliders or exact values for tint, blur, edge, highlight, shadow, grain and refraction, previewed on ${TEMPLATES.length} components over dark, light, solid-colour or your own image backdrops. Undo, compare and share any design.`,
  },
  {
    href: '/presets',
    icon: LayoutGrid,
    accent: 'bg-cyan-500/10 border-cyan-500/25 text-cyan-300',
    title: 'Presets',
    body: `${PRESETS.length} hand-tuned starting points, each with its own page, live preview and ready-to-copy CSS. Open any of them in the generator to change every value.`,
  },
  {
    href: '/analyzer',
    icon: Sparkles,
    accent: 'bg-yellow-500/10 border-yellow-500/25 text-yellow-300',
    title: 'Analyzer',
    body: 'Paste CSS, Tailwind or styled-components and get a score, a checklist, a live preview and a contrast estimate, then carry the style into the generator.',
  },
]

export default function HomeClient() {
  const [active, setActive] = useState<Preset>(HERO_PRESETS[0])
  const { copied, copy } = useCopy()
  const light = LIGHT_THEMES.includes(active.canvas)
  const filter = buildDeclarations(active.params).backdropFilter

  return (
    <div className="flex-1 bg-deep relative overflow-hidden flex flex-col items-center justify-between">
      {/* Soft background glow */}
      <div aria-hidden className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-tr from-purple-600/15 to-pink-500/15 blur-[120px]" />
        <div className="absolute bottom-[10%] right-[-10%] w-[55vw] h-[55vw] rounded-full bg-gradient-to-tr from-cyan-600/15 to-blue-500/15 blur-[150px]" />
      </div>

      {/* Hero */}
      <section className="relative z-10 w-full max-w-7xl px-6 pt-14 pb-16 md:pt-20 md:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-5 flex flex-col space-y-6 text-left">
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-3 py-1 text-xs font-semibold text-white/85 w-fit">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            <span>Free, no sign-up</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.05]">
            Design{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400">glassmorphic</span> UI
            that stays readable
          </h1>

          <p className="text-base text-white/75 leading-relaxed max-w-xl">
            Tune blur, tint, edges, highlights and shadows on real components, over dark, light or your own backdrops. Check the text contrast,
            then copy the result in any of {EXPORT_FORMATS.length} formats: CSS, Tailwind, React, SCSS, design tokens and more.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/generator"
              className="bg-white hover:bg-white/90 text-black font-bold px-7 py-3.5 rounded-full text-sm transition-colors flex items-center justify-center gap-2"
            >
              <Paintbrush className="w-4 h-4" />
              Open the generator
            </Link>
            <Link
              href="/presets"
              className="bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white font-bold px-7 py-3.5 rounded-full text-sm transition-colors flex items-center justify-center gap-2"
            >
              <LayoutGrid className="w-4 h-4 text-white/85" />
              Browse presets
            </Link>
          </div>

          <dl className="grid grid-cols-3 gap-6 pt-8 border-t border-white/10 max-w-md">
            {[
              [TEMPLATES.length, 'Live components'],
              [EXPORT_FORMATS.length, 'Export formats'],
              [PRESETS.length, 'Free presets'],
            ].map(([n, label]) => (
              <div key={label} className="flex flex-col-reverse justify-end">
                <dt className="text-xs text-white/70 font-semibold uppercase tracking-wider leading-tight">{label}</dt>
                <dd className="text-2xl font-bold text-white">{n}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Live stage: the real engine and templates, not a mock-up */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-3xl border border-white/10 h-[340px] sm:h-[420px] shadow-[0_30px_80px_rgba(0,0,0,0.45)]" data-ink="light">
            <CanvasBackground theme={active.canvas} />
            <div className="absolute inset-0 p-6 sm:p-10">
              <FitToBox>
                <GlassTemplate key={active.id} template={active.template} params={active.params} ink={light ? 'dark' : 'light'} />
              </FitToBox>
            </div>
            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-black/65 backdrop-blur-md px-3 py-2">
              <code className="min-w-0 truncate font-mono text-xs text-white/85" title={`backdrop-filter: ${filter}`}>
                backdrop-filter: {filter};
              </code>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => copy('hero', toCss(active.params))}
                  className="flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1.5 text-xs font-semibold text-white"
                >
                  {copied === 'hero' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  <span aria-live="polite">{copied === 'hero' ? 'Copied' : 'Copy CSS'}</span>
                </button>
                <Link
                  href={`/generator?preset=${active.id}`}
                  className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-black hover:bg-white/90"
                >
                  Customize
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          <div role="group" aria-label="Try a preset" className="flex flex-wrap gap-2">
            {HERO_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={active.id === p.id}
                onClick={() => setActive(p)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active.id === p.id ? 'bg-white text-black border-white' : 'border-white/15 text-white/80 hover:bg-white/5 hover:text-white'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
          <p className="text-sm text-white/70">{active.description}</p>
        </div>
      </section>

      {/* Tools */}
      <section className="w-full bg-panel border-t border-white/10 relative z-10 py-16 px-6">
        <div className="max-w-7xl mx-auto flex flex-col space-y-10">
          <div className="text-center space-y-3">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">Three tools, one engine</h2>
            <p className="text-sm md:text-base text-white/70 max-w-xl mx-auto">
              Design it, start from a preset, or check code you already have. All three share the same engine, so what you see is what you copy.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TOOLS.map(({ href, icon: Icon, accent, title, body }) => (
              <Link
                key={href}
                href={href}
                className="group bg-white/[0.02] border border-white/10 rounded-2xl p-6 flex flex-col gap-4 hover:border-white/20 hover:bg-white/[0.04] transition-colors"
              >
                <div className={`border p-3 rounded-xl w-fit ${accent}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-white text-lg flex items-center gap-1.5">
                  {title}
                  <ArrowRight className="w-4 h-4 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                </h3>
                <p className="text-sm text-white/70 leading-relaxed">{body}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Short, accurate guide to the technique */}
      <section className="w-full bg-deep border-t border-white/5 relative z-10 py-24 px-6">
        <div className="max-w-4xl mx-auto flex flex-col space-y-12">
          <div className="border-b border-white/10 pb-8">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">How CSS glassmorphism works</h2>
            <p className="mt-6 text-base text-white/75 leading-relaxed">
              Glassmorphism is the frosted-glass look used in macOS, iOS and Windows Fluent: a translucent panel that blurs whatever sits
              behind it. In CSS it comes down to four properties working together. Here is what each does and what to watch out for.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-sm text-white/75 leading-relaxed">
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white">The four ingredients</h3>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong className="text-white">A translucent fill.</strong> Usually <code className="text-purple-300">rgba(255, 255, 255, 0.1)</code> or
                  similar. Around 5–25% reads as glass on dark pages; light pages need more, around 30–50%.
                </li>
                <li>
                  <strong className="text-white">Backdrop blur.</strong> <code className="text-purple-300">backdrop-filter: blur(16px)</code> blurs the content
                  behind the element, not the element itself. This is what makes it frosted.
                </li>
                <li>
                  <strong className="text-white">A light edge.</strong> A 1px border at low white opacity catches the light and separates the panel from a
                  background of a similar colour. A gradient rim or an inset highlight adds depth.
                </li>
                <li>
                  <strong className="text-white">A soft shadow.</strong> A wide, faint <code className="text-purple-300">box-shadow</code> lifts the panel and
                  gives the page some depth.
                </li>
              </ul>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white">Browser support and fallbacks</h3>
              <p>
                Every current browser supports <code className="text-purple-300">backdrop-filter</code>. Safari before version 18 needs the
                <code className="text-purple-300"> -webkit-backdrop-filter</code> prefix as well, which every export here includes.
              </p>
              <p>
                For anything older, put a more opaque background in an <code className="text-purple-300">@supports not (backdrop-filter: blur(1px))</code>{' '}
                block so text stays readable. The CSS export can add that fallback for you.
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white">Readability</h3>
              <p>
                Glass sits on top of other content, so text contrast changes with whatever is behind it. More blur and a slightly denser fill
                both help. The generator and analyzer estimate WCAG contrast against the backdrop you pick, including your own image, but always
                check against your real background.
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white">Performance</h3>
              <p>
                Each blurred element is composited separately by the GPU. A few panels are fine; dozens of overlapping ones, or very large blur
                radii, can make scrolling stutter on low-end phones. Blur values above about 40px rarely look different, so keep them modest.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
