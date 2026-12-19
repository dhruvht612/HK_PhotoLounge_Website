export const SITE = {
  name: "HK Photo Lounge",
  photographer: "Harikishan Thakar",
  phone: "+1 (647) 862 2941",
  phoneHref: "tel:+16478622941",
  email: "hkphotolounge@gmail.com",
  location: "Brampton, Ontario",
  locationLong: "Brampton, Ontario, Canada",
  tagline: "Do not stop Imagination.",
  socials: [
    { label: "Instagram", href: "https://www.instagram.com/harikishant/" },
    { label: "Facebook", href: "https://www.facebook.com/harikishan.thakar.58" },
    { label: "Pinterest", href: "https://www.pinterest.com/hkphotolounge" },
    { label: "Twitter", href: "https://twitter.com/harikishant" },
  ],
} as const;

/** The navigation bar. The brand links home and "Book a session" links to the contact page. */
export const NAV = [
  { href: "/about", label: "About" },
  { href: "/photography", label: "Photography" },
  { href: "/portfolio", label: "Portfolio" },
] as const;

/** A link stays marked while the visitor is on one of the pages under it. */
export const isUnder = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

export const SESSION_TYPES = [
  "Wildlife & Birds",
  "Macro Photography",
  "Indian & Punjabi Weddings",
  "Events & Birthdays",
  "Newborn & Baby Shower",
  "Landscape & Nature",
] as const;
export type SessionType = (typeof SESSION_TYPES)[number];
