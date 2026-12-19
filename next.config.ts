import type { NextConfig } from 'next'

// Fully static site: `next build` writes plain HTML/CSS/JS to ./out.
// The www → apex redirect lives in a Cloudflare Redirect Rule, since static
// exports can't use `redirects()`.
const nextConfig: NextConfig = {
  output: 'export',
}

export default nextConfig
