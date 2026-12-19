import type { Metadata } from 'next'
import LegalPage from '@/components/LegalPage'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Terms | CSS Frosting',
  description: 'Use the code you generate with CSS Frosting in any project. The tool is provided as is.',
  alternates: { canonical: `${SITE.url}/terms` },
}

export default function TermsPage() {
  return (
    <LegalPage title="Terms" updated="December 19, 2026">
      <section>
        <h2>Using the code you generate</h2>
        <p>
          Any CSS, Tailwind classes or component code you generate or copy from CSS Frosting is yours to use, change and ship in personal
          or commercial projects. No attribution is required.
        </p>
      </section>

      <section>
        <h2>The site&apos;s source code</h2>
        <p>
          The source code of this website is published on <a href={SITE.sourceUrl} target="_blank" rel="noopener noreferrer">GitHub</a>.
          You&apos;re welcome to read it and learn from it; reuse of the source itself is governed by the licence file in that repository,
          if one is present.
        </p>
      </section>

      <section>
        <h2>Free, with optional support</h2>
        <p>
          Every feature is free. Supporting the project is a voluntary contribution that doesn&apos;t unlock anything and isn&apos;t a
          purchase of goods or services.
        </p>
        <p>
          Contributions are charged in US dollars and processed by Razorpay, whose terms also apply to the payment. Your bank may convert
          the amount and add its own fees. If you were charged by mistake, for example twice, email me with the Razorpay payment ID and
          I&apos;ll look into refunding it through Razorpay.
        </p>
      </section>

      <section>
        <h2>No warranty</h2>
        <p>
          CSS Frosting is a personal project provided &ldquo;as is&rdquo;, without warranty of any kind. Generated code and contrast
          estimates are starting points: test them in the browsers and against the backgrounds you actually use. I&apos;m not liable for
          any damages arising from use of the site or the code it produces.
        </p>
      </section>

      <section>
        <h2>Other projects</h2>
        <p>Other projects linked from this site, such as Open Study Deck, are separate and have their own terms.</p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          Questions? Email <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
        </p>
      </section>
    </LegalPage>
  )
}
