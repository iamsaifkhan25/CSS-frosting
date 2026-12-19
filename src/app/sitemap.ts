import type { MetadataRoute } from 'next'
import { PRESETS } from '@/lib/presets'
import { SITE } from '@/lib/site'

// Required for metadata routes under `output: 'export'`.
export const dynamic = 'force-static'

const ROUTES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '', priority: 1, changeFrequency: 'monthly' },
  { path: '/generator', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/presets', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/analyzer', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/docs', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/about', priority: 0.6, changeFrequency: 'yearly' },
  { path: '/projects', priority: 0.5, changeFrequency: 'yearly' },
  { path: '/contact', priority: 0.5, changeFrequency: 'yearly' },
  { path: '/support', priority: 0.4, changeFrequency: 'yearly' },
  { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/terms', priority: 0.3, changeFrequency: 'yearly' },
]

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ROUTES.map(({ path, priority, changeFrequency }) => ({
    url: `${SITE.url}${path}`,
    changeFrequency,
    priority,
  }))
  const presets = PRESETS.map((p) => ({
    url: `${SITE.url}/presets/${p.id}`,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))
  return [...pages, ...presets]
}
