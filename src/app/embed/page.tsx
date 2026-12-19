import type { Metadata } from 'next'
import EmbedClient from './embed-client'

export const metadata: Metadata = {
  title: 'Glass design | CSS Frosting',
  description: 'A glassmorphism design made with CSS Frosting.',
  robots: { index: false, follow: true },
}

export default function Page() {
  return <EmbedClient />
}
