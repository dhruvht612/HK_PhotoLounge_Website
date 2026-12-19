import type { Filter } from "./photos";
import type { SessionType } from "./site";

export interface Service {
  id: string;
  title: SessionType;
  blurb: string;
  /** Portfolio filter this service links to, or null to open the contact form instead. */
  filter: Exclude<Filter, "All"> | null;
  linkLabel: string;
}

export const SERVICES: Record<string, Service> = {
  wildlife: {
    id: "wildlife",
    title: "Wildlife & Birds",
    blurb: "Scarlet macaws, eagles in flight, animal portraits.",
    filter: "Wildlife",
    linkLabel: "Wildlife in the portfolio",
  },
  weddings: {
    id: "weddings",
    title: "Indian & Punjabi Weddings",
    blurb: "From the Mehndi and the Sangeet through to the ceremony itself.",
    filter: "Weddings",
    linkLabel: "Weddings in the portfolio",
  },
  macro: {
    id: "macro",
    title: "Macro Photography",
    blurb: "Garden details and the surfaces you walk past without noticing.",
    filter: "Macro",
    linkLabel: "Macro in the portfolio",
  },
  events: {
    id: "events",
    title: "Events & Birthdays",
    blurb: "Celebrations, milestones and the room around them.",
    filter: "Events",
    linkLabel: "Events in the portfolio",
  },
  newborn: {
    id: "newborn",
    title: "Newborn & Baby Shower",
    blurb: "Newborn sessions and baby showers, in Brampton and across the GTA.",
    filter: null,
    linkLabel: "Ask about a session",
  },
  landscape: {
    id: "landscape",
    title: "Landscape & Nature",
    blurb: "Misty mornings and mountain light.",
    filter: "Landscape",
    linkLabel: "Landscapes in the portfolio",
  },
};
