'use client'

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { hexToHsv, hsvToHex, normalizeHex } from '@/lib/glass'

/* -------------------------------------------------------------------------- */
/*                                 RangeField                                 */
/* -------------------------------------------------------------------------- */

interface RangeFieldProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (value: number) => void
}

/** Slider + number box. The number box keeps a draft while typing, so entering
 * "120" isn't clamped to the minimum after the first keystroke. */
export function RangeField({ label, value, min, max, step = 1, unit = '', onChange }: RangeFieldProps) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const clamp = (n: number) => Math.max(min, Math.min(max, n))

  const commitDraft = () => {
    if (draft === null) return
    const n = Number(draft)
    if (draft.trim() !== '' && Number.isFinite(n)) onChange(clamp(n))
    setDraft(null)
  }

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs font-semibold">
        <label htmlFor={id} className="text-white/75">
          {label}
        </label>
        <span className="text-white/55 font-mono">
          {value}
          {unit}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-white"
        />
        <input
          type="number"
          aria-label={`${label} value`}
          min={min}
          max={max}
          step={step}
          value={draft ?? String(value)}
          onChange={(e) => {
            setDraft(e.target.value)
            const n = Number(e.target.value)
            if (e.target.value.trim() !== '' && Number.isFinite(n) && n >= min && n <= max) onChange(n)
          }}
          onBlur={commitDraft}
          onKeyDown={(e) => e.key === 'Enter' && commitDraft()}
          className="w-14 bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-center font-mono text-[11px] text-white focus:outline-none focus:border-white/30 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                                  HexInput                                  */
/* -------------------------------------------------------------------------- */

export function HexInput({ value, onChange, label }: { value: string; onChange: (hex: string) => void; label: string }) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input
      aria-label={`${label} hex value`}
      value={draft ?? value.toUpperCase()}
      spellCheck={false}
      onChange={(e) => {
        setDraft(e.target.value)
        const hex = normalizeHex(e.target.value)
        if (hex) onChange(hex)
      }}
      onBlur={() => setDraft(null)}
      className="w-[74px] bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-center font-mono text-[11px] text-white uppercase focus:outline-none focus:border-white/30"
    />
  )
}

/* -------------------------------------------------------------------------- */
/*                                 ColorPicker                                */
/* -------------------------------------------------------------------------- */

/** Saturation/value pad + hue strip. Uses pointer capture so dragging works with
 * mouse, pen and touch, and arrow keys for keyboard users. */
export function ColorPicker({ color, onChange, label }: { color: string; onChange: (hex: string) => void; label: string }) {
  const { h, s, v } = hexToHsv(color)
  // Greys have no hue; remember the last hue so the pad doesn't snap to red.
  const [lastHue, setLastHue] = useState(h)
  const hasHue = s > 0 && v > 0
  if (hasHue && h !== lastHue) setLastHue(h) // sync during render (React-sanctioned pattern)
  const hue = hasHue ? h : lastHue
  const padRef = useRef<HTMLDivElement>(null)
  const hueRef = useRef<HTMLDivElement>(null)

  const setFromPad = (clientX: number, clientY: number) => {
    const rect = padRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
    onChange(hsvToHex(hue, Math.round(x * 100), Math.round((1 - y) * 100)))
  }
  const setFromHue = (clientX: number) => {
    const rect = hueRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    const nextHue = Math.round(x * 360)
    setLastHue(nextHue)
    onChange(hsvToHex(nextHue, s, v))
  }

  const padDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setFromPad(e.clientX, e.clientY)
  }
  const padMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) setFromPad(e.clientX, e.clientY)
  }
  const hueDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setFromHue(e.clientX)
  }
  const hueMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) setFromHue(e.clientX)
  }

  const padKey = (e: KeyboardEvent) => {
    const d = e.shiftKey ? 10 : 2
    const moves: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] }
    const m = moves[e.key]
    if (!m) return
    e.preventDefault()
    onChange(hsvToHex(hue, Math.max(0, Math.min(100, s + m[0])), Math.max(0, Math.min(100, v + m[1]))))
  }
  const hueKey = (e: KeyboardEvent) => {
    const d = e.shiftKey ? 15 : 3
    const delta = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -d : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? d : 0
    if (!delta) return
    e.preventDefault()
    const nextHue = (hue + delta + 360) % 360
    setLastHue(nextHue)
    onChange(hsvToHex(nextHue, s, v))
  }

  return (
    <div className="space-y-2 select-none">
      <div
        ref={padRef}
        role="slider"
        tabIndex={0}
        aria-label={`${label} saturation and brightness`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={s}
        aria-valuetext={`saturation ${s}%, brightness ${v}%`}
        onPointerDown={padDown}
        onPointerMove={padMove}
        onKeyDown={padKey}
        className="w-full h-24 rounded-lg relative border border-white/10 cursor-crosshair touch-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60"
        style={{
          backgroundColor: hsvToHex(hue, 100, 100),
          backgroundImage: 'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)',
        }}
      >
        <div
          className="w-3.5 h-3.5 rounded-full border-2 border-white absolute -translate-x-1/2 -translate-y-1/2 shadow-[0_0_4px_rgba(0,0,0,0.6)] pointer-events-none"
          style={{ left: `${s}%`, top: `${100 - v}%`, backgroundColor: color }}
        />
      </div>
      <div
        ref={hueRef}
        role="slider"
        tabIndex={0}
        aria-label={`${label} hue`}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={hue}
        onPointerDown={hueDown}
        onPointerMove={hueMove}
        onKeyDown={hueKey}
        className="w-full h-3 rounded-full relative border border-white/10 cursor-ew-resize touch-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/60"
        style={{ background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)' }}
      >
        <div
          className="w-3.5 h-3.5 rounded-full absolute top-1/2 -translate-y-1/2 -translate-x-1/2 bg-white border border-white shadow-[0_0_3px_rgba(0,0,0,0.6)] pointer-events-none"
          style={{ left: `${(hue / 360) * 100}%` }}
        />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*                                 SwatchField                                */
/* -------------------------------------------------------------------------- */

export function Swatches({ colors, value, onChange, label }: { colors: string[]; value: string; onChange: (hex: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1.5 items-center" role="group" aria-label={`${label} presets`}>
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          title={c}
          aria-label={`${label} ${c}`}
          aria-pressed={value.toLowerCase() === c.toLowerCase()}
          onClick={() => onChange(c)}
          className={`w-6 h-6 rounded-full border transition-transform ${
            value.toLowerCase() === c.toLowerCase() ? 'border-white scale-110' : 'border-white/15 hover:scale-105'
          }`}
          style={{ backgroundColor: c }}
        />
      ))}
    </div>
  )
}

/** Compact colour row: swatches + hex box + the browser's native picker. */
export function SwatchField({ label, value, colors, onChange }: { label: string; value: string; colors: string[]; onChange: (hex: string) => void }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-white/75">{label}</span>
        <div className="flex items-center gap-1.5">
          <label htmlFor={id} className="sr-only">
            {label} custom colour
          </label>
          <input
            id={id}
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-6 h-6 rounded cursor-pointer bg-transparent border border-white/15 p-0"
          />
          <HexInput value={value} onChange={onChange} label={label} />
        </div>
      </div>
      <Swatches colors={colors} value={value} onChange={onChange} label={label} />
    </div>
  )
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex items-center justify-between gap-3 text-xs font-semibold cursor-pointer">
      <span className="text-white/75">
        {label}
        {hint && <span className="block text-[10px] font-normal text-white/45">{hint}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="w-9 h-5 rounded-full bg-white/10 border border-white/15 peer-checked:bg-emerald-500/60 transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-white/60" />
        <span className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform peer-checked:translate-x-4" />
      </span>
    </label>
  )
}
