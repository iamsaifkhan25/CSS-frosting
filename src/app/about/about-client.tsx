'use client'

import { useState } from 'react'
import { Sparkles, Mail, Send, CheckCircle2, ShieldCheck, Cpu, Layers, Heart } from 'lucide-react'
import Footer from '@/components/Footer'
import { GithubIcon } from '@/components/icons'
import { sendFeedback } from '@/lib/feedback'
import { SITE } from '@/lib/site'

export default function AboutClient() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'success' | 'error' | null
    message: string
  }>({ type: null, message: '' })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setSubmitStatus({ type: null, message: '' })

    try {
      await sendFeedback({ ...formData, pageSource: 'About page' })
      setSubmitStatus({ type: 'success', message: 'Thanks for the feedback! It is on its way to my inbox.' })
      setFormData({ name: '', email: '', message: '' })
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.'
      setSubmitStatus({
        type: 'error',
        message: errMsg,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex-1 bg-[#050505] relative overflow-hidden py-16 md:py-24 px-6 flex flex-col items-center">
      {/* Dynamic Background Blurs */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-tr from-purple-600/10 to-pink-500/10 blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[10%] right-[-10%] w-[55vw] h-[55vw] rounded-full bg-gradient-to-tr from-cyan-600/10 to-blue-500/10 blur-[150px] animation-delay-2000 animate-pulse"></div>
      </div>

      {/* Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none z-0"></div>

      <div className="relative z-10 w-full max-w-6xl flex flex-col space-y-12">
        {/* Page Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center space-x-2 bg-white/5 border border-white/10 rounded-full px-3 py-1 text-xs font-semibold text-white/80 backdrop-blur-md shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-purple-400 fill-purple-400/20" />
            <span>Portfolio project</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
            About <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">CSS Frosting</span>
          </h1>
          <p className="text-sm md:text-base text-white/55 leading-relaxed">
            A free, open-source glassmorphism toolkit: a visual generator, a presets gallery and a code analyzer. It runs entirely in your browser.
          </p>
        </div>

        {/* Content & Form Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Side: The Story */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 md:p-8 space-y-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-purple-400" />
                Why it exists
              </h2>
              <p className="text-xs md:text-sm text-white/70 leading-relaxed">
                Most glassmorphism generators preview a single rectangle, so you are left guessing how the effect looks on a real interface.
                CSS Frosting previews it on twelve realistic components (cards, forms, navbars, dashboards) over four different backdrops,
                and exports code for the stack you actually use.
              </p>
              <p className="text-xs md:text-sm text-white/70 leading-relaxed">
                It started as a small paid product with accounts and premium presets. I have since rebuilt it as a free, static site:
                every preset is unlocked, there are no accounts, and there is no server.
              </p>
            </section>

            <section className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 md:p-8 space-y-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Cpu className="w-5 h-5 text-cyan-400" />
                Under the hood
              </h2>
              <ul className="space-y-3 text-xs md:text-sm text-white/70 leading-relaxed list-disc pl-4">
                <li>
                  <strong className="text-white">One engine, three tools.</strong> A pure TypeScript module turns a small set of parameters
                  (tint, opacity, blur, edge, shadow, noise) into CSS declarations. The generator, the presets gallery and every exporter read
                  from it, so the preview and the copied code can&apos;t drift apart.
                </li>
                <li>
                  <strong className="text-white">Five export formats.</strong> Plain CSS (with an optional <code>@supports</code> fallback for
                  browsers without backdrop-filter), Tailwind v4 arbitrary-value classes, React inline styles, styled-components and CSS custom properties.
                  The noise texture is exported as a <code>::before</code> layer.
                </li>
                <li>
                  <strong className="text-white">A tiny Tailwind interpreter.</strong> The analyzer can&apos;t rely on Tailwind compiling classes you
                  paste at runtime, so it maps classes like <code>bg-cyan-500/10</code> or <code>backdrop-blur-xl</code> to real CSS using the
                  Tailwind v4 palette (converted from OKLCH) and previews that.
                </li>
                <li>
                  <strong className="text-white">Scoring and contrast.</strong> The analyzer weighs backdrop blur (40), a translucent fill (30),
                  a light edge (15) and a shadow (15). It understands modern <code>rgb(r g b / a)</code> syntax and estimates WCAG text contrast by
                  compositing the fill over the backdrop.
                </li>
                <li>
                  <strong className="text-white">State in the URL.</strong> Generator settings are encoded in the link hash, so a design can be
                  shared with a single URL, and &ldquo;My presets&rdquo; are kept in your browser&apos;s localStorage.
                </li>
                <li>
                  <strong className="text-white">Static by design.</strong> Next.js App Router with <code>output: &apos;export&apos;</code>,
                  React 19 and Tailwind CSS v4, served from Cloudflare&apos;s edge. Unit tests cover the engine.
                </li>
              </ul>
              <a
                href={SITE.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl px-4 py-2"
              >
                <GithubIcon className="w-4 h-4" />
                Read the source on GitHub
              </a>
            </section>

            <section className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 md:p-8 space-y-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-pink-400" />
                Private by default
              </h2>
              <p className="text-xs md:text-sm text-white/70 leading-relaxed">
                No accounts, no cookies and no ads. Your designs never leave your browser. The only data that reaches anyone is a message
                you choose to send through the form, and anonymous page-view counts from Cloudflare Web Analytics.
              </p>
            </section>

            {SITE.supportUrl && (
              <section className="bg-gradient-to-br from-pink-500/10 to-purple-500/10 border border-pink-500/20 rounded-2xl p-6 md:p-8 space-y-3">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Heart className="w-5 h-5 text-pink-400" />
                  Support the project
                </h2>
                <p className="text-xs md:text-sm text-white/70 leading-relaxed">
                  CSS Frosting is free and will stay that way. If it saved you some time, you can chip in whatever you like.
                </p>
                <a
                  href={SITE.supportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-white text-black hover:bg-white/90 font-bold text-xs rounded-xl px-4 py-2"
                >
                  <Heart className="w-3.5 h-3.5" />
                  Support CSS Frosting
                </a>
              </section>
            )}
          </div>

          {/* Right Side: The Contact / Feedback Form */}
          <div className="lg:col-span-5">
            <div className="bg-white/5 backdrop-blur-xl border border-white/15 rounded-2xl p-6 md:p-8 space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.4)] sticky top-24">
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white flex items-center space-x-2">
                  <Mail className="w-5 h-5 text-purple-400" />
                  <span>Send feedback</span>
                </h3>
                <p className="text-xs text-white/55 leading-relaxed">
                  Have ideas, custom preset requests, or engine feedback? Fill out the form and it will reach me directly.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label htmlFor="name" className="text-[10px] font-mono uppercase tracking-widest text-white/50">Your Name</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Enter your name"
                    className="w-full bg-white/5 hover:bg-white/[0.08] focus:bg-white/[0.08] border border-white/10 focus:border-purple-400/50 rounded-xl px-4 py-2.5 text-xs text-white placeholder-white/20 focus:outline-none transition-all duration-300"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="email" className="text-[10px] font-mono uppercase tracking-widest text-white/50">Your Email Address</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="name@example.com"
                    className="w-full bg-white/5 hover:bg-white/[0.08] focus:bg-white/[0.08] border border-white/10 focus:border-purple-400/50 rounded-xl px-4 py-2.5 text-xs text-white placeholder-white/20 focus:outline-none transition-all duration-300"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="message" className="text-[10px] font-mono uppercase tracking-widest text-white/50">Your Message</label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    rows={4}
                    placeholder="Share your thoughts, suggestions, or issues..."
                    className="w-full bg-white/5 hover:bg-white/[0.08] focus:bg-white/[0.08] border border-white/10 focus:border-purple-400/50 rounded-xl px-4 py-2.5 text-xs text-white placeholder-white/20 focus:outline-none transition-all duration-300 resize-none"
                  />
                </div>

                {submitStatus.type && (
                  <div
                    className={`flex items-start space-x-2 p-3.5 rounded-xl border text-xs leading-relaxed ${
                      submitStatus.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/25 text-rose-300'
                    }`}
                  >
                    {submitStatus.type === 'success' && <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />}
                    <span>{submitStatus.message}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-white hover:bg-white/90 text-black font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                >
                  {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Feedback</span>
                    </>
                  )}
                </button>
              </form>

              <div className="border-t border-white/10 pt-4 text-center">
                <span className="text-[10px] text-white/40">
                  Direct contact: <a href="mailto:harukiwaves@zohomail.in" className="text-white/60 hover:text-white underline">harukiwaves@zohomail.in</a>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
