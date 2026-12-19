'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import { Paintbrush, LayoutGrid, Sparkles, Code } from 'lucide-react'
import Footer from '@/components/Footer'

export default function HomeClient() {
  const [coords, setCoords] = useState({ x: 0, y: 0 })
  const [isHovered, setIsHovered] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!cardRef.current) return
    const card = cardRef.current
    const rect = card.getBoundingClientRect()
    
    // Calculate relative mouse position (from center of the card)
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    
    // Normalize coordinates (values between -1 and 1)
    const normalizedX = x / (rect.width / 2)
    const normalizedY = y / (rect.height / 2)

    setCoords({ x: normalizedX, y: normalizedY })
  }

  const handleMouseLeave = () => {
    setIsHovered(false)
    setCoords({ x: 0, y: 0 })
  }

  // Calculate tilt transform
  const rotateX = isHovered ? -coords.y * 20 : 0
  const rotateY = isHovered ? coords.x * 20 : 0
  const glowX = isHovered ? (coords.x + 1) * 50 : 50
  const glowY = isHovered ? (coords.y + 1) * 50 : 50

  return (
    <div className="flex-1 bg-[#050505] relative overflow-hidden flex flex-col items-center justify-between select-none">
      {/* Dynamic Background Blurs */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-tr from-purple-600/15 to-pink-500/15 blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[10%] right-[-10%] w-[55vw] h-[55vw] rounded-full bg-gradient-to-tr from-cyan-600/15 to-blue-500/15 blur-[150px] animation-delay-2000 animate-pulse"></div>
        <div className="absolute top-[40%] left-[50%] -translate-x-1/2 w-[30vw] h-[30vw] rounded-full bg-yellow-500/5 blur-[100px]"></div>
      </div>

      {/* Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none z-0"></div>

      {/* Hero Section */}
      <section className="relative z-10 w-full max-w-7xl px-6 pt-20 pb-16 md:py-32 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center flex-1">
        {/* Left Side: Copywriting */}
        <div className="lg:col-span-7 flex flex-col space-y-6 text-left">
          <div className="inline-flex items-center space-x-2 bg-white/5 border border-white/10 rounded-full px-3 py-1 text-xs font-semibold text-white/80 w-fit backdrop-blur-md shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
            <span>Free &amp; open source</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
            Design <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 drop-shadow-[0_2px_10px_rgba(168,85,247,0.15)]">
              Glassmorphic
            </span> UI
          </h1>

          <p className="text-sm md:text-base text-white/55 leading-relaxed max-w-xl">
            Tune blur, tint, edges and shadows on real components, check the text contrast, then copy the result as CSS, Tailwind, React or styled-components. No sign-up, nothing to install.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <Link
              href="/generator"
              className="bg-white hover:bg-white/90 text-black font-bold px-7 py-3.5 rounded-full text-xs transition-all duration-200 flex items-center justify-center space-x-2 shadow-[0_4px_25px_rgba(255,255,255,0.2)] hover:shadow-[0_4px_30px_rgba(255,255,255,0.3)] active:scale-95"
            >
              <Paintbrush className="w-4 h-4" />
              <span>Open the generator</span>
            </Link>

            <Link
              href="/presets"
              className="bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white font-bold px-7 py-3.5 rounded-full text-xs transition-all duration-200 flex items-center justify-center space-x-2 backdrop-blur-md active:scale-95"
            >
              <LayoutGrid className="w-4 h-4 text-white/80" />
              <span>Browse presets</span>
            </Link>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-6 pt-10 border-t border-white/5 max-w-md">
            <div>
              <p className="text-xl md:text-2xl font-bold text-white">12</p>
              <p className="text-[10px] text-white/50 font-semibold uppercase tracking-wider">Live components</p>
            </div>
            <div>
              <p className="text-xl md:text-2xl font-bold text-white">5</p>
              <p className="text-[10px] text-white/50 font-semibold uppercase tracking-wider">Export formats</p>
            </div>
            <div>
              <p className="text-xl md:text-2xl font-bold text-white">12</p>
              <p className="text-[10px] text-white/50 font-semibold uppercase tracking-wider leading-tight">Free presets</p>
            </div>
          </div>
        </div>

        {/* Right Side: Interactive Tilt Card Demo */}
        <div className="lg:col-span-5 flex items-center justify-center perspective-[1000px]">
          <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={handleMouseLeave}
            className="w-80 md:w-96 aspect-[1.6] relative cursor-pointer"
          >
            {/* The actual 3D visual card */}
            <div
              style={{
                transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
                transition: isHovered ? 'none' : 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)',
              }}
              className="w-full h-full rounded-2xl p-6 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden transition-all duration-300 flex flex-col justify-between pointer-events-none"
            >
              {/* Real-time Glass Styling applied to Card */}
              <div 
                className="absolute inset-0 -z-10 bg-white/10 backdrop-blur-[16px] border border-white/15 rounded-2xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.02) 100%)',
                }}
              ></div>

              {/* Glowing Mouse Tracker Overlay inside the glass */}
              <div
                style={{
                  background: `radial-gradient(120px circle at ${glowX}% ${glowY}%, rgba(255,255,255,0.18), transparent 80%)`,
                  transition: isHovered ? 'none' : 'background 0.5s ease',
                }}
                className="absolute inset-0 pointer-events-none rounded-2xl z-0"
              ></div>

              {/* Card Content Header */}
              <div className="flex justify-between items-start z-10">
                <div className="flex flex-col space-y-1">
                  <span className="text-[9px] font-mono uppercase tracking-widest text-white/45 font-semibold">CSS Frosting</span>
                  <span className="text-xs font-semibold text-white/80">Interactive Demo Card</span>
                </div>
                <div className="w-9 h-6 bg-gradient-to-tr from-white/20 to-white/5 border border-white/10 rounded-md shadow-inner flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full animate-ping"></div>
                </div>
              </div>

              {/* Card Content Middle (Hover Notice) */}
              <div className="my-2 z-10">
                <p className="text-xs font-mono tracking-wider text-white/50">MOVE MOUSE TO TILT ME</p>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="text-[10px] font-mono text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                    X: {coords.x.toFixed(2)}
                  </span>
                  <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                    Y: {coords.y.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Card Content Footer */}
              <div className="flex justify-between items-end z-10">
                <div className="space-y-0.5">
                  <span className="text-[8px] font-mono uppercase tracking-wider text-white/35 block">User Interface</span>
                  <span className="text-[11px] font-medium text-white/70 uppercase">Interactive Glass</span>
                </div>
                <div className="space-y-0.5 text-right">
                  <span className="text-[8px] font-mono uppercase tracking-wider text-white/35 block">Format</span>
                  <span className="text-[11px] font-medium text-white/70 font-mono">3D RENDERED</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Matrix Section */}
      <section className="w-full bg-[#080808] border-t border-white/10 relative z-10 py-16 px-6">
        <div className="max-w-7xl mx-auto flex flex-col space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
              Three tools, one engine
            </h2>
            <p className="text-xs md:text-sm text-white/60 max-w-xl mx-auto">
              Design it, start from a preset, or check code you already have.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <Link
              href="/generator"
              className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 flex flex-col space-y-4 hover:border-white/15 hover:bg-white/[0.04] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
            >
              <div className="bg-purple-500/10 border border-purple-500/25 text-purple-400 p-3 rounded-xl w-fit">
                <Paintbrush className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-white text-base">Generator</h3>
              <p className="text-xs text-white/60 leading-relaxed">
                Sliders or exact values for blur, saturation, tint, edge, shadow and grain, previewed on twelve components over four backdrops. Share any design as a link.
              </p>
            </Link>

            {/* Feature 2 */}
            <Link
              href="/generator"
              className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 flex flex-col space-y-4 hover:border-white/15 hover:bg-white/[0.04] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
            >
              <div className="bg-cyan-500/10 border border-cyan-500/25 text-cyan-400 p-3 rounded-xl w-fit">
                <Code className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-white text-base">Five export formats</h3>
              <p className="text-xs text-white/60 leading-relaxed">
                Plain CSS with an optional @supports fallback, Tailwind v4 classes, React inline styles, styled-components and CSS variables. One click to copy.
              </p>
            </Link>

            {/* Feature 3 */}
            <Link
              href="/analyzer"
              className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 flex flex-col space-y-4 hover:border-white/15 hover:bg-white/[0.04] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
            >
              <div className="bg-yellow-500/10 border border-yellow-500/25 text-yellow-400 p-3 rounded-xl w-fit">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-white text-base">Analyzer</h3>
              <p className="text-xs text-white/60 leading-relaxed">
                Paste CSS, Tailwind or styled-components and get a score, a checklist, a live preview and a text-contrast estimate.
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* Short, accurate guide to the technique */}
      <section className="w-full bg-[#050505] border-t border-white/5 relative z-10 py-24 px-6">
        <div className="max-w-4xl mx-auto flex flex-col space-y-12">
          <div className="border-b border-white/5 pb-8">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">How CSS glassmorphism works</h2>
            <p className="mt-6 text-sm md:text-base text-white/65 leading-relaxed">
              Glassmorphism is the frosted-glass look used in macOS, iOS and Windows Fluent: a translucent panel that blurs whatever sits
              behind it. In CSS it comes down to four properties working together. Here is what each does and what to watch out for.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs md:text-sm text-white/60 leading-relaxed">
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white">The four ingredients</h3>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong className="text-white">A translucent fill.</strong> Usually <code className="text-purple-300">rgba(255, 255, 255, 0.1)</code> or
                  similar. Around 5–25% reads as glass; much more and it turns into a plain tinted panel.
                </li>
                <li>
                  <strong className="text-white">Backdrop blur.</strong> <code className="text-purple-300">backdrop-filter: blur(16px)</code> blurs the content
                  behind the element, not the element itself. This is what makes it frosted.
                </li>
                <li>
                  <strong className="text-white">A light edge.</strong> A 1px border at low white opacity catches the light and separates the panel from a
                  background of a similar colour.
                </li>
                <li>
                  <strong className="text-white">A soft shadow.</strong> A wide, faint <code className="text-purple-300">box-shadow</code> lifts the panel and
                  gives the page some depth.
                </li>
              </ul>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white">Browser support and fallbacks</h3>
              <p>
                Every current browser supports <code className="text-purple-300">backdrop-filter</code>. Safari before version 18 needs the
                <code className="text-purple-300"> -webkit-backdrop-filter</code> prefix as well, which every export here includes.
              </p>
              <p>
                For anything older, put a more opaque background in an <code className="text-purple-300">@supports not (backdrop-filter: blur(1px))</code>
                block so text stays readable. The CSS export can add that fallback for you.
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white">Readability</h3>
              <p>
                Glass sits on top of other content, so text contrast changes with whatever is behind it. More blur and a slightly denser fill
                both help. The generator and analyzer estimate WCAG contrast for each backdrop so you can spot problems early, but always
                check against your real background.
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white">Performance</h3>
              <p>
                Each blurred element is composited separately by the GPU. A few panels are fine; dozens of overlapping ones, or very large blur
                radii, can make scrolling stutter on low-end phones. Blur values above about 40px rarely look different, so keep them modest.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  )
}
