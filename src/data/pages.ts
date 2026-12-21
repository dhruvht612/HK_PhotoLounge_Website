/**
 * Every public page. The app uses this list for titles, and the build writes one HTML file per entry.
 * vite.config.ts imports it, so keep it free of other imports.
 */
export interface Page {
  path: string;
  title: string;
  description: string;
}

export const PAGES: Page[] = [
  {
    path: "/",
    title: "HK Photo Lounge | Photography by Harikishan Thakar, Brampton, Ontario",
    description:
      "Photography that captures the extraordinary in life's most meaningful moments. Wildlife, macro, Indian and Punjabi weddings, events and newborn sessions in Brampton and across the Greater Toronto Area.",
  },
  {
    path: "/about",
    title: "About Harikishan Thakar | HK Photo Lounge",
    description: "Harikishan Thakar is a photographer based in Brampton, Ontario, working across the Greater Toronto Area.",
  },
  {
    path: "/photography",
    title: "Photography sessions | HK Photo Lounge",
    description: "Wildlife, weddings, macro, events, newborn and landscape photography in Brampton and the Greater Toronto Area.",
  },
  {
    path: "/photography/wildlife",
    title: "Wildlife and bird photography | HK Photo Lounge",
    description: "Scarlet macaws, eagles in flight and animal portraits by Harikishan Thakar.",
  },
  {
    path: "/photography/weddings",
    title: "Indian and Punjabi wedding photography | HK Photo Lounge",
    description: "Indian and Punjabi weddings in Brampton and the GTA, from the Mehndi and the Sangeet through to the ceremony.",
  },
  {
    path: "/photography/macro",
    title: "Macro photography | HK Photo Lounge",
    description: "Very close photography of very small things: dew on a leaf, an insect, the surface of a petal.",
  },
  {
    path: "/photography/events",
    title: "Event and birthday photography | HK Photo Lounge",
    description: "Celebrations and milestones photographed in Brampton and across the Greater Toronto Area.",
  },
  {
    path: "/photography/newborn",
    title: "Newborn and baby shower photography | HK Photo Lounge",
    description: "Newborn sessions and baby showers in Brampton and across the Greater Toronto Area.",
  },
  {
    path: "/photography/landscape",
    title: "Landscape and nature photography | HK Photo Lounge",
    description: "Misty mornings and mountain light, photographed by Harikishan Thakar.",
  },
  {
    path: "/portfolio",
    title: "Portfolio | HK Photo Lounge",
    description: "Wildlife, macro, wedding, event and landscape photographs by Harikishan Thakar.",
  },
  {
    path: "/questions",
    title: "Questions about booking a session | HK Photo Lounge",
    description: "How to book, what to send, where I work and what I photograph.",
  },
  {
    path: "/contact",
    title: "Book a session | HK Photo Lounge",
    description: "Send an inquiry to HK Photo Lounge in Brampton, Ontario. Harikishan replies personally by email or phone.",
  },
  {
    // The client portal. Its own app draws everything under this address.
    path: "/portal",
    title: "Client portal | HK Photo Lounge",
    description: "Book sessions, open your private galleries and choose your photos.",
  },
  {
    // The same portal on a sample account, for anyone to try.
    path: "/demo",
    title: "Client portal demo | HK Photo Lounge",
    description: "Try the client portal on a sample account: galleries, bookings, downloads and messages.",
  },
];
