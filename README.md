# HK Photo Lounge

Multi-page site for HK Photo Lounge (photographer Harikishan Thakar, Brampton, Ontario).
React 18, TypeScript, Vite, and Framer Motion for the hero entrance, menu and viewer.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-checks, then writes dist/
npm test           # after a build: checks the helpers and the built pages
npm run preview
```

Node 22.18 or newer.

## Replace the stock photographs

Every photograph is currently an Unsplash stand-in. Before launch, save the originals into
`public/photos/` under the names listed in `public/photos/README.md`. No code change is needed.

## Pages

| Address | What it is |
| --- | --- |
| `/` | Hero, then a section for each main page |
| `/about` | Harikishan and his work |
| `/photography` | The six kinds of session |
| `/photography/<id>` | One page per session, from `src/data/services.ts` |
| `/portfolio` | All photographs. `?show=weddings` opens it filtered |
| `/questions` | The FAQ |
| `/contact` | The form. `?session=weddings` preselects the type of session |
| `/portal` | The client portal: bookings, galleries, downloads and messages. Needs Supabase |
| `/demo` | The same portal on a sample account, for anyone to try. Needs nothing, and nothing is saved or sent |
| `/#/admin` | The photographer's studio. Without Supabase, a demo with sample data and no login |

The navigation bar holds About, Photography, Portfolio and "Book a session" (`NAV` in `src/data/site.ts`).
Questions and the session pages are linked from the footer and from the pages themselves.

To add a page, add its title and description to `src/data/pages.ts` and its content to `view()` in `src/SiteApp.tsx`.
Each page sits over one photograph (`bg` on `Page` in `src/components/Backdrop.tsx`).

## Client portal

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to turn on the portal and the live studio.
Without them the public site works as before.
`/demo` always runs the portal on sample data kept in the browser (`src/portal/demo.ts`), with or without them.
A new database call in a portal page needs an answer there too. `supabase/README.md` covers the local setup, going online,
emails, Google sign-in and how photos are kept private.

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
| `src/pages/` | The home page and the session page |
| `src/lib/router.ts` | Page changes without a reload |
| `src/portal/` | The client portal |
| `src/admin/` | The demo dashboard. `live/` is the real studio |
| `supabase/` | Database, permissions, server functions and their test |
| `src/components/` | One file per section, plus Header, MobileMenu, Lightbox, Photo |
| `src/styles/tokens.css` | Colour, type and spacing tokens from the design system |

## Hero behaviour

- One full-width photograph, with a letter-by-letter headline entrance and a floating portfolio card.
- Below 1024px the photograph sits above the words instead of behind them.
- `prefers-reduced-motion`: no entrance and no float.

## Accessibility

Skip link, `aria-current` on the navigation, focus moved to the new page when a link is followed, focus trapping and focus return in the menu and
viewer, keyboard control of the viewer (arrows, Escape), labelled form fields with inline errors, and
44px minimum touch targets. Small muted text uses `#8A867F` (5.8:1 on black), not the brief's `#77736D` (4.46:1).

## Content to confirm with the owner

- "10+ years" in About, and the wording of the About paragraphs, come from the site and the design
  review. They should be approved.
- The answers in `src/data/faq.ts`. They use only what the site already said, so add prices, turnaround and deposits if wanted.
- The intro and "What to send me" text for each session in `src/data/services.ts`.
- All photographs are stock and need replacing with originals.
- The footer line reads "Do not stop Imagination." while the About quote reads "Do not stop the Imagination."
  Both are copied from the existing site. Pick one.
- Testimonials are the excerpts shown on the current site.

## Deploy

Vercel publishes `main` and gives each pull request a preview link. GitHub Actions
(`.github/workflows/ci.yml`) builds and tests the same changes. To stop a failing change from being
merged, make the `check` job required for `main` in the repository's branch settings.

To host it somewhere else: `npm run build`, then upload `dist/` to any static host (Vercel, Netlify, Cloudflare Pages, S3).
The build writes an HTML file for every page plus `404.html`, so no rewrite rules are needed.
It expects to be at the root of a domain.
