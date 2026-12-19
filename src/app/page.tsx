import type { Metadata } from 'next'
import HomeClient from './home-client'

export const metadata: Metadata = {
  title: "CSS Frosting | Free Glassmorphism Generator & Analyzer",
  description: "Design frosted-glass UI on real components, check text contrast, and export CSS, Tailwind, React, SCSS or design tokens. Free, no sign-up.",
  alternates: {
    canonical: 'https://cssfrosting.com',
  },
  openGraph: {
    type: 'website',
    url: 'https://cssfrosting.com',
    title: 'CSS Frosting | Free Glassmorphism Generator & Analyzer',
    description: 'Design frosted-glass UI on real components, check text contrast, and export CSS, Tailwind, React, SCSS or design tokens. Free, no sign-up.',
    images: [
      {
        url: 'https://cssfrosting.com/og-image.png',
        width: 1200,
        height: 630,
        alt: 'CSS Frosting UI Canvas Preview showing translucent panels with background blurs and shadows',
      }
    ],
    siteName: 'CSS Frosting',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CSS Frosting | Free Glassmorphism Generator & Analyzer',
    description: 'Design frosted-glass UI on real components, check text contrast, and export CSS, Tailwind, React, SCSS or design tokens. Free, no sign-up.',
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
            "@type": "WebApplication",
            "name": "CSS Frosting",
            "url": "https://cssfrosting.com",
            "description": "A free tool to design glassmorphism UI and export it as CSS, Tailwind, React, SCSS, styled-components or design tokens.",
            "applicationCategory": "DeveloperApplication",
            "operatingSystem": "All",
            "browserRequirements": "Requires HTML5 backdrop-filter support.",
            "offers": {
              "@type": "Offer",
              "price": "0.00",
              "priceCurrency": "USD"
            }
          })
        }}
      />
      <HomeClient />
    </>
  )
}
