'use client'

import Link from 'next/link'
import { ArrowLeft, Paintbrush } from 'lucide-react'
import Footer from '@/components/Footer'
import CanvasBackground from '@/components/glass/CanvasBackground'
import FitToBox from '@/components/glass/FitToBox'
import GlassTemplate from '@/components/glass/GlassTemplate'
import ExportPanel from '@/components/generator/ExportPanel'
import { LIGHT_THEMES, estimateReadability } from '@/lib/glass'
import { PRESETS, TEMPLATES } from '@/lib/presets'

export default function PresetDetail({ id }: { id: string }) {
  const preset = PRESETS.find((p) => p.id === id)!
  const light = LIGHT_THEMES.includes(preset.canvas)
  const readability = estimateReadability(preset.params, preset.canvas)
  const template = TEMPLATES.find((t) => t.id === preset.template)?.name ?? preset.template
  const related = PRESETS.filter((p) => p.id !== preset.id && p.group === preset.group).slice(0, 3)
  const p = preset.params
  const facts: [string, string][] = [
    ['Fill', `${p.tint.toUpperCase()} at ${p.opacity}%${p.gradient ? `, ${p.gradientAngle}° sheen` : ''}`],
    ['Blur', `${p.blur}px, saturation ${p.saturate}%`],
    ['Edge', p.borderWidth ? `${p.borderWidth}px at ${p.borderOpacity}%${p.borderGradient ? ', gradient rim' : ''}` : 'None'],
    ['Radius', `${p.radius}px`],
    ['Shadow', p.shadowOpacity ? `${p.shadowBlur}px at ${p.shadowOpacity}%` : 'None'],
    ['Extras', [p.highlight && `highlight ${p.highlight}%`, p.noise && `grain ${p.noise}%`, p.refraction && `refraction ${p.refraction}% (Chromium)`].filter(Boolean).join(', ') || 'None'],
    ['Text contrast', `≈ ${readability.ratio}:1 (${readability.level}) with ${readability.textColor} text on the ${preset.canvas} backdrop`],
  ]

  return (
    <div className="flex-1 bg-canvas text-white flex flex-col">
      <main className="max-w-7xl mx-auto px-6 py-10 w-full flex-1 flex flex-col gap-8">
        <Link href="/presets" className="flex items-center gap-1.5 text-sm text-white/75 hover:text-white w-fit">
          <ArrowLeft className="w-4 h-4" />
          All presets
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-white/10 h-[360px] md:h-[440px]" data-ink="light">
            <CanvasBackground theme={preset.canvas} />
            <div className="absolute inset-0 p-8">
              <FitToBox>
                <GlassTemplate template={preset.template} params={preset.params} ink={light ? 'dark' : 'light'} />
              </FitToBox>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-bold uppercase tracking-wider text-purple-300">
              {preset.group === 'showcase' ? 'Showcase' : 'Essential'} preset · {template}
            </p>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">{preset.name}</h1>
            <p className="text-base text-white/75 leading-relaxed">{preset.description}</p>
            <dl className="divide-y divide-white/10 border-y border-white/10 text-sm">
              {facts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2">
                  <dt className="text-white/70">{k}</dt>
                  <dd className="text-right text-white/90">{v}</dd>
                </div>
              ))}
            </dl>
            <Link
              href={`/generator?preset=${preset.id}`}
              className="inline-flex items-center gap-2 bg-white hover:bg-white/90 text-black font-bold px-5 py-3 rounded-xl text-sm"
            >
              <Paintbrush className="w-4 h-4" />
              Customize in the generator
            </Link>
          </div>
        </div>

        <section aria-labelledby="code" className="rounded-2xl border border-white/10 overflow-hidden">
          <h2 id="code" className="px-6 pt-5 text-lg font-bold">
            Code
          </h2>
          <ExportPanel params={preset.params} />
        </section>

        {related.length > 0 && (
          <section aria-labelledby="related" className="space-y-4">
            <h2 id="related" className="text-lg font-bold">
              More {preset.group === 'showcase' ? 'showcase' : 'essential'} presets
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={`/presets/${r.id}`} className="group block rounded-2xl border border-white/10 overflow-hidden hover:border-white/25">
                    <div className="relative aspect-[1.6] overflow-hidden flex items-center justify-center bg-raised">
                      <CanvasBackground theme={r.canvas} compact />
                      <div aria-hidden className="relative scale-[0.5] pointer-events-none">
                        <GlassTemplate template={r.template} params={r.params} ink={LIGHT_THEMES.includes(r.canvas) ? 'dark' : 'light'} />
                      </div>
                    </div>
                    <p className="px-4 py-3 text-sm font-semibold text-white/90 group-hover:text-white">{r.name}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <Footer />
    </div>
  )
}
