'use client'

import { useId, useState, type ReactNode } from 'react'
import { BookmarkPlus, ChevronDown, RotateCcw, Shuffle, Trash2 } from 'lucide-react'
import { useSupportsRefraction } from '@/components/glass/GlassTemplate'
import { PARAM_LIMITS, type Backdrop, type GlassParams } from '@/lib/glass'
import { PRESETS, TEMPLATES, type Preset, type TemplateId } from '@/lib/presets'
import { useSavedPresets } from '@/lib/saved-presets'
import { ColorPicker, RangeField, SwatchField, Swatches, Toggle, HexInput } from './fields'

const TINTS = ['#ffffff', '#0f172a', '#3b82f6', '#06b6d4', '#ec4899', '#f43f5e', '#10b981', '#f59e0b', '#8b5cf6']
const EDGES = ['#ffffff', '#ffd700', '#06b6d4', '#3b82f6', '#f43f5e', '#8b5cf6', '#000000']
const SHADOWS = ['#000000', '#1e1b4b', '#4c0519', '#022c22', '#eab308', '#06b6d4', '#f43f5e']

/** A collapsible group of controls. */
function Section({ title, children, defaultOpen = true, badge }: { title: string; children: ReactNode; defaultOpen?: boolean; badge?: string }) {
  const [open, setOpen] = useState(defaultOpen)
  const id = useId()
  return (
    <section className="border-t border-white/10 pt-3">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 rounded-md py-1 text-xs font-bold uppercase tracking-wider text-white/70 hover:text-white"
        >
          <span className="flex items-center gap-2">
            {title}
            {badge && <span className="rounded-full border border-white/15 px-1.5 py-px text-xs normal-case tracking-normal text-white/70">{badge}</span>}
          </span>
          <ChevronDown aria-hidden className={`h-3.5 w-3.5 transition-transform ${open ? '' : '-rotate-90'}`} />
        </button>
      </h3>
      <div id={id} hidden={!open} className="mt-2 bg-white/[0.02] border border-white/5 rounded-xl p-3 space-y-4">
        {children}
      </div>
    </section>
  )
}

const sectionHeading = 'text-xs font-bold text-white/70 uppercase tracking-wider'

interface ControlPanelProps {
  params: GlassParams
  setParam: <K extends keyof GlassParams>(key: K, value: GlassParams[K]) => void
  template: TemplateId
  backdrop: Backdrop
  onTemplate: (t: TemplateId) => void
  onApply: (preset: Pick<Preset, 'params' | 'template' | 'canvas'>) => void
  onRandomize: () => void
  onReset: () => void
}

export default function ControlPanel({ params, setParam, template, backdrop, onTemplate, onApply, onRandomize, onReset }: ControlPanelProps) {
  const refractionPreview = useSupportsRefraction()
  const { presets: saved, save, remove } = useSavedPresets()
  const [saveName, setSaveName] = useState('')
  const lim = PARAM_LIMITS

  return (
    <div className="flex flex-col space-y-5">
      {/* Component picker */}
      <section className="space-y-2.5">
        <h3 className={sectionHeading}>1. Preview component</h3>
        {(['basic', 'showcase'] as const).map((group) => (
          <div key={group} className="grid grid-cols-3 gap-1.5" role="group" aria-label={`${group} components`}>
            {TEMPLATES.filter((t) => t.group === group).map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={template === t.id}
                onClick={() => onTemplate(t.id)}
                className={`py-2 px-1 text-xs rounded-lg border font-semibold transition-colors truncate ${
                  template === t.id
                    ? 'bg-white/10 border-white/25 text-white'
                    : 'border-white/5 text-white/70 hover:text-white hover:bg-white/5'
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
          <h3 className={sectionHeading}>2. Start from a preset</h3>
          <div className="flex gap-1.5">
            <button type="button" onClick={onRandomize} title="Randomize" aria-label="Randomize style" className="p-1.5 rounded-md border border-white/10 text-white/70 hover:text-white hover:bg-white/5">
              <Shuffle className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={onReset} title="Reset to default" aria-label="Reset to default style" className="p-1.5 rounded-md border border-white/10 text-white/70 hover:text-white hover:bg-white/5">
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
        <Toggle label="Gradient sheen" hint="Fades the fill for a light-catching look" checked={params.gradient} onChange={(v) => setParam('gradient', v)} />
        {params.gradient && (
          <>
            <RangeField label="Gradient angle" value={params.gradientAngle} min={lim.gradientAngle[0]} max={lim.gradientAngle[1]} unit="°" onChange={(v) => setParam('gradientAngle', v)} />
            <SwatchField label="Fade to colour" value={params.tint2 || params.tint} colors={TINTS} onChange={(hex) => setParam('tint2', hex)} />
            {params.tint2 && params.tint2 !== params.tint && (
              <button type="button" onClick={() => setParam('tint2', '')} className="text-xs font-semibold text-white/70 underline hover:text-white">
                Fade to the tint colour instead
              </button>
            )}
          </>
        )}
      </Section>

      <Section title="4. Blur & saturation">
        <RangeField label="Blur" value={params.blur} min={lim.blur[0]} max={lim.blur[1]} unit="px" onChange={(v) => setParam('blur', v)} />
        <RangeField label="Saturation" value={params.saturate} min={lim.saturate[0]} max={lim.saturate[1]} unit="%" onChange={(v) => setParam('saturate', v)} />
      </Section>

      <Section title="5. Edge">
        <RangeField label="Border width" value={params.borderWidth} min={lim.borderWidth[0]} max={lim.borderWidth[1]} step={0.5} unit="px" onChange={(v) => setParam('borderWidth', v)} />
        <RangeField label="Border opacity" value={params.borderOpacity} min={lim.borderOpacity[0]} max={lim.borderOpacity[1]} unit="%" onChange={(v) => setParam('borderOpacity', v)} />
        <SwatchField label="Border colour" value={params.borderColor} colors={EDGES} onChange={(hex) => setParam('borderColor', hex)} />
        <Toggle label="Gradient rim" hint="The edge catches light at two corners and fades between them" checked={params.borderGradient} onChange={(v) => setParam('borderGradient', v)} />
        <RangeField label="Corner radius" value={params.radius} min={lim.radius[0]} max={lim.radius[1]} unit="px" onChange={(v) => setParam('radius', v)} />
      </Section>

      <Section title="6. Depth & texture">
        <RangeField label="Shadow opacity" value={params.shadowOpacity} min={lim.shadowOpacity[0]} max={lim.shadowOpacity[1]} unit="%" onChange={(v) => setParam('shadowOpacity', v)} />
        <RangeField label="Shadow softness" value={params.shadowBlur} min={lim.shadowBlur[0]} max={lim.shadowBlur[1]} unit="px" onChange={(v) => setParam('shadowBlur', v)} />
        <SwatchField label="Shadow colour" value={params.shadowColor} colors={SHADOWS} onChange={(hex) => setParam('shadowColor', hex)} />
        <RangeField label="Inner highlight" value={params.highlight} min={lim.highlight[0]} max={lim.highlight[1]} unit="%" onChange={(v) => setParam('highlight', v)} />
        <RangeField label="Frosted grain" value={params.noise} min={lim.noise[0]} max={lim.noise[1]} unit="%" onChange={(v) => setParam('noise', v)} />
      </Section>

      <Section title="7. Liquid refraction" badge="Chromium" defaultOpen={params.refraction > 0}>
        <RangeField label="Refraction" value={params.refraction} min={lim.refraction[0]} max={lim.refraction[1]} unit="%" onChange={(v) => setParam('refraction', v)} />
        <p className="text-xs leading-relaxed text-white/70">
          Bends the backdrop like thick glass, using an SVG filter inside backdrop-filter. Only Chromium-based browsers (Chrome, Edge,
          Opera, Arc) draw it; others keep the plain frosted blur. The export adds a one-time setup snippet.
          {!refractionPreview && params.refraction > 0 && (
            <strong className="mt-1 block font-semibold text-amber-300">This browser can&apos;t preview it.</strong>
          )}
        </p>
      </Section>

      {/* Saved in this browser */}
      <section className="space-y-2.5 border-t border-white/10 pt-4">
        <h3 className={sectionHeading}>My presets</h3>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            save(saveName, template, backdrop.kind === 'theme' ? backdrop.theme : 'aurora', params)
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
            className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-white/50 focus:outline-none focus:border-white/30"
          />
          <button type="submit" className="flex items-center gap-1 bg-white text-black rounded-lg px-3 py-1.5 text-xs font-bold hover:bg-white/90">
            <BookmarkPlus className="w-3.5 h-3.5" />
            Save
          </button>
        </form>
        {saved.length === 0 ? (
          <p className="text-xs text-white/70">Saved styles stay in this browser only. No account needed.</p>
        ) : (
          <ul className="space-y-1.5">
            {saved.map((s) => (
              <li key={s.id} className="flex items-center gap-2 bg-white/[0.03] border border-white/5 rounded-lg pl-2 pr-1 py-1">
                <span aria-hidden className="w-4 h-4 rounded-full border border-white/20 shrink-0" style={{ backgroundColor: s.params.tint }} />
                <button type="button" onClick={() => onApply(s)} className="flex-1 min-w-0 text-left text-xs text-white/80 hover:text-white truncate">
                  {s.name}
                </button>
                <button type="button" onClick={() => remove(s.id)} aria-label={`Delete ${s.name}`} className="p-1 text-white/65 hover:text-red-400">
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
