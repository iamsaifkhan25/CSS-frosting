import type { Metadata } from 'next'
import PresetsClient from './presets-client'

export const metadata: Metadata = {
  title: "Free Glassmorphism Presets | CSS Frosting",
  description: "Twelve free glassmorphism presets, from a simple frosted card to dashboards and pricing tables. Copy the CSS or customize every value in the generator.",
  alternates: {
    canonical: 'https://cssfrosting.com/presets',
  },
  openGraph: {
    type: 'website',
    url: 'https://cssfrosting.com/presets',
    title: 'Free Glassmorphism Presets | CSS Frosting',
    description: 'Twelve free glassmorphism presets, from a simple frosted card to dashboards and pricing tables. Copy the CSS or customize every value in the generator.',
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
    description: 'Twelve free glassmorphism presets, from a simple frosted card to dashboards and pricing tables. Copy the CSS or customize every value in the generator.',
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
            "itemListElement": [
              {
                "@type": "ListItem",
                "position": 1,
                "name": "Glassmorphic Dashboard Sidebar Layout"
              },
              {
                "@type": "ListItem",
                "position": 2,
                "name": "Frosted Grid Layout"
              },
              {
                "@type": "ListItem",
                "position": 3,
                "name": "Transactional Checkout Card Preset"
              }
            ]
          })
        }}
      />
      <PresetsClient />
    </>
  )
}
