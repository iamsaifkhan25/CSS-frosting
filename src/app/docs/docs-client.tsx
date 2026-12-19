'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Sparkles, Info, AlertTriangle, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react'
import Footer from '@/components/Footer'
import { FAQS } from './faqs'

export default function Docs() {
  const [copiedSection, setCopiedSection] = useState<string | null>(null)

  const copyCode = (sectionId: string, code: string) => {
    navigator.clipboard.writeText(code)
    setCopiedSection(sectionId)
    setTimeout(() => setCopiedSection(null), 2000)
  }

  const cssTemplate = `.glass-box {
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(12px) saturate(120%);
  -webkit-backdrop-filter: blur(12px) saturate(120%);
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3);
  border-radius: 12px;
}`

  const tailwindTemplate = `// Custom Tailwind v4 Glass utility definition
<div className="bg-white/15 backdrop-blur-md backdrop-saturate-120 border border-white/20 shadow-2xl rounded-xl">
  ...
</div>`

  const styledComponentsTemplate = `import styled from 'styled-components';

export const GlassBox = styled.div\`
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(12px) saturate(120%);
  -webkit-backdrop-filter: blur(12px) saturate(120%);
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3);
  border-radius: 12px;
\`;`

  const [openFaq, setOpenFaq] = useState<number | null>(null)

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index)
  }


  return (
    <div className="flex-1 bg-canvas text-white flex flex-col relative">
      
      {/* Background grids */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff01_1px,transparent_1px),linear-gradient(to_bottom,#ffffff01_1px,transparent_1px)] bg-[size:60px_60px] pointer-events-none z-0"></div>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto px-6 py-12 relative z-10 w-full flex-1 flex flex-col space-y-12">
        
        {/* Header */}
        <div className="border-b border-white/5 pb-8 space-y-3">
          <h1 className="text-3xl font-extrabold tracking-tight">Documentation</h1>
          <p className="text-sm text-white/70 leading-relaxed">
            How glassmorphism works in CSS, how to use the exported code, and what each browser supports.
          </p>
        </div>

        {/* Section: Quick start */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-400" />
            Quick start
          </h2>
          <p className="text-sm text-white/75">
            There is nothing to install. Every export is plain CSS (or a Tailwind, React, SCSS or token wrapper around it), so it works in any
            project.
          </p>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              ['Start', 'Pick a preset, or open the generator and choose the component closest to yours.', '/presets', 'Browse presets'],
              ['Tune', 'Adjust the glass, then switch the backdrop to something like your page, or upload a screenshot of it, and watch the contrast badge.', '/generator', 'Open the generator'],
              ['Copy', 'Choose a format (CSS, Tailwind, @utility, React, styled-components, SCSS, CSS variables or tokens), rename the class if you like, and copy.', '/generator', 'Export a style'],
            ].map(([title, body, href, cta], i) => (
              <li key={title} className="bg-white/[0.02] border border-white/10 rounded-xl p-4 flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-purple-300">
                  {i + 1}. {title}
                </span>
                <p className="text-sm text-white/75 leading-relaxed flex-1">{body}</p>
                <Link href={href} className="text-sm font-semibold text-white underline underline-offset-4 hover:text-white/80 w-fit">
                  {cta}
                </Link>
              </li>
            ))}
          </ol>
        </section>

        {/* Section: Anatomy */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-yellow-400" />
            <span>The Anatomy of Glassmorphism</span>
          </h2>
          <p className="text-xs md:text-sm text-white/70 leading-relaxed">
            Glassmorphism is a popular design style that relies on translucent overlays, light reflections, and multi-layered shadows to give elements a physical, frosted glass appearance. To achieve a realistic look, you need four core styling variables:
          </p>

          {/* Table */}
          <div className="overflow-x-auto border border-white/10 rounded-xl bg-black/30 backdrop-blur-md">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-white/5 font-bold text-white/80">
                  <th className="p-3">CSS Property</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Standard Syntax</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-white/70">
                <tr>
                  <td className="p-3 font-mono text-purple-400">background</td>
                  <td className="p-3">Semi-transparent solid color or light linear gradient.</td>
                  <td className="p-3 font-mono">rgba(255, 255, 255, 0.15)</td>
                </tr>
                <tr>
                  <td className="p-3 font-mono text-purple-400">backdrop-filter</td>
                  <td className="p-3">Blurs and saturates the elements directly underneath.</td>
                  <td className="p-3 font-mono">blur(16px) saturate(120%)</td>
                </tr>
                <tr>
                  <td className="p-3 font-mono text-purple-400">border</td>
                  <td className="p-3">Simulates glass thickness and light specular reflections.</td>
                  <td className="p-3 font-mono">1px solid rgba(255, 255, 255, 0.2)</td>
                </tr>
                <tr>
                  <td className="p-3 font-mono text-purple-400">box-shadow</td>
                  <td className="p-3">Separates the glass element from the surrounding context.</td>
                  <td className="p-3 font-mono">0 8px 32px 0 rgba(0, 0, 0, 0.3)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section: Safari Compatibility */}
        <section className="bg-amber-950/20 border border-amber-500/25 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-amber-400 flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4" />
            <span>Safari & iOS Compatibility Alert</span>
          </h3>
          <p className="text-xs text-white/70 leading-relaxed">
            Safari and iOS browsers require the legacy prefix <code className="font-mono text-purple-300 bg-white/5 px-1 py-0.5 rounded">-webkit-backdrop-filter</code> to render backdrop blurs. Always include both versions in your CSS stylesheet to guarantee cross-device functionality.
          </p>
        </section>

        {/* Section: Integration */}
        <section className="space-y-6">
          <h2 className="text-lg font-bold text-white">Framework Implementations</h2>
          <p className="text-xs md:text-sm text-white/70">
            Copy the compiled configurations below to get started inside your favorite styling framework:
          </p>

          <div className="space-y-6">
            {/* CSS */}
            <div className="border border-white/10 rounded-2xl bg-black/40 overflow-hidden">
              <div className="flex items-center justify-between bg-white/5 px-5 py-3 border-b border-white/5">
                <span className="text-xs font-bold text-white/80">Vanilla CSS</span>
                <button
                  onClick={() => copyCode('css', cssTemplate)}
                  className="text-white/70 hover:text-white flex items-center space-x-1 text-xs"
                >
                  {copiedSection === 'css' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 overflow-x-auto text-xs font-mono text-white/70 bg-black/20 select-text leading-relaxed">
                {cssTemplate}
              </pre>
            </div>

            {/* Tailwind */}
            <div className="border border-white/10 rounded-2xl bg-black/40 overflow-hidden">
              <div className="flex items-center justify-between bg-white/5 px-5 py-3 border-b border-white/5">
                <span className="text-xs font-bold text-white/80">Tailwind CSS (Inline Utility)</span>
                <button
                  onClick={() => copyCode('tw', tailwindTemplate)}
                  className="text-white/70 hover:text-white flex items-center space-x-1 text-xs"
                >
                  {copiedSection === 'tw' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 overflow-x-auto text-xs font-mono text-white/70 bg-black/20 select-text leading-relaxed">
                {tailwindTemplate}
              </pre>
            </div>

            {/* Styled-Components */}
            <div className="border border-white/10 rounded-2xl bg-black/40 overflow-hidden">
              <div className="flex items-center justify-between bg-white/5 px-5 py-3 border-b border-white/5">
                <span className="text-xs font-bold text-white/80">Styled-Components (React)</span>
                <button
                  onClick={() => copyCode('styled', styledComponentsTemplate)}
                  className="text-white/70 hover:text-white flex items-center space-x-1 text-xs"
                >
                  {copiedSection === 'styled' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 overflow-x-auto text-xs font-mono text-white/70 bg-black/20 select-text leading-relaxed">
                {styledComponentsTemplate}
              </pre>
            </div>
          </div>
        </section>

        {/* Section: Hydration Warning Tip */}
        <section className="bg-blue-950/20 border border-blue-500/25 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-blue-400 flex items-center space-x-2">
            <Info className="w-4 h-4" />
            <span>SSR / Hydration Warning Best Practice</span>
          </h3>
          <p className="text-xs text-white/70 leading-relaxed">
            In React framework applications (such as Next.js or Remix) that use Server-Side Rendering, browser extensions like password managers or spellcheckers may inject custom attributes into the <code className="font-mono text-blue-300">html</code> or <code className="font-mono text-blue-300">body</code> elements on load. To prevent hydration warnings:
          </p>
          <ul className="list-disc pl-5 text-xs text-white/70 space-y-1">
            <li>Add <code className="font-mono bg-white/5 px-1 py-0.5 rounded text-blue-300">suppressHydrationWarning</code> on your root HTML tag.</li>
            <li>Initialize any dynamic parameters that rely on client measurements (like <code className="font-mono text-blue-300">window.innerWidth</code>) inside a <code className="font-mono text-blue-300">useEffect</code> block, and set them to states instead of rendering them directly in the markup.</li>
          </ul>
        </section>

        {/* Section: Glassmorphism Code Analyzer */}
        <section className="space-y-4 border-t border-white/5 pt-12">
          <h2 className="text-lg font-bold text-white flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            <span>Glassmorphism Code Analyzer & Verifier</span>
          </h2>
          <p className="text-xs md:text-sm text-white/70 leading-relaxed">
            The <strong>Glass Analyzer</strong> is a diagnostic tool that scans and validates custom code inputs (CSS rules, Tailwind utility classes, or styled-components templates) to assess their compliance with glassmorphism design principles. It parses the styling properties and runs them against key architectural rules:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white/[0.02] border border-white/10 rounded-xl p-4 space-y-2">
              <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider">1. Alpha Transparency Check</h3>
              <p className="text-xs text-white/70 leading-relaxed">
                Verifies if a semi-transparent background color (such as <code className="text-xs font-mono text-purple-300">rgba()</code> or <code className="text-xs font-mono text-purple-300">hsla()</code>) is declared. Any colour with an alpha below about <code className="text-xs font-mono text-white/80">0.85</code> counts; around <code className="text-xs font-mono text-white/80">0.05</code>–<code className="text-xs font-mono text-white/80">0.25</code> usually looks best. Modern <code className="text-xs font-mono text-purple-300">rgb(r g b / a)</code>, hex alpha and Tailwind&apos;s <code className="text-xs font-mono text-purple-300">bg-white/10</code> all work.
              </p>
            </div>
            
            <div className="bg-white/[0.02] border border-white/10 rounded-xl p-4 space-y-2">
              <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider">2. Backdrop Blur Check</h3>
              <p className="text-xs text-white/70 leading-relaxed">
                Scans for active <code className="text-xs font-mono text-purple-300">backdrop-filter: blur(...)</code> properties. Blurs are essential to create depth and readability by diffusing colors of the background layer.
              </p>
            </div>

            <div className="bg-white/[0.02] border border-white/10 rounded-xl p-4 space-y-2">
              <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider">3. Refraction Border Check</h3>
              <p className="text-xs text-white/70 leading-relaxed">
                Inspects border style declarations. Real glass panels have highlighted outer borders simulating light refraction. The analyzer looks for a translucent border colour, such as <code className="text-xs font-mono text-purple-300">rgba(255,255,255,0.1)</code> to <code className="text-xs font-mono text-purple-300">0.3</code>.
              </p>
            </div>

            <div className="bg-white/[0.02] border border-white/10 rounded-xl p-4 space-y-2">
              <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider">4. Contrast Shadow Check</h3>
              <p className="text-xs text-white/70 leading-relaxed">
                Examines drop shadow and elevation declarations. Specifying outer shadows (<code className="text-xs font-mono text-purple-300">box-shadow</code>) helps elevate glass panels from their backgrounds, creating clear separation.
              </p>
            </div>
          </div>

          <div className="bg-purple-950/20 border border-purple-500/25 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-purple-300 flex items-center space-x-2">
              <Info className="w-4 h-4" />
              <span>Scoring</span>
            </h3>
            <p className="text-xs text-white/70 leading-relaxed">
              Blur is worth 40 points, the translucent fill 30, the border 15 and the shadow 15. 85 or more counts as full glassmorphism.
              The analyzer also adds notes that don&apos;t affect the score, such as a missing <code className="font-mono text-purple-300">-webkit-</code> prefix
              or a very large blur, and estimates text contrast. Your code never leaves your browser.
            </p>
          </div>
        </section>

        {/* Section: FAQ */}
        <section className="space-y-6 border-t border-white/5 pt-12">
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-white">Frequently Asked Questions</h2>
            <p className="text-xs text-white/70">
              Rendering, browser support, performance and how the tools work.
            </p>
          </div>

          <div className="space-y-4">
            {FAQS.map((faq, index) => {
              const isOpen = openFaq === index
              return (
                <div 
                  key={index}
                  className="border border-white/5 rounded-2xl bg-white/[0.01] hover:bg-white/[0.02] transition-all duration-300"
                >
                  <button
                    onClick={() => toggleFaq(index)}
                    className="w-full text-left p-5 flex items-center justify-between font-bold text-sm text-white/90 hover:text-white"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-purple-400" /> : <ChevronDown className="w-4 h-4 text-white/70" />}
                  </button>
                  {isOpen && (
                    <div className="p-5 pt-0 border-t border-white/5 text-xs md:text-sm text-white/70 leading-relaxed animate-in fade-in slide-in-from-top-2 duration-200 select-text">
                      {faq.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

      </main>
      <Footer />
    </div>
  )
}
