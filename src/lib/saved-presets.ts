'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { CANVAS_THEMES, DEFAULT_PARAMS, decodeParams, encodeParams, type CanvasTheme, type GlassParams } from './glass'
import { isTemplateId, type TemplateId } from './presets'

/** A style the user saved in this browser ("My presets"). No account, no server. */
export interface SavedPreset {
  id: string
  name: string
  template: TemplateId
  canvas: CanvasTheme
  params: GlassParams
  savedAt: number
}

const KEY = 'cssfrosting:saved-presets:v1'
const MAX = 30
const EMPTY: SavedPreset[] = []
const listeners = new Set<() => void>()
let cache: SavedPreset[] | null = null

function sanitize(raw: unknown): SavedPreset | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || typeof r.name !== 'string') return null
  const params = decodeParams(encodeParams({ ...DEFAULT_PARAMS, ...(r.params as Partial<GlassParams>) }))
  return {
    id: r.id,
    name: r.name.slice(0, 40),
    template: isTemplateId(r.template as string) ? (r.template as TemplateId) : 'card',
    canvas: CANVAS_THEMES.includes(r.canvas as CanvasTheme) ? (r.canvas as CanvasTheme) : 'aurora',
    params,
    savedAt: typeof r.savedAt === 'number' ? r.savedAt : 0,
  }
}

function read(): SavedPreset[] {
  if (cache) return cache
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    cache = Array.isArray(parsed) ? parsed.map(sanitize).filter((x): x is SavedPreset => x !== null) : []
  } catch {
    cache = []
  }
  return cache
}

function write(next: SavedPreset[]) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // storage full or disabled: keep the in-memory copy for this session
  }
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null
      cb()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}

export function useSavedPresets() {
  const presets = useSyncExternalStore(subscribe, read, () => EMPTY)

  const save = useCallback((name: string, template: TemplateId, canvas: CanvasTheme, params: GlassParams) => {
    const entry: SavedPreset = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim().slice(0, 40) || 'Untitled style',
      template,
      canvas,
      params,
      savedAt: Date.now(),
    }
    write([entry, ...read()].slice(0, MAX))
  }, [])

  const remove = useCallback((id: string) => {
    write(read().filter((p) => p.id !== id))
  }, [])

  return { presets, save, remove }
}
