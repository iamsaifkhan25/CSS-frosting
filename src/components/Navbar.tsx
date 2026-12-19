'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, Heart, Layers, LayoutGrid, Menu, Paintbrush, Sparkles, X } from 'lucide-react'
import { GithubIcon } from './icons'
import { SITE } from '@/lib/site'

const NAV_LINKS = [
  { name: 'Generator', href: '/generator', icon: Paintbrush },
  { name: 'Presets', href: '/presets', icon: LayoutGrid },
  { name: 'Analyzer', href: '/analyzer', icon: Sparkles },
  { name: 'Docs', href: '/docs', icon: BookOpen },
]

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const pathname = usePathname()

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#0a0a0a]/80 backdrop-blur-xl border-b border-white/10 h-16 flex items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-3 group">
          <span className="flex items-center justify-center bg-white/5 group-hover:bg-white/10 w-9 h-9 rounded-lg border border-white/15 group-hover:border-white/30 transition-colors">
            <Layers className="w-5 h-5 text-white transition-transform duration-300 group-hover:scale-110" />
          </span>
          <span className="font-bold text-sm tracking-wider text-white uppercase">{SITE.name}</span>
        </Link>

        <nav aria-label="Main" className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map(({ name, href, icon: Icon }) => {
            const active = pathname === href
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-colors ${
                  active ? 'bg-white/10 text-white' : 'text-white/65 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {name}
              </Link>
            )
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <a
            href={SITE.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-full text-white/65 hover:text-white hover:bg-white/5 transition-colors"
            aria-label="Source code on GitHub"
            title="Source code on GitHub"
          >
            <GithubIcon className="w-4 h-4" />
          </a>
          {SITE.supportUrl && (
            <a
              href={SITE.supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white text-black hover:bg-white/90 font-semibold px-4 py-2 rounded-full text-xs transition-colors flex items-center gap-1.5"
            >
              <Heart className="w-3.5 h-3.5" />
              Support
            </a>
          )}
        </div>

        <button
          onClick={() => setMobileMenuOpen((o) => !o)}
          className="md:hidden text-white/80 hover:text-white p-1"
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-menu"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {mobileMenuOpen && (
        <div id="mobile-menu" className="md:hidden fixed inset-x-0 top-16 z-30 bg-[#0d0d0d]/95 backdrop-blur-2xl border-b border-white/10 flex flex-col p-6 gap-4">
          <nav aria-label="Main" className="flex flex-col gap-2">
            {NAV_LINKS.map(({ name, href, icon: Icon }) => {
              const active = pathname === href
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-colors ${
                    active ? 'bg-white/10 text-white' : 'text-white/70 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {name}
                </Link>
              )
            })}
          </nav>
          <div className="border-t border-white/10 pt-4 flex gap-3">
            <a
              href={SITE.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 bg-white/5 border border-white/10 text-white py-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <GithubIcon className="w-3.5 h-3.5" />
              Source
            </a>
            {SITE.supportUrl && (
              <a
                href={SITE.supportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-white text-black py-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Heart className="w-3.5 h-3.5" />
                Support
              </a>
            )}
          </div>
        </div>
      )}
    </>
  )
}
