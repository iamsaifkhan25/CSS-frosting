'use client'

import { useState, type ReactNode } from 'react'
import { BookmarkPlus, RotateCcw, Shuffle, Trash2 } from 'lucide-react'
import { PARAM_LIMITS, type CanvasTheme, type GlassParams } from '@/lib/glass'
import { PRESETS, TEMPLATES, type Preset, type TemplateId } from '@/lib/presets'
import { useSavedPresets } from '@/lib/saved-presets'
import { ColorPicker, RangeField, SwatchField, Swatches, Toggle, HexInput } from './fields'

const TINTS = ['#ffffff', '#0f172a', '#3b82f6', '#06b6d4', '#ec4899', '#f43f5e', '#10b981', '#f59e0b', '#8b5cf6']
const EDGES = ['#ffffff', '#ffd700', '#06b6d4', '#3b82f6', '#f43f5e', '#8b5cf6', '#000000']
const SHADOWS = ['#000000', '#1e1b4b', '#4c0519', '#022c22', '#eab308', '#06b6d4', '#f43f5e']

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 border-t border-white/10 pt-4">
      <h3 className="text-[10px] font-bold text-white/50 uppercase tracking-wider">{title}</h3>
      <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 space-y-4">{children}</div>
    </section>
  )
}

interface ControlPanelProps {
  params: GlassParams
  setParam: <K extends keyof GlassParams>(key: K, value: GlassParams[K]) => void
  template: TemplateId
  canvas: CanvasTheme
  onTemplate: (t: TemplateId) => void
  onApply: (preset: Pick<Preset, 'params' | 'template' | 'canvas'>) => void
  onRandomize: () => void
  onReset: () => void
}

export default function ControlPanel({ params, setParam, template, canvas, onTemplate, onApply, onRandomize, onReset }: ControlPanelProps) {
  const { presets: saved, save, remove } = useSavedPresets()
  const [saveName, setSaveName] = useState('')
  const lim = PARAM_LIMITS

  return (
    <div className="flex flex-col space-y-5">
      {/* Component picker */}
      <section className="space-y-2.5">
        <h3 className="text-[10px] font-bold text-white/50 uppercase tracking-wider">1. Preview component</h3>
        {(['basic', 'showcase'] as const).map((group) => (
          <div key={group} className="grid grid-cols-3 gap-1.5" role="group" aria-label={`${group} components`}>
            {TEMPLATES.filter((t) => t.group === group).map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={template === t.id}
                onClick={() => onTemplate(t.id)}
                className={`py-2 px-1 text-[11px] rounded-lg border font-semibold transition-colors truncate ${
                  template === t.id
                    ? 'bg-white/10 border-white/25 text-white'
                    : 'border-white/5 text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        ))}
      </section>

      {/* Presets */}
      <section className="space-y-2.5 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[10px] font-bold text-white/50 uppercase tracking-wider">2. Start from a preset</h3>
          <div className="flex gap-1.5">
            <button type="button" onClick={onRandomize} title="Randomize" aria-label="Randomize style" className="p-1.5 rounded-md border border-white/10 text-white/60 hover:text-white hover:bg-white/5">
              <Shuffle className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={onReset} title="Reset to default" aria-label="Reset to default style" className="p-1.5 rounded-md border border-white/10 text-white/60 hover:text-white hover:bg-white/5">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <label className="sr-only" htmlFor="preset-select">
          Preset
        </label>
        <select
          id="preset-select"
          value=""
          onChange={(e) => {
            const preset = PRESETS.find((p) => p.id === e.target.value)
            if (preset) onApply(preset)
          }}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-white/30"
        >
          <option value="" disabled className="bg-neutral-900">
            Choose a preset…
          </option>
          <optgroup label="Essentials" className="bg-neutral-900">
            {PRESETS.filter((p) => p.group === 'essentials').map((p) => (
              <option key={p.id} value={p.id} className="bg-neutral-900">
                {p.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Showcase" className="bg-neutral-900">
            {PRESETS.filter((p) => p.group === 'showcase').map((p) => (
              <option key={p.id} value={p.id} className="bg-neutral-900">
                {p.name}
              </option>
            ))}
          </optgroup>
        </select>
      </section>

      <Section title="3. Glass fill">
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs font-semibold">
            <span className="text-white/75">Tint colour</span>
            <HexInput value={params.tint} onChange={(hex) => setParam('tint', hex)} label="Tint colour" />
          </div>
          <ColorPicker color={params.tint} onChange={(hex) => setParam('tint', hex)} label="Tint colour" />
          <Swatches colors={TINTS} value={params.tint} onChange={(hex) => setParam('tint', hex)} label="Tint colour" />
        </div>
        <RangeField label="Fill opacity" value={params.opacity} min={lim.opacity[0]} max={lim.opacity[1]} unit="%" onChange={(v) => setParam('opacity', v)} />
        <Toggle label="Gradient sheen" hint="Fades the fill diagonally for a light-catching look" checked={params.gradient} onChange={(v) => setParam('gradient', v)} />
      </Section>

      <Section title="4. Backdrop">
        <RangeField label="Blur" value={params.blur} min={lim.blur[0]} max={lim.blur[1]} unit="px" onChange={(v) => setParam('blur', v)} />
        <RangeField label="Saturation" value={params.saturate} min={lim.saturate[0]} max={lim.saturate[1]} unit="%" onChange={(v) => setParam('saturate', v)} />
      </Section>

      <Section title="5. Edge">
        <RangeField label="Border width" value={params.borderWidth} min={lim.borderWidth[0]} max={lim.borderWidth[1]} step={0.5} unit="px" onChange={(v) => setParam('borderWidth', v)} />
        <RangeField label="Border opacity" value={params.borderOpacity} min={lim.borderOpacity[0]} max={lim.borderOpacity[1]} unit="%" onChange={(v) => setParam('borderOpacity', v)} />
        <SwatchField label="Border colour" value={params.borderColor} colors={EDGES} onChange={(hex) => setParam('borderColor', hex)} />
        <RangeField label="Corner radius" value={params.radius} min={lim.radius[0]} max={lim.radius[1]} unit="px" onChange={(v) => setParam('radius', v)} />
      </Section>

      <Section title="6. Depth & texture">
        <RangeField label="Shadow opacity" value={params.shadowOpacity} min={lim.shadowOpacity[0]} max={lim.shadowOpacity[1]} unit="%" onChange={(v) => setParam('shadowOpacity', v)} />
        <RangeField label="Shadow softness" value={params.shadowBlur} min={lim.shadowBlur[0]} max={lim.shadowBlur[1]} unit="px" onChange={(v) => setParam('shadowBlur', v)} />
        <SwatchField label="Shadow colour" value={params.shadowColor} colors={SHADOWS} onChange={(hex) => setParam('shadowColor', hex)} />
        <RangeField label="Frosted grain" value={params.noise} min={lim.noise[0]} max={lim.noise[1]} unit="%" onChange={(v) => setParam('noise', v)} />
      </Section>

      {/* Saved in this browser */}
      <section className="space-y-2.5 border-t border-white/10 pt-4">
        <h3 className="text-[10px] font-bold text-white/50 uppercase tracking-wider">My presets</h3>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            save(saveName, template, canvas, params)
            setSaveName('')
          }}
        >
          <label htmlFor="save-name" className="sr-only">
            Preset name
          </label>
          <input
            id="save-name"
            value={saveName}
            maxLength={40}
            onChange={(e) => setSaveName(e.target.value)}
            placeholder="Name this style"
            className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-white/35 focus:outline-none focus:border-white/30"
          />
          <button type="submit" className="flex items-center gap-1 bg-white text-black rounded-lg px-3 py-1.5 text-xs font-bold hover:bg-white/90">
            <BookmarkPlus className="w-3.5 h-3.5" />
            Save
          </button>
        </form>
        {saved.length === 0 ? (
          <p className="text-[11px] text-white/45">Saved styles stay in this browser only. No account needed.</p>
        ) : (
          <ul className="space-y-1.5">
            {saved.map((s) => (
              <li key={s.id} className="flex items-center gap-2 bg-white/[0.03] border border-white/5 rounded-lg pl-2 pr-1 py-1">
                <span aria-hidden className="w-4 h-4 rounded-full border border-white/20 shrink-0" style={{ backgroundColor: s.params.tint }} />
                <button type="button" onClick={() => onApply(s)} className="flex-1 min-w-0 text-left text-xs text-white/80 hover:text-white truncate">
                  {s.name}
                </button>
                <button type="button" onClick={() => remove(s.id)} aria-label={`Delete ${s.name}`} className="p-1 text-white/40 hover:text-red-400">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
