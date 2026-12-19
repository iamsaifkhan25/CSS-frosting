'use client'

import { useCallback, useRef, useState } from 'react'

interface History<T> {
  past: T[]
  present: T
  future: T[]
}

const LIMIT = 100
/** Changes to the same control within this window become one undo step (a slider drag). */
const COALESCE_MS = 800

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)

/**
 * State with undo/redo. `set(next, key)` records a step; consecutive calls with the
 * same `key` in quick succession are merged, so dragging a slider is one step.
 * `replace` changes the value without recording a step (e.g. loading a share link).
 */
export function useHistoryState<T>(initial: T) {
  const [h, setH] = useState<History<T>>({ past: [], present: initial, future: [] })
  const last = useRef<{ key: string | null; at: number }>({ key: null, at: 0 })

  const set = useCallback((update: T | ((prev: T) => T), key?: string) => {
    const now = Date.now()
    const merge = key !== undefined && last.current.key === key && now - last.current.at < COALESCE_MS
    last.current = { key: key ?? null, at: now }
    setH((s) => {
      const next = typeof update === 'function' ? (update as (prev: T) => T)(s.present) : update
      if (same(next, s.present)) return s
      if (merge) return { ...s, present: next, future: [] }
      return { past: [...s.past, s.present].slice(-LIMIT), present: next, future: [] }
    })
  }, [])

  const replace = useCallback((next: T) => {
    last.current = { key: null, at: 0 }
    setH((s) => ({ ...s, present: next }))
  }, [])

  const undo = useCallback(() => {
    last.current = { key: null, at: 0 }
    setH((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s))
  }, [])

  const redo = useCallback(() => {
    last.current = { key: null, at: 0 }
    setH((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s))
  }, [])

  return { value: h.present, set, replace, undo, redo, canUndo: h.past.length > 0, canRedo: h.future.length > 0 }
}
