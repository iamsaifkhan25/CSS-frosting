// Shared by the FAQ accordion and the FAQPage JSON-LD on /docs.

export const FAQS: { q: string; a: string }[] = [
  {
    q: 'How is this different from other glassmorphism generators?',
    a: 'Most generators preview a single rectangle. Here the same style is previewed on twelve realistic components (a card, a login form, a sidebar, a navbar, a pricing table, a dashboard and more) over four different backdrops, so you can see how it behaves with real text and controls. It also estimates text contrast, exports five code formats, and can encode any design in a shareable link.',
  },
  {
    q: 'Why is backdrop-filter not working in my browser?',
    a: 'All current versions of Chrome, Edge, Firefox and Safari support backdrop-filter. Safari before version 18 also needs the -webkit-backdrop-filter prefix, which every export here includes. The blur only shows if there is something behind the element to blur, and the element itself must be at least partly transparent. For very old browsers, add a more opaque background inside an @supports not (backdrop-filter: blur(1px)) block; the CSS export can do this for you.',
  },
  {
    q: 'Which code formats can I export?',
    a: 'Plain CSS (with an optional @supports fallback), Tailwind CSS v4 arbitrary-value classes, a React component with inline styles, a styled-components component, and CSS custom properties. The grain texture, if you use it, is exported as a ::before layer so it sits inside the panel.',
  },
  {
    q: 'Does glassmorphism hurt performance?',
    a: 'Each element with backdrop-filter is composited separately by the GPU. A few panels are fine on any device. Many overlapping blurred panels, or very large blur radii, can make scrolling stutter on low-end phones. Blur values above about 40px rarely look different, so keep them modest and avoid animating the blur radius itself.',
  },
  {
    q: 'Can I use the generated code in commercial projects?',
    a: 'Yes. The CSS you generate is yours to use in any project, personal or commercial, with no attribution required. The site\u2019s own source code is on GitHub.',
  },
  {
    q: 'Do I need an account?',
    a: 'No. There are no accounts. Everything runs in your browser. Styles you save under \u201cMy presets\u201d are kept in your browser\u2019s local storage, and a share link carries the whole design in the URL.',
  },
  {
    q: 'How does the analyzer score my code?',
    a: 'It reads CSS, Tailwind classes or a styled-components block and checks for four things: a backdrop blur (40 points), a translucent background with alpha below about 85% (30 points), a translucent border (15 points) and a box-shadow (15 points). It understands rgba(), modern rgb(r g b / a) syntax, hex colours with alpha and Tailwind opacity modifiers such as bg-white/10. It also flags a missing -webkit- prefix, very large blurs and fills that are nearly opaque or nearly invisible, and estimates text contrast against the preview backdrop.',
  },
  {
    q: 'Is it free?',
    a: 'Yes, every feature and preset is free and there is nothing to unlock. If the tool saves you time, there is an optional link to support the project.',
  },
]
