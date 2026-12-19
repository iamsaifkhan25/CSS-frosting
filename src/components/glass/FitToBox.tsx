'use client'

import { useLayoutEffect, useRef, useState } from 'react'

/**
 * Scales its child down (never up) so it fits inside the available space.
 * Used by the generator preview, where tall templates would otherwise be
 * clipped on short mobile viewports.
 */
export default function FitToBox({ children, padding = 0 }: { children: React.ReactNode; padding?: number }) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useLayoutEffect(() => {
    const o = outer.current
    const i = inner.current
    if (!o || !i) return
    const update = () => {
      const w = i.offsetWidth
      const h = i.offsetHeight
      if (!w || !h) return
      const next = Math.min(1, (o.clientWidth - padding * 2) / w, (o.clientHeight - padding * 2) / h)
      setScale(Math.max(0.3, Math.round(next * 1000) / 1000))
    }
    const ro = new ResizeObserver(update)
    ro.observe(o)
    ro.observe(i)
    return () => ro.disconnect()
  }, [padding])

  return (
    <div ref={outer} className="w-full h-full flex items-center justify-center overflow-hidden">
      <div ref={inner} className="shrink-0" style={scale < 1 ? { transform: `scale(${scale})` } : undefined}>
        {children}
      </div>
    </div>
  )
}
