'use client'

import { useId, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { NOISE_DATA_URL, REFRACTION_NOISE, refractionScale, ringStyle, toReactStyle, type GlassParams } from '@/lib/glass'
import type { TemplateId } from '@/lib/presets'

/** Text colour inside a preview: light text for dark backdrops, dark for light ones. */
export type Ink = 'light' | 'dark'

const subscribeNothing = () => () => {}

/** Only Chromium-based browsers apply an SVG filter inside backdrop-filter. */
export function useSupportsRefraction(): boolean {
  return useSyncExternalStore(
    subscribeNothing,
    () => {
      const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands
      return !!brands?.some((b) => b.brand === 'Chromium')
    },
    () => false,
  )
}

interface SurfaceProps {
  params: GlassParams
  ink?: Ink
  className?: string
  children: ReactNode
}

/** The glass element itself. The grain (::before) and gradient rim (::after) layers
 * sit between the glass fill and its content, the same structure as the exported CSS. */
export function GlassSurface({ params, ink = 'light', className = '', children }: SurfaceProps) {
  const id = useId().replace(/:/g, '')
  const liquid = useSupportsRefraction() && params.refraction > 0
  const filterId = `cf-refract-${id}`
  const style = toReactStyle(params)
  if (liquid) {
    const backdrop = `url(#${filterId}) ${style.backdropFilter}`
    style.backdropFilter = backdrop
  }
  const ring = ringStyle(params)
  return (
    <div style={style} data-ink={ink} className={`relative isolate ${className}`}>
      {liquid && (
        <svg width="0" height="0" aria-hidden className="absolute">
          <filter id={filterId} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence
              type="fractalNoise"
              baseFrequency={REFRACTION_NOISE.baseFrequency}
              numOctaves={REFRACTION_NOISE.octaves}
              seed={REFRACTION_NOISE.seed}
              result="noise"
            />
            <feGaussianBlur in="noise" stdDeviation={REFRACTION_NOISE.softness} result="soft" />
            <feDisplacementMap in="SourceGraphic" in2="soft" scale={refractionScale(params)} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {params.noise > 0 && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ borderRadius: 'inherit', backgroundImage: `url("${NOISE_DATA_URL}")`, opacity: params.noise / 100 }}
        />
      )}
      {ring && <span aria-hidden style={ring} />}
      {children}
    </div>
  )
}

const editableInput =
  'bg-transparent border-b border-transparent hover:border-white/15 focus:border-white/30 focus:outline-none'

function CreditCard({ editable }: { editable: boolean }) {
  const [holder, setHolder] = useState('Alexis Vance')
  const [number, setNumber] = useState('••••  ••••  ••••  8092')
  const [expiry, setExpiry] = useState('06/29')
  return (
    <>
      <div className="flex justify-between items-start">
        <div className="flex flex-col space-y-0.5">
          <span className="text-[8px] font-mono uppercase tracking-widest text-white/50 font-bold">Project Vault</span>
          <span className="text-[10px] font-semibold text-white/85">Glass Card</span>
        </div>
        <div className="w-9 h-6 bg-gradient-to-tr from-yellow-600 via-yellow-400 to-yellow-600 border border-yellow-700/30 rounded-md shadow-inner" />
      </div>
      {editable ? (
        <input
          aria-label="Card number"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          className={`${editableInput} text-base font-mono tracking-widest text-white/90 my-2 w-full text-center`}
        />
      ) : (
        <div className="text-base font-mono tracking-widest text-white/90 my-2 text-center">{number}</div>
      )}
      <div className="flex justify-between items-end">
        <div className="space-y-0.5">
          <span className="text-[7px] font-mono uppercase tracking-wider text-white/50 block">Card Holder</span>
          {editable ? (
            <input
              aria-label="Card holder"
              value={holder}
              onChange={(e) => setHolder(e.target.value)}
              className={`${editableInput} text-[10px] font-medium text-white/85 uppercase w-32`}
            />
          ) : (
            <span className="text-[10px] font-medium text-white/85 uppercase">{holder}</span>
          )}
        </div>
        <div className="space-y-0.5 text-right">
          <span className="text-[7px] font-mono uppercase tracking-wider text-white/50 block">Expires</span>
          {editable ? (
            <input
              aria-label="Expiry date"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
              className={`${editableInput} text-[10px] font-mono text-white/85 w-12 text-right`}
            />
          ) : (
            <span className="text-[10px] font-mono text-white/85">{expiry}</span>
          )}
        </div>
      </div>
    </>
  )
}

function LoginForm({ editable }: { editable: boolean }) {
  const [title, setTitle] = useState('Vault Access')
  const [desc, setDesc] = useState('Sign in to continue to your workspace')
  return (
    <>
      <div className="space-y-1 text-center">
        {editable ? (
          <>
            <input aria-label="Title" value={title} onChange={(e) => setTitle(e.target.value)} className={`${editableInput} text-sm font-bold text-center w-full`} />
            <input aria-label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} className={`${editableInput} text-[9px] text-white/55 text-center w-full`} />
          </>
        ) : (
          <>
            <p className="text-sm font-bold">{title}</p>
            <p className="text-[9px] text-white/55">{desc}</p>
          </>
        )}
      </div>
      <div className="space-y-2.5">
        {['Email address', 'Password'].map((label, i) => (
          <div key={label} className="space-y-0.5">
            <span className="text-[8px] text-white/65 font-semibold uppercase">{label}</span>
            <div className="w-full bg-white/5 border border-white/10 rounded-md py-1.5 px-3 text-[10px] text-white/40">
              {i === 0 ? 'you@studio.io' : '••••••••••••'}
            </div>
          </div>
        ))}
      </div>
      <div className="w-full bg-white text-black py-1.5 rounded-lg text-[10px] font-bold text-center mt-2">Sign in</div>
    </>
  )
}

function Sidebar() {
  return (
    <>
      <div className="space-y-5">
        <div className="flex items-center space-x-2 px-1">
          <div className="w-4 h-4 bg-white/10 border border-white/20 rounded flex items-center justify-center">
            <div className="w-2 h-2 bg-white rounded-full" />
          </div>
          <span className="text-[10px] font-bold tracking-wide uppercase text-white/85">Vault Engine</span>
        </div>
        <nav className="space-y-1">
          {['Dashboard', 'Analytics', 'Access Control', 'Settings'].map((item, idx) => (
            <div
              key={item}
              className={`flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-[9px] ${
                idx === 0 ? 'bg-white/10 text-white font-semibold border-l-2 border-white' : 'text-white/55'
              }`}
            >
              <div className="w-1 h-1 bg-white/40 rounded-full" />
              <span>{item}</span>
            </div>
          ))}
        </nav>
      </div>
      <div className="bg-white/5 border border-white/10 rounded-lg p-2 flex items-center space-x-2">
        <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-cyan-400 to-indigo-500 flex items-center justify-center text-[8px] font-bold text-white">AV</div>
        <div className="flex-1 truncate">
          <p className="text-[9px] font-bold leading-none text-white/95">Alexis Vance</p>
          <p className="text-[7px] text-white/50 mt-0.5 uppercase tracking-wider font-semibold">Dev Principal</p>
        </div>
      </div>
    </>
  )
}

function Buttons() {
  return (
    <>
      <span className="text-[9px] font-mono uppercase tracking-widest text-white/55 font-bold">Buttons &amp; tags</span>
      <div className="flex flex-wrap gap-3 justify-center items-center">
        <span className="px-4 py-2 rounded-full bg-white/10 border border-white/25 text-xs font-bold text-white">Primary action</span>
        <span className="px-3.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[10px] font-semibold text-white/85">Secondary</span>
        <span className="px-2.5 py-1 rounded-md bg-purple-500/10 border border-purple-500/25 text-[9px] font-mono text-purple-300">Active tag</span>
      </div>
    </>
  )
}

function Navbar() {
  return (
    <>
      <div className="flex items-center space-x-2">
        <div className="w-5 h-5 bg-white/20 rounded-md" />
        <span className="text-xs font-bold tracking-wide">Brand.io</span>
      </div>
      <div className="flex space-x-3 text-[10px] font-semibold text-white/65">
        <span>Home</span>
        <span>Docs</span>
        <span>Blog</span>
      </div>
      <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[8px]">U</div>
    </>
  )
}

function Tooltip() {
  return (
    <>
      <div className="flex items-center space-x-1">
        <Sparkles className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
        <span className="text-[10px] font-bold text-white/95">Pro hint</span>
      </div>
      <p className="text-[9px] text-white/70 leading-relaxed">Backdrop blur above 20px gives a dense, heavily frosted pane.</p>
    </>
  )
}

function EliteCard() {
  return (
    <>
      <div className="flex justify-between items-start">
        <div className="flex flex-col">
          <span className="text-[8px] font-mono uppercase tracking-widest text-yellow-400 font-bold flex items-center">
            <Sparkles className="w-2.5 h-2.5 mr-1 fill-yellow-400 text-yellow-400" />
            <span>Vault Elite</span>
          </span>
          <span className="text-[10px] font-bold text-white uppercase">Hyperion Card</span>
        </div>
        <div className="w-9 h-6 bg-gradient-to-tr from-yellow-500 via-yellow-300 to-yellow-500 border border-yellow-400/50 rounded-md flex items-center justify-center text-[6px] text-black font-bold uppercase tracking-widest">
          Gold
        </div>
      </div>
      <div className="text-base font-mono tracking-widest text-white/95 my-3 text-center">4012 9821 6604 9922</div>
      <div className="flex justify-between items-end">
        <div className="space-y-0.5">
          <span className="text-[7px] font-mono uppercase tracking-wider text-white/55 block">Member</span>
          <span className="text-[10px] font-semibold text-white/90 uppercase">Dr. Evelyn Sterling</span>
        </div>
        <div className="text-right">
          <span className="text-[7px] font-mono uppercase tracking-wider text-white/55 block">Valid thru</span>
          <span className="text-[10px] font-semibold text-white/90 font-mono">12/32</span>
        </div>
      </div>
    </>
  )
}

function ServerWidget() {
  return (
    <>
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-1.5">
          <Sparkles className="w-3 h-3 text-yellow-400 fill-yellow-400" />
          <span className="text-[9px] font-bold text-white/85 uppercase tracking-wider">Server status</span>
        </div>
        <span className="text-[8px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">ONLINE</span>
      </div>
      <div className="space-y-0.5">
        <span className="text-[8px] text-white/55 font-bold uppercase">CPU core load</span>
        <div className="flex items-baseline space-x-1">
          <span className="text-2xl font-bold tracking-tight">88.42%</span>
          <span className="text-[10px] text-emerald-300 font-bold">↑ 12%</span>
        </div>
      </div>
      <div className="w-full h-12 bg-white/5 border border-white/10 rounded-lg p-1 flex items-end">
        <svg className="w-full h-full" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden>
          <path d="M 0 25 Q 15 5, 30 20 T 60 10 T 90 5 L 100 8" fill="none" stroke="#eab308" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <div className="flex justify-between text-[8px] text-white/55 border-t border-white/10 pt-2.5 font-bold uppercase">
        <span>Cluster hits</span>
        <span className="font-mono text-white/75">1.2B reqs</span>
      </div>
    </>
  )
}

function Pricing() {
  return (
    <>
      <div className="text-center space-y-1">
        <span className="text-[8px] bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Pro</span>
        <p className="text-2xl font-bold tracking-tight text-white mt-1">
          $12<span className="text-xs text-white/50 font-normal">/mo</span>
        </p>
      </div>
      <div className="space-y-1.5 border-t border-white/10 pt-3">
        {['Unlimited projects', 'Real-time sync', 'Priority support'].map((feat) => (
          <div key={feat} className="flex items-center space-x-2 text-[9px] text-white/70">
            <span className="w-1 h-1 bg-cyan-400 rounded-full" />
            <span>{feat}</span>
          </div>
        ))}
      </div>
      <div className="w-full bg-white text-black py-2 rounded-xl text-xs font-bold text-center">Choose plan</div>
    </>
  )
}

function Player() {
  return (
    <>
      <div className="flex space-x-3 items-center">
        <div className="w-12 h-12 rounded-lg bg-gradient-to-tr from-pink-500 to-rose-400 flex items-center justify-center shadow-md">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-white truncate">Neon Nights</p>
          <p className="text-[9px] text-white/55 truncate">Lofi Dreamscape</p>
        </div>
      </div>
      <div className="w-full bg-white/10 h-1 rounded-full overflow-hidden">
        <div className="bg-pink-500 w-1/3 h-full rounded-full" />
      </div>
      <div className="flex justify-between text-[7px] text-white/45 font-mono">
        <span>0:45</span>
        <span>2:15</span>
      </div>
    </>
  )
}

function Wallet() {
  return (
    <>
      <div className="flex justify-between items-start">
        <div className="space-y-0.5">
          <span className="text-[7px] font-mono text-white/55 uppercase tracking-wider block">Wallet balance</span>
          <span className="text-xl font-bold tracking-tight text-white">$14,204.88</span>
        </div>
        <span className="text-[8px] bg-white/10 border border-white/15 text-white/75 px-2 py-0.5 rounded font-mono">0x4e…9f</span>
      </div>
      <div className="space-y-2">
        <div className="flex justify-between text-[9px] text-white/70">
          <span>Ethereum (ETH)</span>
          <span className="font-bold">3.24 ETH</span>
        </div>
        <div className="flex justify-between text-[9px] text-white/70">
          <span>USD Coin (USDC)</span>
          <span className="font-bold">4,120.00 USDC</span>
        </div>
      </div>
    </>
  )
}

function Analytics() {
  return (
    <>
      <div className="flex justify-between items-center">
        <span className="text-[9px] font-bold text-white/75 uppercase tracking-wide">Live data engine</span>
        <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[
          ['Active nodes', '48 / 50'],
          ['Bandwidth', '1.2 Gbps'],
        ].map(([label, value]) => (
          <div key={label} className="bg-white/5 border border-white/10 p-2.5 rounded-lg">
            <p className="text-[7px] text-white/55 uppercase font-semibold">{label}</p>
            <p className="text-sm font-bold text-white mt-0.5">{value}</p>
          </div>
        ))}
      </div>
    </>
  )
}

/** Layout classes for each template's glass element. */
const LAYOUT: Record<TemplateId, string> = {
  card: 'w-[384px] max-w-full aspect-[1.6] p-6 flex flex-col justify-between',
  login: 'w-[280px] max-w-full p-5 flex flex-col space-y-4',
  sidebar: 'w-[220px] h-[260px] p-4 flex flex-col justify-between',
  buttons: 'p-6 flex flex-col space-y-4 items-center justify-center',
  navbar: 'w-[384px] max-w-full p-4 flex items-center justify-between',
  tooltip: 'w-[200px] p-4 flex flex-col space-y-2',
  'elite-card': 'w-[384px] max-w-full aspect-[1.6] p-6 flex flex-col justify-between',
  server: 'w-[260px] p-5 flex flex-col space-y-3.5',
  pricing: 'w-[240px] p-5 flex flex-col space-y-4',
  player: 'w-[260px] p-5 flex flex-col space-y-3',
  wallet: 'w-[280px] max-w-full p-5 flex flex-col space-y-4',
  analytics: 'w-[260px] p-5 flex flex-col space-y-3.5',
}

interface TemplateProps {
  template: TemplateId
  params: GlassParams
  ink?: Ink
  /** Let the user edit the demo text (generator only). */
  editable?: boolean
}

export default function GlassTemplate({ template, params, ink = 'light', editable = false }: TemplateProps) {
  let content: ReactNode
  switch (template) {
    case 'card':
      content = <CreditCard editable={editable} />
      break
    case 'login':
      content = <LoginForm editable={editable} />
      break
    case 'sidebar':
      content = <Sidebar />
      break
    case 'buttons':
      content = <Buttons />
      break
    case 'navbar':
      content = <Navbar />
      break
    case 'tooltip':
      content = <Tooltip />
      break
    case 'elite-card':
      content = <EliteCard />
      break
    case 'server':
      content = <ServerWidget />
      break
    case 'pricing':
      content = <Pricing />
      break
    case 'player':
      content = <Player />
      break
    case 'wallet':
      content = <Wallet />
      break
    case 'analytics':
      content = <Analytics />
      break
  }
  return (
    <GlassSurface params={params} ink={ink} className={`text-white text-left ${LAYOUT[template]}`}>
      {content}
    </GlassSurface>
  )
}
