'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { AlertCircle, ArrowRight, Check, CheckCircle2, Code, Contrast, Copy, Eye, HelpCircle, Info, RotateCw, ShieldCheck, Sliders } from 'lucide-react'
import Footer from '@/components/Footer'
import CanvasBackground from '@/components/glass/CanvasBackground'
import BackdropPicker, { backdropLabel, backdropSwatch } from '@/components/generator/BackdropPicker'
import { useCopy } from '@/components/generator/ExportPanel'
import Popover from '@/components/ui/Popover'
import {
  analyzeGlass,
  backdropAverage,
  DEFAULT_BACKDROP,
  encodeBackdrop,
  encodeParams,
  paramsFromCode,
  previewStyleFromCode,
  readabilityFromCode,
  type AnalysisResult,
  type Backdrop,
  type InputMode,
} from '@/lib/glass'

const EXAMPLES: { key: string; name: string; mode: InputMode; code: string; bad?: boolean }[] = [
  {
    key: 'css',
    name: 'CSS card',
    mode: 'css',
    code: `background: linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.03) 100%);
backdrop-filter: blur(20px) saturate(160%);
-webkit-backdrop-filter: blur(20px) saturate(160%);
border: 1px solid rgba(255, 255, 255, 0.15);
box-shadow: 0 12px 40px 0 rgba(0, 0, 0, 0.25);
border-radius: 20px;`,
  },
  {
    key: 'modern',
    name: 'Modern rgb()',
    mode: 'css',
    code: `background: rgb(255 255 255 / 8%);
backdrop-filter: blur(1rem);
border: 1px solid rgb(255 255 255 / 0.12);
box-shadow: 0 8px 32px rgb(0 0 0 / 0.3);
border-radius: 16px;`,
  },
  {
    key: 'tailwind',
    name: 'Tailwind neon',
    mode: 'tailwind',
    code: 'bg-cyan-500/10 backdrop-blur-xl border border-cyan-500/20 shadow-[0_16px_45px_0_rgba(6,182,212,0.15)] rounded-3xl',
  },
  {
    key: 'styled',
    name: 'styled-components',
    mode: 'styled',
    code: `const Panel = styled.div\`
  background: radial-gradient(circle at top left, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.01));
  backdrop-filter: blur(30px) saturate(120%);
  -webkit-backdrop-filter: blur(30px) saturate(120%);
  border: 1px solid rgba(255, 255, 255, 0.25);
  box-shadow: 0 20px 50px 0 rgba(0, 0, 0, 0.4);
  border-radius: 28px;
\`;`,
  },
  {
    key: 'flat',
    name: 'Not glass',
    mode: 'css',
    bad: true,
    code: `background-color: #121212;
border: 1px solid #222222;
box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
border-radius: 12px;`,
  },
]

const PLACEHOLDER: Record<InputMode, string> = {
  css: 'background: rgba(255, 255, 255, 0.2);\nbackdrop-filter: blur(12px);',
  tailwind: 'bg-white/10 backdrop-blur-md border border-white/10 shadow-lg',
  styled: 'const GlassDiv = styled.div`\n  background: rgba(255, 255, 255, 0.2);\n  backdrop-filter: blur(12px);\n`;',
}

const RATING: Record<AnalysisResult['rating'], { label: string; tone: string; stroke: string; desc: string }> = {
  pure: {
    label: 'Full glassmorphism',
    tone: 'text-yellow-300 bg-yellow-500/10 border-yellow-500/30',
    stroke: 'stroke-yellow-400',
    desc: 'Translucent fill, backdrop blur, a light edge and depth: every ingredient is there.',
  },
  standard: {
    label: 'Standard glassmorphism',
    tone: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
    stroke: 'stroke-emerald-400',
    desc: 'The core effect works. An edge highlight or a soft shadow would finish it.',
  },
  partial: {
    label: 'Partial glassmorphism',
    tone: 'text-orange-300 bg-orange-500/10 border-orange-500/25',
    stroke: 'stroke-orange-400',
    desc: 'Some transparency or blur is there. The effect needs both together.',
  },
  none: {
    label: 'Not glassmorphism',
    tone: 'text-red-300 bg-red-500/10 border-red-500/25',
    stroke: 'stroke-red-400',
    desc: 'No translucent fill with a backdrop blur was found.',
  },
}

const CHECKS = [
  { key: 'hasBlur', score: 'blurScore', max: 40, title: 'Backdrop blur', body: 'backdrop-filter: blur() softens what is behind the element. This is the frosted part.', required: true },
  { key: 'hasBackground', score: 'backgroundScore', max: 30, title: 'Translucent fill', body: 'The background needs some transparency (alpha below ~85%) so the blurred backdrop shows through.', required: true },
  { key: 'hasBorder', score: 'borderScore', max: 15, title: 'Light edge', body: 'A thin translucent border catches the light and separates the panel from what is behind it.', required: false },
  { key: 'hasShadow', score: 'shadowScore', max: 15, title: 'Depth shadow', body: 'A soft shadow lifts the panel off the page.', required: false },
] as const

export default function AnalyzerClient() {
  const [mode, setMode] = useState<InputMode>('css')
  const [code, setCode] = useState(EXAMPLES[0].code)
  const [backdrop, setBackdrop] = useState<Backdrop>(DEFAULT_BACKDROP)
  const average = backdropAverage(backdrop)
  const { copied, copy } = useCopy()

  const analysis = useMemo(() => (code.trim() ? analyzeGlass(code, mode) : null), [code, mode])
  const previewStyle = useMemo(() => previewStyleFromCode(code, mode), [code, mode])
  const readability = useMemo(() => (average ? readabilityFromCode(code, mode, average) : null), [code, mode, average])
  const ink = readability?.textColor === 'black' ? 'dark' : 'light'
  const generatorHref = useMemo(() => {
    if (!code.trim()) return '/generator'
    const { params } = paramsFromCode(code, mode)
    return `/generator#${encodeParams(params, { t: 'card', ...encodeBackdrop(backdrop) })}`
  }, [code, mode, backdrop])
  const rating = analysis ? RATING[analysis.rating] : null
  const circumference = 2 * Math.PI * 20

  return (
    <div className="flex-1 bg-canvas text-white flex flex-col relative">
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff02_1px,transparent_1px),linear-gradient(to_bottom,#ffffff02_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none" />

      <main className="max-w-7xl mx-auto px-6 py-12 relative z-10 w-full flex-1 flex flex-col space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/5 pb-8">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 bg-purple-500/10 border border-purple-500/20 text-purple-300 font-bold px-3 py-1 rounded-full text-xs uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Glass analyzer</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Glassmorphism Code Analyzer</h1>
            <p className="text-sm text-white/70 max-w-xl">
              Paste CSS, Tailwind classes or a styled-components block. It is scored as you type, previewed over a live backdrop, and checked for text contrast.
              Everything runs in your browser.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs" role="group" aria-label="Load an example">
            {EXAMPLES.map((ex) => (
              <button
                key={ex.key}
                onClick={() => {
                  setMode(ex.mode)
                  setCode(ex.code)
                }}
                className={`border px-3.5 py-2 rounded-xl transition-colors font-medium ${
                  ex.bad
                    ? 'bg-red-500/5 hover:bg-red-500/10 border-red-500/15 text-red-300'
                    : 'bg-white/5 hover:bg-white/10 border-white/10 text-white/80'
                }`}
              >
                {ex.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Editor + score breakdown */}
          <div className="lg:col-span-6 space-y-6 flex flex-col">
            <div className="bg-raised border border-white/5 rounded-2xl flex flex-col shadow-2xl resize-y overflow-hidden h-[280px] min-h-[180px] max-h-[600px]">
              <div className="flex items-center justify-between bg-black/40 border-b border-white/5 p-4 shrink-0">
                <label htmlFor="analyzer-code" className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/80">
                  <Code className="w-4 h-4 text-purple-400" />
                  Your code
                </label>
                <div role="group" aria-label="Input syntax" className="flex bg-black/50 border border-white/10 rounded-lg p-0.5 text-xs">
                  {(['css', 'tailwind', 'styled'] as const).map((m) => (
                    <button
                      key={m}
                      aria-pressed={mode === m}
                      onClick={() => setMode(m)}
                      className={`px-3 py-1.5 rounded-md font-bold uppercase transition-colors ${mode === m ? 'bg-white/10 text-white' : 'text-white/70 hover:text-white/80'}`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                id="analyzer-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={PLACEHOLDER[mode]}
                spellCheck={false}
                className="flex-1 min-h-0 w-full bg-transparent text-white/90 p-5 font-mono text-xs focus:outline-none resize-none leading-relaxed border-b border-white/5"
              />

              <div className="flex items-center justify-end gap-2 bg-black/40 px-4 py-3 shrink-0">
                <button
                  onClick={() => setCode('')}
                  className="px-3 py-1.5 bg-black/60 hover:bg-black/85 border border-white/10 text-white/70 hover:text-white rounded-lg text-xs flex items-center gap-1.5"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Clear
                </button>
                <button
                  onClick={() => copy('code', code)}
                  className="px-4 py-1.5 bg-white text-black hover:bg-white/90 rounded-lg font-bold text-xs flex items-center gap-1.5"
                >
                  {copied === 'code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span aria-live="polite">{copied === 'code' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {analysis && (
              <div className="bg-raised/30 border border-white/5 rounded-2xl p-6 space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-white/70 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-purple-400" />
                  Score breakdown
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {CHECKS.map((c) => (
                    <div
                      key={c.key}
                      className={`p-3 rounded-xl border flex flex-col justify-between ${
                        analysis[c.key] ? 'bg-emerald-950/20 border-emerald-500/25 text-emerald-300' : 'bg-red-950/10 border-red-500/10 text-white/70'
                      }`}
                    >
                      <span className="text-xs uppercase font-bold tracking-wide">{c.title}</span>
                      <span className="text-xl font-bold mt-1.5">
                        {analysis[c.score]} <span className="text-xs font-normal text-white/70">/ {c.max}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Preview + report */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-raised border border-white/5 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
              <div className="flex items-center justify-between bg-black/40 border-b border-white/5 p-4">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/80">
                  <Eye className="w-4 h-4 text-purple-400" />
                  Live preview
                </span>
                <Popover
                  label="Preview backdrop"
                  align="right"
                  buttonLabel={`Preview backdrop: ${backdropLabel(backdrop)}`}
                  buttonClassName="flex items-center gap-1.5 rounded-lg border border-white/10 px-2 py-1.5 text-xs font-semibold capitalize text-white/80 hover:bg-white/5"
                  button={
                    <>
                      <span aria-hidden className="h-4 w-4 rounded-full border border-white/25" style={{ background: backdropSwatch(backdrop) }} />
                      {backdropLabel(backdrop)}
                    </>
                  }
                >
                  <BackdropPicker value={backdrop} onChange={setBackdrop} />
                </Popover>
              </div>

              <div className="aspect-[1.5] relative overflow-hidden bg-raised flex items-center justify-center p-8">
                <CanvasBackground theme={backdrop} />
                <div style={previewStyle} data-ink={ink} className="w-full max-w-sm aspect-[1.6] p-6 relative flex flex-col justify-between transition-all duration-300">
                  <div className="flex justify-between items-start">
                    <div className="flex flex-col">
                      <span className="text-xs font-mono uppercase tracking-widest text-white/70 font-bold">Analyzer</span>
                      <span className="text-xs font-bold text-white uppercase tracking-wider">Glass preview</span>
                    </div>
                    <span className="w-9 h-6 bg-white/15 border border-white/20 rounded-md flex items-center justify-center text-xs text-white/80 font-mono">UI</span>
                  </div>
                  <p className="text-sm font-mono tracking-widest text-white text-center drop-shadow">YOUR STYLE APPLIED</p>
                  <div className="flex justify-between items-end text-xs">
                    <span className="font-semibold text-white/90 uppercase">{rating?.label ?? 'Paste some code'}</span>
                    <span className="font-bold text-white/90 font-mono">{analysis?.score ?? 0}%</span>
                  </div>
                </div>
              </div>
            </div>

            {analysis && rating && (
              <div className="bg-raised border border-white/5 rounded-2xl p-6 space-y-6 shadow-2xl">
                <div className="flex items-center gap-3 border-b border-white/5 pb-4">
                  <div className="relative w-14 h-14 flex items-center justify-center bg-black/40 border border-white/10 rounded-full shrink-0">
                    <svg className="w-12 h-12 -rotate-90" aria-hidden>
                      <circle cx="24" cy="24" r="20" className="stroke-white/5" strokeWidth="3.5" fill="transparent" />
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        className={`transition-all duration-500 ${rating.stroke}`}
                        strokeWidth="3.5"
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference * (1 - analysis.score / 100)}
                        strokeLinecap="round"
                        fill="transparent"
                      />
                    </svg>
                    <span className="absolute text-xs font-mono font-black">{analysis.score}%</span>
                  </div>
                  <div>
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase border ${rating.tone}`}>{rating.label}</span>
                    <p className="text-xs text-white/70 mt-1 leading-relaxed">{rating.desc}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-white/70">Checklist</h2>
                  {CHECKS.map((c) => {
                    const ok = analysis[c.key]
                    const color = ok ? 'text-emerald-400' : c.required ? 'text-red-400' : 'text-orange-400'
                    return (
                      <div key={c.key} className="flex items-start justify-between gap-3 text-xs p-3 bg-black/30 border border-white/5 rounded-xl">
                        <div className="flex gap-3 items-start">
                          {ok ? <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${color}`} /> : <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${color}`} />}
                          <div>
                            <p className="font-bold text-white/90">{c.title}</p>
                            <p className="text-xs text-white/70 mt-0.5 leading-relaxed">{c.body}</p>
                          </div>
                        </div>
                        <span className={`font-mono text-xs font-bold shrink-0 ${color}`}>{ok ? 'PASS' : c.required ? 'MISSING' : 'SUGGESTED'}</span>
                      </div>
                    )
                  })}

                  {/* Text contrast */}
                  <div className="flex items-start justify-between gap-3 text-xs p-3 bg-black/30 border border-white/5 rounded-xl">
                    <div className="flex gap-3 items-start">
                      <Contrast className="w-4 h-4 shrink-0 mt-0.5 text-sky-400" />
                      <div>
                        <p className="font-bold text-white/90">Text contrast (estimate)</p>
                        <p className="text-xs text-white/70 mt-0.5 leading-relaxed">
                          {readability
                            ? `${readability.textColor === 'white' ? 'White' : 'Black'} text on this panel over the ${backdropLabel(backdrop)} backdrop: about ${readability.ratio}:1. WCAG AA needs 4.5:1 for body text.`
                            : average
                              ? 'No background colour could be read, so contrast cannot be estimated.'
                              : "This image can't be read by the page, so contrast cannot be estimated."}
                        </p>
                      </div>
                    </div>
                    {readability && (
                      <span
                        className={`font-mono text-xs font-bold shrink-0 ${
                          readability.level === 'Fail' ? 'text-red-400' : readability.level === 'AA Large' ? 'text-orange-400' : 'text-emerald-400'
                        }`}
                      >
                        {readability.level.toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>

                {analysis.suggestions.length > 0 && (
                  <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-xl p-4 space-y-2.5">
                    <h3 className="text-xs font-bold text-yellow-300 uppercase tracking-wider flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4 shrink-0" />
                      Suggestions
                    </h3>
                    <ul className="space-y-1.5">
                      {analysis.suggestions.map((s) => (
                        <li key={s} className="text-xs text-white/75 leading-relaxed flex items-start gap-2">
                          <span className="text-yellow-300 shrink-0">▸</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {analysis.notes.length > 0 && (
                  <div className="bg-sky-500/5 border border-sky-500/20 rounded-xl p-4 space-y-2.5">
                    <h3 className="text-xs font-bold text-sky-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Info className="w-4 h-4 shrink-0" />
                      Notes
                    </h3>
                    <ul className="space-y-1.5">
                      {analysis.notes.map((n) => (
                        <li key={n} className="text-xs text-white/75 leading-relaxed flex items-start gap-2">
                          <span className="text-sky-300 shrink-0">▸</span>
                          <span>{n}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <section className="bg-white/[0.01] border border-white/5 rounded-2xl p-8 max-w-4xl mx-auto w-full text-center relative overflow-hidden mt-12">
          <div className="relative z-10 space-y-4 max-w-md mx-auto">
            <h2 className="text-lg font-bold">Keep tuning it with sliders</h2>
            <p className="text-sm text-white/70 leading-relaxed">
              Open this style in the generator: the fill, blur, edge, radius and shadow are read from your code, so you can adjust them and export
              to eight formats.
            </p>
            <Link href={generatorHref} className="inline-flex items-center gap-1 px-5 py-2.5 bg-white hover:bg-white/90 text-black text-xs font-bold rounded-xl">
              Open in the generator
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
