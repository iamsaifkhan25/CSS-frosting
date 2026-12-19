import type { Metadata } from 'next'
import PresetsClient from './presets-client'
import { PRESETS } from '@/lib/presets'
import { SITE } from '@/lib/site'

export const metadata: Metadata = {
  title: "Free Glassmorphism Presets | CSS Frosting",
  description: "Fourteen free glassmorphism presets, from a frosted card and light UI panels to dashboards, pricing tables and liquid glass. Copy the CSS or customize every value in the generator.",
  alternates: {
    canonical: 'https://cssfrosting.com/presets',
  },
  openGraph: {
    type: 'website',
    url: 'https://cssfrosting.com/presets',
    title: 'Free Glassmorphism Presets | CSS Frosting',
    description: 'Fourteen free glassmorphism presets, from a frosted card and light UI panels to dashboards, pricing tables and liquid glass. Copy the CSS or customize every value in the generator.',
    images: [
      {
        url: 'https://cssfrosting.com/og-image.png',
        width: 1200,
        height: 630,
        alt: 'CSS Frosting Presets Workspace displaying dashboard layout templates and cards',
      }
    ],
    siteName: 'CSS Frosting',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Glassmorphism Presets | CSS Frosting',
    description: 'Fourteen free glassmorphism presets, from a frosted card and light UI panels to dashboards, pricing tables and liquid glass. Copy the CSS or customize every value in the generator.',
    images: ['https://cssfrosting.com/og-image.png'],
  }
}

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            "itemListElement": PRESETS.map((p, i) => ({
              "@type": "ListItem",
              "position": i + 1,
              "name": p.name,
              "url": `${SITE.url}/presets/${p.id}`,
            })),
          })
        }}
      />
      <PresetsClient />
    </>
  )
}
