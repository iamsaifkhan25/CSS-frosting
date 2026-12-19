# CSS Frosting

A free, open-source toolkit for designing **glassmorphism** UI. Tune the effect on real components, check text contrast, and copy the result as CSS, Tailwind, React or styled-components.

**Live:** [cssfrosting.com](https://cssfrosting.com) · The tools run entirely in the browser: no accounts, no database. A small Cloudflare Worker handles optional support payments.

![Generator](docs/screenshots/generator.jpg)

## What's inside

| Tool | What it does |
| --- | --- |
| **Generator** (`/generator`) | Sliders or exact values for tint, fill opacity, gradient sheen, blur, saturation, edge, radius, shadow and grain. Previews on 12 components (card, login modal, sidebar, navbar, pricing, dashboard…) over 4 backdrops, in free, mobile, tablet and desktop viewports. |
| **Presets** (`/presets`) | 12 hand-tuned starting points rendered live with the real templates. Copy the CSS or open any preset in the generator. |
| **Analyzer** (`/analyzer`) | Paste CSS, Tailwind classes or a styled-components block. You get a score, a checklist, a live preview, suggestions and an estimated WCAG text contrast. |

Other features:

- **Five export formats:** CSS (with an optional `@supports` fallback), Tailwind v4 arbitrary values, React inline styles, styled-components, and CSS custom properties. Grain is exported as a `::before` layer.
- **Share links:** the whole design is encoded in the URL hash.
- **My presets:** save styles to `localStorage`.
- **Accessibility:** a contrast estimate on every preview, keyboard-operable colour picker and sliders, pointer events for touch, `prefers-reduced-motion` support, and a preview-first layout on mobile.

| Presets | Analyzer | Mobile |
| --- | --- | --- |
| ![Presets](docs/screenshots/presets.jpg) | ![Analyzer](docs/screenshots/analyzer.jpg) | ![Mobile generator](docs/screenshots/mobile.jpg) |

## How it works

```
src/lib/glass.ts          pure engine: params → declarations → 5 exporters,
                          CSS/Tailwind parsing, analyzer scoring, WCAG contrast,
                          share-link codec (no React, fully unit-tested)
src/lib/presets.ts        presets as parameter sets + template catalogue
src/lib/tailwind-palette.ts  generated from tailwindcss/theme.css (npm run gen:palette)
src/components/glass/     GlassTemplate (12 previews), CanvasBackground, FitToBox
src/components/generator/ ControlPanel, ExportPanel, form fields
src/app/                  Next.js App Router pages, statically exported
src/lib/donations.ts      browser side of the Razorpay support flow
worker/                   Cloudflare Worker: static assets + /api/* payment endpoints
```

Design decisions:

- **One source of truth.** A preset is a set of parameters, not a CSS string. The preview, the gallery and every exporter are derived from the same parameters, so the copied code always matches what you see.
- **A small Tailwind interpreter.** The analyzer can't compile classes you paste in at runtime. Instead it maps classes such as `bg-cyan-500/10`, `backdrop-blur-xl` or `shadow-[0_8px_32px_…]` to real CSS, using the Tailwind v4 palette converted from OKLCH, and previews the result as inline styles.
- **Scoring.** Backdrop blur scores 40, a translucent fill (alpha below about 0.85) 30, a translucent border 15 and a shadow 15. The analyzer understands `rgb(r g b / a)`, hex alpha and `color-mix()`, and adds notes that don't affect the score, such as a missing `-webkit-` prefix or a very large blur.
- **Contrast.** The fill colour is alpha-composited over the backdrop's average colour, then compared with white and black text using WCAG 2.1 relative luminance.
- **Static by design.** `output: 'export'` produces plain HTML/CSS/JS in `out/`, served as Cloudflare Worker static assets. The contact form posts straight from the browser to FormSubmit.
- **Payments without a database.** The Worker only runs for `/api/*`. It creates a USD Razorpay order after a Cloudflare Turnstile check, and hands the browser an HMAC-signed, expiring *order context*. Verification checks Checkout's signature, then asks Razorpay whether the payment was actually captured. A signed webhook writes one non-PII log line per event. Razorpay stays the ledger. See [docs/RAZORPAY_DONATIONS.md](docs/RAZORPAY_DONATIONS.md).

### History

v2 was a small SaaS, with Supabase auth, Razorpay checkout and paid presets and analyzer. I rebuilt it as a free portfolio project: the database and accounts are gone, everything is unlocked, the tools were rewritten around the shared engine, and payments became optional contributions. The SaaS version is preserved under the `v2-saas` git tag.

## Tech stack

Next.js 16 (App Router, static export), React 19, TypeScript, Tailwind CSS v4, lucide-react. Tested with Vitest and Playwright. Hosted on Cloudflare.

## Running locally

No environment variables are needed for the site itself.

```bash
npm install
npm run dev          # http://localhost:3000
```

| Script | |
| --- | --- |
| `npm run build` | Static export to `out/` |
| `npm run preview` | Serve `out/` on http://localhost:4173 (no API, so Support shows "payments off") |
| `npm run dev:worker` | Build, then run the real Worker and API on http://localhost:8787 with `wrangler dev`. Copy `.dev.vars.example` to `.dev.vars` first. |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm test` | Unit tests for the engine, presets, form validation and the payment Worker (Vitest) |
| `npm run test:e2e` | Browser smoke tests against `out/` (Playwright, desktop + mobile). Run `npm run build` first. |
| `npm run deploy` | Build, then `wrangler deploy` to Cloudflare |

CI (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests, build and e2e on every push and pull request.

## Configuration

Site-wide settings live in [`src/lib/site.ts`](src/lib/site.ts):

- `cloudflareAnalyticsToken`: optional Cloudflare Web Analytics beacon token. It's cookie-free, so leave it empty if you enable automatic setup in the Cloudflare dashboard.
- `contactEmail`, `sourceUrl`.

The `www` → apex redirect is a Cloudflare Redirect Rule, because static exports can't define redirects.

Payment keys are Worker secrets, never files in the repo. The setup (Razorpay keys, webhook, Turnstile, Cloudflare variables) is in [docs/RAZORPAY_DONATIONS.md](docs/RAZORPAY_DONATIONS.md).
