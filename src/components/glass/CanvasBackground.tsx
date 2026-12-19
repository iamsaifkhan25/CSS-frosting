import type { CanvasTheme } from '@/lib/glass'

/** Colourful backdrop that makes the glass effect visible. `compact` is a single
 * centred glow for small preview tiles; the default is the full generator scene. */
export default function CanvasBackground({ theme, compact = false }: { theme: CanvasTheme; compact?: boolean }) {
  if (compact) {
    const glow: Record<CanvasTheme, string> = {
      aurora: 'from-cyan-500/35 to-blue-500/35',
      sunset: 'from-orange-500/30 to-yellow-500/30',
      ocean: 'from-teal-500/30 to-emerald-500/30',
      cyberpunk: 'from-purple-500/30 to-pink-500/30',
    }
    return (
      <div aria-hidden className="absolute inset-0 pointer-events-none">
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2/3 aspect-square bg-gradient-to-r ${glow[theme]} rounded-full blur-3xl`} />
        <div className="absolute top-[20%] left-[15%] w-16 h-16 rounded-full bg-white/10 blur-md" />
        <div className="absolute bottom-[18%] right-[18%] w-10 h-10 rounded-full bg-white/10 blur-sm" />
      </div>
    )
  }
  return (
    <div aria-hidden className="absolute inset-0 pointer-events-none overflow-hidden">
      {theme === 'aurora' && (
        <div className="w-full h-full bg-[#0a0a0c] relative">
          <div className="absolute top-1/4 left-1/4 w-[35rem] h-[35rem] bg-gradient-to-r from-cyan-500/30 to-blue-600/30 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-[35rem] h-[35rem] bg-gradient-to-r from-purple-600/30 to-pink-500/30 rounded-full blur-[120px] animation-delay-2000 animate-pulse" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[20rem] h-[20rem] bg-yellow-500/15 rounded-full blur-[90px]" />
        </div>
      )}
      {theme === 'sunset' && (
        <div className="w-full h-full bg-gradient-to-tr from-[#521c00] via-[#1a0800] to-black relative">
          <div className="absolute top-1/3 left-1/3 w-[30rem] h-[30rem] bg-orange-500/20 rounded-full blur-[110px]" />
        </div>
      )}
      {theme === 'ocean' && (
        <div className="w-full h-full bg-gradient-to-tr from-[#002f52] via-[#000e1a] to-black relative">
          <div className="absolute top-1/2 left-2/3 w-[25rem] h-[25rem] bg-teal-500/15 rounded-full blur-[100px]" />
        </div>
      )}
      {theme === 'cyberpunk' && (
        <div className="w-full h-full bg-gradient-to-tr from-[#3a084c] via-[#0d0012] to-black relative">
          <div className="absolute bottom-1/4 left-1/4 w-[30rem] h-[30rem] bg-fuchsia-500/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute top-1/4 right-1/4 w-[25rem] h-[25rem] bg-cyan-500/15 rounded-full blur-[100px]" />
        </div>
      )}
      {/* Crisp shapes behind the glass so the blur is actually visible */}
      <div className="absolute top-[22%] left-[30%] w-24 h-24 rounded-full bg-gradient-to-br from-white/25 to-white/0 border border-white/10" />
      <div className="absolute bottom-[20%] right-[28%] w-16 h-16 rotate-12 rounded-xl bg-gradient-to-br from-white/20 to-white/0 border border-white/10" />
    </div>
  )
}
