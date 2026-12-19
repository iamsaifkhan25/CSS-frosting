'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { exportCode, type ExportFormat, type GlassParams } from '@/lib/glass'
import { Toggle } from './fields'

const TABS: { id: ExportFormat; label: string }[] = [
  { id: 'css', label: 'CSS' },
  { id: 'tailwind', label: 'Tailwind' },
  { id: 'react', label: 'React' },
  { id: 'styled', label: 'Styled' },
  { id: 'variables', label: 'CSS vars' },
]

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

export default function ExportPanel({ params }: { params: GlassParams }) {
  const [tab, setTab] = useState<ExportFormat>('css')
  const [fallback, setFallback] = useState(true)
  const { copied, copy } = useCopy()
  const code = exportCode(tab, params, { fallback })

  return (
    <div className="bg-[#090909] p-4 md:p-6 flex flex-col gap-3 min-h-[280px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Export format" className="flex flex-wrap gap-1 bg-black/40 border border-white/10 rounded-lg p-0.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                tab === t.id ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4">
          {(tab === 'css' || tab === 'variables') && (
            <div className="w-44">
              <Toggle label="@supports fallback" checked={fallback} onChange={setFallback} />
            </div>
          )}
          <button
            onClick={() => copy('code', code)}
            className="bg-white/10 hover:bg-white/20 text-white py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-white/10"
          >
            {copied === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span aria-live="polite">{copied === 'code' ? 'Copied!' : 'Copy code'}</span>
          </button>
        </div>
      </div>
      <pre
        role="tabpanel"
        tabIndex={0}
        aria-label={`${TABS.find((t) => t.id === tab)?.label} code`}
        className="flex-1 overflow-auto max-h-[320px] bg-black/50 border border-white/5 rounded-lg p-4 font-mono text-xs text-white/85 whitespace-pre-wrap break-all leading-relaxed select-text"
      >
        {code}
      </pre>
      {tab === 'tailwind' && params.noise > 0 && (
        <p className="text-[11px] text-white/45">
          The grain texture adds a long <code className="text-white/70">{'before:bg-[url(' + '…)]'}</code> class. Set grain to 0% if you don&apos;t need it.
        </p>
      )}
    </div>
  )
}
