import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import Footer from '@/components/Footer'

/** Shared shell for the privacy and terms pages. */
export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="flex-1 bg-[#050505] relative overflow-hidden pt-16 md:pt-24 flex flex-col items-center">
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />
      <main className="relative z-10 w-full max-w-3xl px-6 pb-20 flex flex-col gap-8">
        <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-white/60 hover:text-white w-fit">
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>
        <header className="space-y-3">
          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight">{title}</h1>
          <p className="text-xs font-mono uppercase tracking-widest text-purple-300">Last updated: {updated}</p>
        </header>
        <div className="space-y-8 text-sm text-white/70 leading-relaxed [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-white [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_a]:text-purple-300 [&_a]:underline [&_strong]:text-white">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  )
}
