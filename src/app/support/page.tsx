import type { Metadata } from 'next'
import SupportClient from './support-client'

export const metadata: Metadata = {
  title: 'Support CSS Frosting | Chip in for a free, open-source tool',
  description:
    'CSS Frosting is free and open source. If it saved you time, you can chip in any amount in USD through Razorpay Checkout.',
  alternates: { canonical: 'https://cssfrosting.com/support' },
  openGraph: {
    type: 'website',
    url: 'https://cssfrosting.com/support',
    title: 'Support CSS Frosting',
    description: 'CSS Frosting is free and open source. If it saved you time, you can chip in any amount.',
    images: [{ url: 'https://cssfrosting.com/og-image.png', width: 1200, height: 630, alt: 'CSS Frosting' }],
  },
}

export default function SupportPage() {
  return <SupportClient />
}
