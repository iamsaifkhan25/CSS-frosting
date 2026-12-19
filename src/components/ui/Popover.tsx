'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

interface PopoverProps {
  /** Accessible name of the panel. */
  label: string
  /** Contents of the trigger button. */
  button: ReactNode
  buttonClassName?: string
  /** Accessible name of the trigger, when its contents are only an icon. */
  buttonLabel?: string
  align?: 'left' | 'right'
  panelClassName?: string
  children: ReactNode | ((close: () => void) => ReactNode)
}

/** A button that opens a small floating panel. Closes on Escape (returning focus to
 * the button) or on a click outside. */
export default function Popover({ label, button, buttonClassName = '', buttonLabel, align = 'left', panelClassName = '', children }: PopoverProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={buttonLabel}
        onClick={() => setOpen((o) => !o)}
        className={buttonClassName}
      >
        {button}
      </button>
      {open && (
        <div
          id={id}
          role="dialog"
          aria-label={label}
          className={`absolute z-40 mt-2 ${align === 'right' ? 'right-0' : 'left-0'} rounded-xl border border-white/10 bg-panel-2/95 backdrop-blur-xl shadow-[0_16px_48px_rgba(0,0,0,0.45)] p-3 text-xs ${panelClassName}`}
        >
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </div>
  )
}
