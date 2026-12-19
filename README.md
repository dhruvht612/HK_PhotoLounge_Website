# HK Photo Lounge

Single-page site for HK Photo Lounge (photographer Harikishan Thakar, Brampton, Ontario).
React 18, TypeScript, Vite, and Framer Motion for the hero entrance, menu and viewer.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-checks, then writes dist/
npm run preview
```

Node 20 or newer.

## Replace the stock photographs

Every photograph is currently an Unsplash stand-in. Before launch, save the originals into
`public/photos/` under the names listed in `public/photos/README.md`. No code change is needed.

## Contact form

The form validates name, email and phone, includes a hidden spam trap, and then:

- If `VITE_FORM_ENDPOINT` is set (copy `.env.example` to `.env`), it POSTs JSON
  `{ name, email, phone, session, details }` to that URL. Formspree works as is.
- If it is empty, it opens the visitor's email app with the inquiry written out, addressed to
  hkphotolounge@gmail.com.

## Where things live

| Path | What it is |
| --- | --- |
| `src/data/` | All copy and content: photos, services, testimonials, questions, contact details |
| `src/components/` | One file per section, plus Header, MobileMenu, Lightbox, Photo |
| `src/styles/tokens.css` | Colour, type and spacing tokens from the design system |

## Hero behaviour

- One full-width photograph, with a letter-by-letter headline entrance and a floating portfolio card.
- Below 1024px the photograph sits above the words instead of behind them.
- `prefers-reduced-motion`: no entrance and no float.

## Accessibility

Skip link, scroll-spy navigation with `aria-current`, focus trapping and focus return in the menu and
viewer, keyboard control of the viewer (arrows, Escape), labelled form fields with inline errors, and
44px minimum touch targets. Small muted text uses `#8A867F` (5.8:1 on black), not the brief's `#77736D` (4.46:1).

## Content to confirm with the owner

- "10+ years" in About, and the wording of the About paragraphs, come from the site and the design
  review. They should be approved.
- The answers in `src/data/faq.ts`. They use only what the site already said, so add prices, turnaround and deposits if wanted.
- All photographs are stock and need replacing with originals.
- The footer line reads "Do not stop Imagination." while the About quote reads "Do not stop the Imagination."
  Both are copied from the existing site. Pick one.
- Testimonials are the excerpts shown on the current site.

## Deploy

`npm run build`, then upload `dist/` to any static host (Vercel, Netlify, Cloudflare Pages, S3).
There is no router, so no rewrite rules are needed.
