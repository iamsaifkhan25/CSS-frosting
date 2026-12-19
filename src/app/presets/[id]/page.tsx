import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PresetDetail from './preset-detail'
import { PRESETS } from '@/lib/presets'
import { SITE } from '@/lib/site'

// Static export: only the presets that exist get a page; anything else is a 404.
export const dynamicParams = false

export function generateStaticParams() {
  return PRESETS.map((p) => ({ id: p.id }))
}

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const preset = PRESETS.find((p) => p.id === id)
  if (!preset) return {}
  const title = `${preset.name}: Glassmorphism CSS Preset | CSS Frosting`
  const url = `${SITE.url}/presets/${preset.id}`
  return {
    title,
    description: `${preset.description} Free to copy as CSS, Tailwind, React, SCSS or design tokens.`,
    alternates: { canonical: url },
    openGraph: { type: 'website', url, title, description: preset.description, siteName: SITE.name },
    twitter: { card: 'summary_large_image', title, description: preset.description },
  }
}

export default async function Page({ params }: Props) {
  const { id } = await params
  const preset = PRESETS.find((p) => p.id === id)
  if (!preset) notFound()
  return <PresetDetail id={preset.id} />
}
