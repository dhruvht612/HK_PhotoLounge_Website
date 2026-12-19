# HK Photo Lounge

Single-page site for HK Photo Lounge (photographer Harikishan Thakar, Brampton, Ontario).
React 18, TypeScript, Vite, Three.js through `@react-three/fiber`, and Framer Motion for the menu and viewer.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-checks, then writes dist/
npm run preview
```

Node 20 or newer.

## Add the photographs

The site was built without access to the original files, so every photograph shows a placeholder
until you add it. Copy the files into `public/photos/` using the names listed in
`public/photos/README.md`. No code change is needed: the 3D hero, portfolio, viewer and
service plates all pick them up.

## Contact form

The form validates name, email and phone, includes a hidden spam trap, and then:

- If `VITE_FORM_ENDPOINT` is set (copy `.env.example` to `.env`), it POSTs JSON
  `{ name, email, phone, session, details }` to that URL. Formspree works as is.
- If it is empty, it opens the visitor's email app with the inquiry written out, addressed to
  hkphotolounge@gmail.com.

## Where things live

| Path | What it is |
| --- | --- |
| `src/data/` | All copy and content: photos, services, testimonials, contact details |
| `src/components/` | One file per section, plus Header, MobileMenu, Lightbox, Photo |
| `src/three/layout.ts` | The hero wall: positions, sizes, tilt and lift for desktop, tablet and mobile |
| `src/three/HeroScene.tsx` | The 3D scene: spring lift under the cursor, staggered entrance, idle float |
| `src/styles/tokens.css` | Colour, type and spacing tokens from the design system |

## Hero behaviour

- Prints lift toward the cursor on an under-damped spring, and the whole wall tilts slightly with it.
- With nobody pointing, the lift point drifts slowly. Touch drags move it too.
- `prefers-reduced-motion`: no entrance, float, drift or lift. The wall is static.
- Browsers without WebGL get a flat version of the same wall.
- The canvas stops rendering when the hero is off screen.
- Three.js loads as a separate chunk, so the page text paints first.

## Accessibility

Skip link, scroll-spy navigation with `aria-current`, focus trapping and focus return in the menu and
viewer, keyboard control of the viewer (arrows, Escape), labelled form fields with inline errors, and
44px minimum touch targets. Small muted text uses `#8A867F` (5.8:1 on black), not the brief's `#77736D` (4.46:1).

## Content to confirm with the owner

- "10+ years" in About, and the wording of the About paragraphs, come from the site and the design
  review. They should be approved.
- Services has three slots with no photo on the current site: Newborn, and two for Events. They stay
  as quiet placeholders until photos exist.
- The footer line reads "Do not stop Imagination." while the About quote reads "Do not stop the Imagination."
  Both are copied from the existing site. Pick one.
- Testimonials are the excerpts shown on the current site.

## Deploy

`npm run build`, then upload `dist/` to any static host (Vercel, Netlify, Cloudflare Pages, S3).
There is no router, so no rewrite rules are needed.
