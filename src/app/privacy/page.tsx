import type { Metadata } from 'next'
import LegalPage from '@/components/LegalPage'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Privacy | CSS Frosting',
  description: 'CSS Frosting has no accounts, no cookies and no ads. Your designs stay in your browser.',
  alternates: { canonical: `${SITE.url}/privacy` },
}

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="December 19, 2026">
      <section>
        <h2>The short version</h2>
        <p>
          CSS Frosting is a free, static website. There are no accounts, no cookies, no ads and no server of my own that stores anything
          about you. Everything you design is processed in your browser.
        </p>
      </section>

      <section>
        <h2>What stays in your browser</h2>
        <ul>
          <li>Generator settings, analyzer input and previews are computed locally and never uploaded.</li>
          <li>
            Styles you save under <strong>My presets</strong> are stored in your browser&apos;s <code>localStorage</code>. Clearing your
            site data removes them.
          </li>
          <li>A share link contains your design settings in the part of the URL after <code>#</code>, which browsers don&apos;t send to the server.</li>
        </ul>
      </section>

      <section>
        <h2>Analytics</h2>
        <p>
          The site uses <strong>Cloudflare Web Analytics</strong> to count page views. It sets no cookies, doesn&apos;t use local storage,
          and doesn&apos;t build a profile of you. I only see aggregate numbers such as page views, referrers and countries.
        </p>
      </section>

      <section>
        <h2>Contact form</h2>
        <p>
          If you send a message through the contact or feedback form, your name, email address and message are delivered to me by{' '}
          <a href="https://formsubmit.co" target="_blank" rel="noopener noreferrer">FormSubmit</a>. I use them only to reply, and
          don&apos;t add you to any mailing list. You can also email me directly at <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
        </p>
      </section>

      <section>
        <h2>Hosting and support payments</h2>
        <p>
          The site is served by Cloudflare, which processes standard request data (such as IP addresses) to deliver pages and block abuse.
          If you choose to support the project, that happens on a separate payment page run by the payment provider, under its own
          privacy policy; this site never sees your payment details.
        </p>
      </section>

      <section>
        <h2>Questions</h2>
        <p>
          Email <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a> and I&apos;ll get back to you.
        </p>
      </section>
    </LegalPage>
  )
}
