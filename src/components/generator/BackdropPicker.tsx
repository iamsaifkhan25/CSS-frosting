'use client'

import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Link2 } from 'lucide-react'
import { CANVAS_THEMES, LIGHT_THEMES, type Backdrop, type CanvasTheme } from '@/lib/glass'
import { averageImageColor } from '@/lib/image-color'
import { HexInput } from './fields'

/** Small swatch for each built-in scene. */
export const THEME_SWATCH: Record<CanvasTheme, string> = {
  aurora: 'linear-gradient(135deg, #06b6d4, #9333ea)',
  sunset: 'linear-gradient(135deg, #f97316, #521c00)',
  ocean: 'linear-gradient(135deg, #14b8a6, #002f52)',
  cyberpunk: 'linear-gradient(135deg, #d946ef, #3a084c)',
  daylight: 'linear-gradient(135deg, #bae6fd, #fbcfe8)',
  paper: 'linear-gradient(135deg, #f3ede2, #fdba74)',
}

export function backdropLabel(b: Backdrop): string {
  if (b.kind === 'theme') return b.theme
  if (b.kind === 'color') return b.color.toUpperCase()
  return b.fromUrl ? 'Image URL' : 'Your image'
}

export function backdropSwatch(b: Backdrop): string {
  if (b.kind === 'theme') return THEME_SWATCH[b.theme]
  if (b.kind === 'color') return b.color
  return `center / cover url("${b.src.replace(/"/g, '%22')}")`
}

const MAX_UPLOAD = 15 * 1024 * 1024

/** Choose a built-in scene, a solid colour, or an image (upload or URL). Images are
 * sampled for their average colour so the contrast estimate uses the real backdrop. */
export default function BackdropPicker({ value, onChange }: { value: Backdrop; onChange: (b: Backdrop) => void }) {
  const [color, setColor] = useState(value.kind === 'color' ? value.color : '#f5f5f7')
  const [url, setUrl] = useState(value.kind === 'image' && value.fromUrl ? value.src : '')
  const [status, setStatus] = useState<string | null>(null)
  const blobUrl = useRef<string | null>(null)

  // Release the last uploaded image when the picker goes away.
  useEffect(() => () => {
    if (blobUrl.current) URL.revokeObjectURL(blobUrl.current)
  }, [])

  const loadImage = async (src: string, fromUrl: boolean) => {
    setStatus('Reading the image…')
    const average = await averageImageColor(src)
    onChange({ kind: 'image', src, fromUrl, average })
    setStatus(
      average
        ? fromUrl
          ? 'Image loaded. It is part of the share link.'
          : 'Image loaded. It stays on your device and is not part of share links.'
        : "Image shown, but this site doesn't allow it to be read, so the contrast can't be estimated.",
    )
  }

  return (
    <div className="w-72 space-y-3">
      <fieldset>
        <legend className="mb-2 font-semibold text-white/75">Scenes</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {CANVAS_THEMES.map((t) => {
            const active = value.kind === 'theme' && value.theme === t
            return (
              <button
                key={t}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ kind: 'theme', theme: t })}
                className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 capitalize transition-colors ${
                  active ? 'border-white/40 bg-white/10 text-white' : 'border-white/10 text-white/75 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/20" style={{ background: THEME_SWATCH[t] }} />
                {t}
                {LIGHT_THEMES.includes(t) && <span className="sr-only"> (light)</span>}
              </button>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="border-t border-white/10 pt-3">
        <legend className="mb-2 font-semibold text-white/75">Solid colour</legend>
        <div className="flex items-center gap-2">
          <input
            type="color"
            aria-label="Backdrop colour"
            value={color}
            onChange={(e) => {
              setColor(e.target.value)
              onChange({ kind: 'color', color: e.target.value })
            }}
            className="h-8 w-10 cursor-pointer rounded border border-white/15 bg-transparent"
          />
          <HexInput
            value={color}
            label="Backdrop colour"
            onChange={(hex) => {
              setColor(hex)
              onChange({ kind: 'color', color: hex })
            }}
          />
          <button
            type="button"
            onClick={() => onChange({ kind: 'color', color })}
            aria-pressed={value.kind === 'color'}
            className="ml-auto rounded-lg border border-white/10 px-2.5 py-1.5 font-semibold text-white/75 hover:bg-white/5 hover:text-white"
          >
            Use
          </button>
        </div>
      </fieldset>

      <fieldset className="space-y-2 border-t border-white/10 pt-3">
        <legend className="mb-2 font-semibold text-white/75">Image</legend>
        <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/20 px-3 py-2 font-semibold text-white/80 hover:bg-white/5 focus-within:ring-2 focus-within:ring-white/40">
          <ImagePlus className="h-3.5 w-3.5" />
          Upload an image
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              if (!file.type.startsWith('image/')) return setStatus('That file is not an image.')
              if (file.size > MAX_UPLOAD) return setStatus('That image is over 15 MB. Try a smaller one.')
              if (blobUrl.current) URL.revokeObjectURL(blobUrl.current)
              blobUrl.current = URL.createObjectURL(file)
              void loadImage(blobUrl.current, false)
            }}
          />
        </label>
        <form
          className="flex gap-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            const src = url.trim()
            if (!/^https:\/\/[^\s"'<>]+$/i.test(src)) return setStatus('Enter an https:// image address.')
            void loadImage(src, true)
          }}
        >
          <label htmlFor="backdrop-url" className="sr-only">
            Image address
          </label>
          <input
            id="backdrop-url"
            type="url"
            inputMode="url"
            placeholder="https://…/photo.jpg"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-white placeholder-white/50 focus:border-white/30 focus:outline-none"
          />
          <button type="submit" className="flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 font-semibold text-white/80 hover:bg-white/5">
            <Link2 className="h-3.5 w-3.5" />
            Load
          </button>
        </form>
        {status && (
          <p role="status" className="leading-relaxed text-white/70">
            {status}
          </p>
        )}
      </fieldset>
    </div>
  )
}
