'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { EXPORT_FORMATS, exportCode, refractionSetup, sanitizeName, type ExportFormat, type GlassParams } from '@/lib/glass'
import { Toggle } from './fields'

export function useCopy(timeout = 2000) {
  const [copied, setCopied] = useState<string | null>(null)
  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Clipboard API blocked (e.g. insecure context): fall back to a hidden textarea
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setCopied(key)
    setTimeout(() => setCopied((c) => (c === key ? null : c)), timeout)
  }
  return { copied, copy }
}

function CopyButton({ copied, onClick, label = 'Copy code' }: { copied: boolean; onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="bg-white/10 hover:bg-white/20 text-white py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-white/10"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
      <span aria-live="polite">{copied ? 'Copied!' : label}</span>
    </button>
  )
}

const HINTS: Partial<Record<ExportFormat, string>> = {
  utility: 'Tailwind CSS v4 custom utility: paste into your main CSS file and use the class anywhere, with variants (hover:, md:…).',
  scss: 'A Sass mixin you can @include in any rule, plus a ready-made class.',
  tokens: 'W3C Design Tokens (JSON) for Style Dictionary, Tokens Studio or your own build.',
}

export default function ExportPanel({ params }: { params: GlassParams }) {
  const [tab, setTab] = useState<ExportFormat>('css')
  const [fallback, setFallback] = useState(true)
  const [name, setName] = useState('glass')
  const { copied, copy } = useCopy()
  const format = EXPORT_FORMATS.find((f) => f.id === tab)!
  const code = exportCode(tab, params, { fallback, name })
  const setup = params.refraction > 0 ? refractionSetup(params) : null
  const cleanName = sanitizeName(name)

  return (
    <div className="bg-panel p-4 md:p-6 flex flex-col gap-3 min-h-[280px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Export format" className="flex flex-wrap gap-1 bg-black/40 border border-white/10 rounded-lg p-0.5">
          {EXPORT_FORMATS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                tab === t.id ? 'bg-white/10 text-white' : 'text-white/70 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {format.usesName && (
            <label className="flex items-center gap-2 text-xs font-semibold text-white/75">
              Name
              <input
                value={name}
                maxLength={40}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setName(cleanName)}
                spellCheck={false}
                className="w-28 bg-white/5 border border-white/10 rounded px-2 py-1 font-mono text-xs text-white focus:outline-none focus:border-white/30"
              />
            </label>
          )}
          {format.usesFallback && (
            <div className="w-44">
              <Toggle label="@supports fallback" checked={fallback} onChange={setFallback} />
            </div>
          )}
          <CopyButton copied={copied === 'code'} onClick={() => copy('code', code)} />
        </div>
      </div>
      {HINTS[tab] && <p className="text-xs text-white/70">{HINTS[tab]}</p>}
      <pre
        role="tabpanel"
        tabIndex={0}
        aria-label={`${format.label} code`}
        className="flex-1 overflow-auto max-h-[320px] bg-black/50 border border-white/5 rounded-lg p-4 font-mono text-xs text-white/85 whitespace-pre-wrap break-all leading-relaxed select-text"
      >
        {code}
      </pre>
      {tab === 'tailwind' && params.noise > 0 && (
        <p className="text-xs text-white/70">
          The grain texture adds a long <code className="text-white/85">{'before:bg-[url(' + '…)]'}</code> class. Set grain to 0% if you don&apos;t need it.
        </p>
      )}
      {setup && (
        <div className="space-y-2 rounded-lg border border-white/10 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-white/85">Refraction setup (paste once per page)</h3>
            <CopyButton copied={copied === 'setup'} onClick={() => copy('setup', setup)} label="Copy setup" />
          </div>
          <pre className="overflow-auto max-h-[200px] bg-black/50 border border-white/5 rounded-lg p-3 font-mono text-xs text-white/85 whitespace-pre-wrap break-all">{setup}</pre>
        </div>
      )}
    </div>
  )
}
