'use client'

import { useEffect, useState } from 'react'
import CanvasBackground from '@/components/glass/CanvasBackground'
import FitToBox from '@/components/glass/FitToBox'
import GlassTemplate from '@/components/glass/GlassTemplate'
import { DEFAULT_BACKDROP, DEFAULT_PARAMS, backdropAverage, decodeBackdrop, decodeParams, estimateReadability, type Backdrop, type GlassParams } from '@/lib/glass'
import { isTemplateId, type TemplateId } from '@/lib/presets'

interface State {
  params: GlassParams
  template: TemplateId
  backdrop: Backdrop
  hash: string
}

function read(): State {
  const hash = window.location.hash.slice(1)
  const q = new URLSearchParams(hash)
  const t = q.get('t')
  return {
    params: hash ? decodeParams(hash) : DEFAULT_PARAMS,
    template: isTemplateId(t) ? t : 'card',
    backdrop: decodeBackdrop(q) ?? DEFAULT_BACKDROP,
    hash,
  }
}

/** A live, read-only glass card for iframes on other sites, with a credit link
 * back to the editable design. */
export default function EmbedClient() {
  const [state, setState] = useState<State | null>(null)

  useEffect(() => {
    const update = () => setState(read())
    const frame = requestAnimationFrame(update)
    window.addEventListener('hashchange', update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('hashchange', update)
    }
  }, [])

  const average = state ? backdropAverage(state.backdrop) : null
  const ink = state && average && estimateReadability(state.params, average).textColor === 'black' ? 'dark' : 'light'

  return (
    <main className="fixed inset-0 overflow-hidden" data-ink="light">
      <h1 className="sr-only">Glass design made with CSS Frosting</h1>
      {state && (
        <>
          <CanvasBackground theme={state.backdrop} />
          <div className="absolute inset-0 p-6 pb-12">
            <FitToBox>
              <GlassTemplate template={state.template} params={state.params} ink={ink} />
            </FitToBox>
          </div>
        </>
      )}
      <a
        href={`/generator${state?.hash ? `#${state.hash}` : ''}`}
        target="_blank"
        rel="noopener"
        className="absolute bottom-2.5 right-2.5 rounded-full border border-white/20 bg-black/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur hover:bg-black/85"
      >
        Made with CSS Frosting<span className="sr-only"> (opens the editable design in a new tab)</span>
      </a>
    </main>
  )
}
