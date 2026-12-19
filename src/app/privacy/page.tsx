import type { Metadata } from 'next'
import Link from 'next/link'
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
          CSS Frosting is a free website with no accounts, no cookies, no ads and no database. Everything you design is processed in your
          browser. The only server code is a small payment endpoint used if you choose to support the project, and it stores nothing
          about you.
        </p>
      </section>

      <section>
        <h2>What stays in your browser</h2>
        <ul>
          <li>Generator settings, analyzer input and previews are computed locally and never uploaded.</li>
          <li>
            Styles you save under <strong>My presets</strong> are stored in your browser&apos;s <code>localStorage</code>. Clearing your
            site data removes them. Your light or dark theme choice is kept there too.
          </li>
          <li>Backdrop images you upload in the generator or analyzer stay on your device and are never sent anywhere.</li>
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
        <h2>Support payments</h2>
        <p>
          Contributions on the <Link href="/support">Support</Link> page are processed by{' '}
          <a href="https://razorpay.com/privacy/" target="_blank" rel="noopener noreferrer">Razorpay</a> through its Checkout window. Your
          card details and contact details go directly to Razorpay; this site never sees or stores them.
        </p>
        <ul>
          <li>
            Before an order is created, a <strong>Cloudflare Turnstile</strong> check confirms you&apos;re not a bot. It is usually
            invisible and is covered by Cloudflare&apos;s privacy policy.
          </li>
          <li>
            The site keeps no payment database. Its logs record only Razorpay&apos;s order and payment IDs, the amount, the currency and the
            payment status, never your name, email, phone number or card details. Razorpay keeps its own records and sends you a receipt.
          </li>
          <li>
            The optional note on the Support page is never sent to the server. If you choose to email it after paying, it goes from your
            own email app to me.
          </li>
        </ul>
      </section>

      <section>
        <h2>Hosting</h2>
        <p>
          The site is served by Cloudflare, which processes standard request data (such as IP addresses) to deliver pages and block abuse.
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
