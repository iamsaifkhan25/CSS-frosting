import { LIGHT_THEMES, hexToRgb, relativeLuminance, type Backdrop, type CanvasTheme } from '@/lib/glass'

/** Crisp shapes behind the glass so the blur is actually visible. */
function Shapes({ dark }: { dark: boolean }) {
  const tone = dark ? 'from-slate-900/30 to-slate-900/0 border-slate-900/15' : 'from-white/25 to-white/0 border-white/10'
  return (
    <>
      <div className={`absolute top-[22%] left-[30%] w-24 h-24 rounded-full bg-gradient-to-br border ${tone}`} />
      <div className={`absolute bottom-[20%] right-[28%] w-16 h-16 rotate-12 rounded-xl bg-gradient-to-br border ${tone}`} />
    </>
  )
}

function ThemeScene({ theme }: { theme: CanvasTheme }) {
  return (
    <>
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
      {theme === 'daylight' && (
        <div className="w-full h-full bg-gradient-to-br from-[#dfe7ff] via-[#f7eef8] to-[#e3f6fb] relative">
          <div className="absolute top-[15%] left-[20%] w-[24rem] h-[24rem] bg-sky-400/40 rounded-full blur-[90px]" />
          <div className="absolute bottom-[10%] right-[15%] w-[22rem] h-[22rem] bg-pink-400/35 rounded-full blur-[90px]" />
        </div>
      )}
      {theme === 'paper' && (
        <div className="w-full h-full bg-[#f3ede2] relative">
          <div className="absolute top-[20%] right-[22%] w-[20rem] h-[20rem] bg-orange-400/35 rounded-full blur-[80px]" />
          <div className="absolute bottom-[15%] left-[18%] w-[18rem] h-[18rem] bg-teal-400/30 rounded-full blur-[80px]" />
        </div>
      )}
    </>
  )
}

const COMPACT_GLOW: Record<CanvasTheme, string> = {
  aurora: 'from-cyan-500/35 to-blue-500/35',
  sunset: 'from-orange-500/30 to-yellow-500/30',
  ocean: 'from-teal-500/30 to-emerald-500/30',
  cyberpunk: 'from-purple-500/30 to-pink-500/30',
  daylight: 'from-sky-400/45 to-pink-400/45',
  paper: 'from-orange-400/40 to-teal-400/40',
}

const COMPACT_BASE: Record<CanvasTheme, string> = {
  // Dark scenes paint their own base so tiles stay dark in the light site theme.
  aurora: 'bg-[#111114]',
  sunset: 'bg-[#130c08]',
  ocean: 'bg-[#08101a]',
  cyberpunk: 'bg-[#100814]',
  daylight: 'bg-gradient-to-br from-[#dfe7ff] to-[#f7eef8]',
  paper: 'bg-[#f3ede2]',
}

/** Is this backdrop light enough that dark shapes (and usually dark text) read better? */
export function isLightBackdrop(b: Backdrop): boolean {
  if (b.kind === 'theme') return LIGHT_THEMES.includes(b.theme)
  if (b.kind === 'color') return relativeLuminance(hexToRgb(b.color)) > 0.4
  return !!b.average && relativeLuminance(hexToRgb(b.average)) > 0.4
}

/** Colourful backdrop that makes the glass effect visible. `compact` is a single
 * centred glow for small preview tiles; the default is the full generator scene. */
export default function CanvasBackground({ theme, compact = false }: { theme: CanvasTheme | Backdrop; compact?: boolean }) {
  const backdrop: Backdrop = typeof theme === 'string' ? { kind: 'theme', theme } : theme
  const light = isLightBackdrop(backdrop)

  if (compact && backdrop.kind === 'theme') {
    return (
      <div aria-hidden data-ink="light" className={`absolute inset-0 pointer-events-none ${COMPACT_BASE[backdrop.theme]}`}>
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2/3 aspect-square bg-gradient-to-r ${COMPACT_GLOW[backdrop.theme]} rounded-full blur-3xl`} />
        <div className={`absolute top-[20%] left-[15%] w-16 h-16 rounded-full blur-md ${light ? 'bg-slate-900/15' : 'bg-white/10'}`} />
        <div className={`absolute bottom-[18%] right-[18%] w-10 h-10 rounded-full blur-sm ${light ? 'bg-slate-900/15' : 'bg-white/10'}`} />
      </div>
    )
  }
  return (
    <div aria-hidden data-ink="light" className="absolute inset-0 pointer-events-none overflow-hidden">
      {backdrop.kind === 'theme' && <ThemeScene theme={backdrop.theme} />}
      {backdrop.kind === 'color' && <div className="w-full h-full" style={{ backgroundColor: backdrop.color }} />}
      {backdrop.kind === 'image' && (
        <div className="w-full h-full bg-center bg-cover" style={{ backgroundImage: `url("${backdrop.src.replace(/"/g, '%22')}")` }} />
      )}
      {backdrop.kind !== 'image' && <Shapes dark={light} />}
    </div>
  )
}
