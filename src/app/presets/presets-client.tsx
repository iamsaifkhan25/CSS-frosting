'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, Copy, LayoutGrid, Paintbrush } from 'lucide-react'
import Footer from '@/components/Footer'
import CanvasBackground from '@/components/glass/CanvasBackground'
import GlassTemplate from '@/components/glass/GlassTemplate'
import { useCopy } from '@/components/generator/ExportPanel'
import { LIGHT_THEMES, toCss } from '@/lib/glass'
import { PRESETS } from '@/lib/presets'

type Filter = 'all' | 'essentials' | 'showcase'

export default function PresetsClient() {
  const [filter, setFilter] = useState<Filter>('all')
  const { copied, copy } = useCopy()
  const visible = PRESETS.filter((p) => filter === 'all' || p.group === filter)

  return (
    <div className="flex-1 bg-canvas text-white flex flex-col relative">
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none" />

      <main className="max-w-7xl mx-auto px-6 py-12 relative z-10 w-full flex-1 flex flex-col space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/5 pb-8">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 bg-white/5 border border-white/10 text-white/80 font-bold px-3 py-1 rounded-full text-xs uppercase tracking-wider">
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{PRESETS.length} presets · all free</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Presets Gallery</h1>
            <p className="text-sm text-white/70 max-w-xl">
              Hand-tuned starting points. Copy the CSS as is, or open any preset in the generator to change every value.
            </p>
          </div>

          <div role="group" aria-label="Filter presets" className="flex bg-black/45 border border-white/10 rounded-xl p-1 text-xs self-start">
            {(['all', 'essentials', 'showcase'] as const).map((f) => (
              <button
                key={f}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg font-bold uppercase transition-colors ${filter === f ? 'bg-white/10 text-white' : 'text-white/70 hover:text-white'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {visible.map((preset) => (
            <li
              key={preset.id}
              className="bg-white/[0.015] hover:bg-white/[0.03] border border-white/5 hover:border-white/15 rounded-2xl overflow-hidden flex flex-col transition-colors group"
            >
              {/* Live preview: the real template, scaled down */}
              <div className="aspect-[1.5] relative overflow-hidden bg-raised flex items-center justify-center border-b border-white/5">
                <CanvasBackground theme={preset.canvas} compact />
                <div aria-hidden className="relative scale-[0.55] transition-transform duration-300 group-hover:scale-[0.58] pointer-events-none">
                  <GlassTemplate template={preset.template} params={preset.params} ink={LIGHT_THEMES.includes(preset.canvas) ? 'dark' : 'light'} />
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-bold text-white text-base">
                      <Link href={`/presets/${preset.id}`} className="hover:underline underline-offset-4">
                        {preset.name}
                      </Link>
                    </h2>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                        preset.group === 'showcase' ? 'bg-purple-500/10 border-purple-500/25 text-purple-300' : 'bg-white/5 border-white/10 text-white/65'
                      }`}
                    >
                      {preset.group === 'showcase' ? 'Showcase' : 'Essential'}
                    </span>
                  </div>
                  <p className="text-xs text-white/70 leading-relaxed">{preset.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href={`/generator?preset=${preset.id}`}
                    className="bg-white hover:bg-white/90 text-black py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Paintbrush className="w-3.5 h-3.5" />
                    <span>Customize</span>
                  </Link>
                  <button
                    onClick={() => copy(preset.id, toCss(preset.params))}
                    className="bg-white/5 hover:bg-white/10 border border-white/10 text-white py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    {copied === preset.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span aria-live="polite">{copied === preset.id ? 'Copied' : 'Copy CSS'}</span>
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </div>
  )
}
