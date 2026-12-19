import Link from 'next/link'
import { Heart, Layers } from 'lucide-react'
import { GithubIcon } from './icons'
import { SITE } from '@/lib/site'

const COLUMNS = [
  {
    title: 'Tools',
    links: [
      { href: '/generator', label: 'Generator' },
      { href: '/presets', label: 'Presets' },
      { href: '/analyzer', label: 'Analyzer' },
      { href: '/docs', label: 'Docs' },
    ],
  },
  {
    title: 'Project',
    links: [
      { href: '/about', label: 'About' },
      { href: '/contact', label: 'Contact' },
      { href: '/projects', label: 'Other projects' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/privacy', label: 'Privacy' },
      { href: '/terms', label: 'Terms' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="w-full border-t border-white/5 bg-[#080808]/40 backdrop-blur-xl relative z-10 py-12 px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-5 flex flex-col gap-4">
          <Link href="/" className="flex items-center gap-3 group w-fit">
            <span className="flex items-center justify-center bg-white/5 group-hover:bg-white/10 w-9 h-9 rounded-lg border border-white/15 transition-colors">
              <Layers className="w-5 h-5 text-white" />
            </span>
            <span className="font-bold text-sm tracking-wider text-white uppercase">{SITE.name}</span>
          </Link>
          <p className="text-xs text-white/55 max-w-sm leading-relaxed">
            A free, open-source toolkit for designing glassmorphism UI. Everything runs in your browser.
          </p>
          <div className="flex gap-2">
            <a
              href={SITE.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-white/70 hover:text-white bg-white/5 border border-white/10 rounded-lg px-3 py-1.5"
            >
              <GithubIcon className="w-3.5 h-3.5" />
              Source
            </a>
            {SITE.supportUrl && (
              <a
                href={SITE.supportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-white/70 hover:text-white bg-white/5 border border-white/10 rounded-lg px-3 py-1.5"
              >
                <Heart className="w-3.5 h-3.5" />
                Support
              </a>
            )}
          </div>
        </div>

        {COLUMNS.map((col, i) => (
          <nav key={col.title} aria-label={col.title} className={`${i === 0 ? 'md:col-span-3' : 'md:col-span-2'} flex flex-col gap-3`}>
            <h2 className="text-[10px] font-mono uppercase tracking-widest text-white/50 font-bold">{col.title}</h2>
            <ul className="flex flex-col gap-2 text-xs">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-white/65 hover:text-white transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="max-w-7xl mx-auto border-t border-white/5 mt-10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-white/45">
        <span>© {new Date().getFullYear()} {SITE.name}</span>
        <a href={`mailto:${SITE.contactEmail}`} className="hover:text-white/70 underline">
          {SITE.contactEmail}
        </a>
      </div>
    </footer>
  )
}
