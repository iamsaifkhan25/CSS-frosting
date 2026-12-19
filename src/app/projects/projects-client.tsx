import Link from 'next/link'
import { ArrowUpRight, BookOpen, Cpu, Layers, ShieldCheck, Sparkles } from 'lucide-react'
import Footer from '@/components/Footer'

const STUDY_DECK_FEATURES = [
  { icon: Sparkles, accent: 'text-purple-300', title: 'Flashcards from images', body: 'Turn slides or textbook screenshots into study cards.' },
  { icon: BookOpen, accent: 'text-pink-300', title: 'Summaries', body: 'Get an outline, bullet notes or a simpler explanation of a dense passage.' },
  { icon: Cpu, accent: 'text-cyan-300', title: 'Your own API key', body: 'Uses a free Google Gemini key you provide, so there is no subscription.' },
  { icon: ShieldCheck, accent: 'text-emerald-300', title: 'Stays on your device', body: 'No account and no server-side storage: notes are kept in your browser.' },
]

export default function ProjectsClient() {
  return (
    <div className="flex-1 bg-deep text-white flex flex-col">
      <main className="max-w-5xl mx-auto px-6 py-16 w-full flex-1 flex flex-col gap-12">
        <header className="space-y-3 max-w-2xl">
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">Other projects</h1>
          <p className="text-base text-white/75 leading-relaxed">
            Other small tools I&apos;ve built. Like CSS Frosting, they run in your browser and keep your data with you.
          </p>
        </header>

        <section aria-labelledby="study-deck" className="bg-white/[0.03] border border-white/10 rounded-3xl p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <h2 id="study-deck" className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Open Study Deck
            </h2>
            <p className="text-sm text-white/75 leading-relaxed">
              A study-card workspace for students and self-learners. It makes flashcards and summaries from your notes using AI, with your own key.
            </p>
            <a
              href="https://openstudydeck.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-white hover:bg-white/90 text-black font-bold py-2.5 px-5 rounded-xl text-sm"
            >
              Visit Open Study Deck
              <ArrowUpRight className="w-4 h-4" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
          <ul className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {STUDY_DECK_FEATURES.map(({ icon: Icon, accent, title, body }) => (
              <li key={title} className="bg-white/[0.02] border border-white/10 rounded-2xl p-5 space-y-2">
                <Icon className={`w-5 h-5 ${accent}`} />
                <h3 className="text-sm font-bold text-white">{title}</h3>
                <p className="text-sm text-white/70 leading-relaxed">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="border border-white/10 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Layers className="w-5 h-5 text-purple-300" />
              CSS Frosting
            </h2>
            <p className="text-sm text-white/70">You&apos;re here. A free toolkit for designing glassmorphism UI.</p>
          </div>
          <Link href="/generator" className="bg-white/5 hover:bg-white/10 border border-white/10 font-semibold py-2.5 px-5 rounded-xl text-sm w-fit">
            Back to the generator
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  )
}
