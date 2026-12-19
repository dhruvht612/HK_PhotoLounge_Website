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

export const SECTIONS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "services", label: "Services" },
  { id: "portfolio", label: "Portfolio" },
  { id: "testimonials", label: "Testimonials" },
  { id: "contact", label: "Contact" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

export const SESSION_TYPES = [
  "Wildlife & Birds",
  "Macro Photography",
  "Indian & Punjabi Weddings",
  "Events & Birthdays",
  "Newborn & Baby Shower",
  "Landscape & Nature",
] as const;
export type SessionType = (typeof SESSION_TYPES)[number];
