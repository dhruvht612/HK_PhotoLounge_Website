import type { Category } from "./photos";
import type { SessionType } from "./site";

export interface Service {
  /** Also the last part of the page address, /photography/<id>. */
  id: string;
  title: SessionType;
  blurb: string;
  linkLabel: string;
  /** Portfolio category shown on the page, or null when the portfolio has none yet. */
  filter: Category | null;
  /** Page background: a file in /public/photos, and which part of it to keep in view. */
  bg: string;
  bgPosition?: string;
  intro: string;
  /** What to include in an inquiry. */
  send: string;
}

export const SERVICES: Record<string, Service> = {
  wildlife: {
    id: "wildlife",
    title: "Wildlife & Birds",
    blurb: "Scarlet macaws, eagles in flight, animal portraits.",
    linkLabel: "Wildlife sessions",
    filter: "Wildlife",
    bg: "eagle-in-flight.jpg",
    intro: "Birds and animals, from an eagle with its wings open to the quiet of a close portrait.",
    send: "Tell me the subject you have in mind, and where and when you hope to photograph it.",
  },
  weddings: {
    id: "weddings",
    title: "Indian & Punjabi Weddings",
    blurb: "From the Mehndi and the Sangeet through to the ceremony itself.",
    linkLabel: "Wedding sessions",
    filter: "Weddings",
    bg: "henna-and-bangles.jpg",
    intro: "A wedding is several events, and each has its own colour, light and pace.",
    send: "List each event you would like photographed, roughly when it starts, and the place.",
  },
  macro: {
    id: "macro",
    title: "Macro Photography",
    blurb: "Garden details and the surfaces you walk past without noticing.",
    linkLabel: "Macro sessions",
    filter: "Macro",
    bg: "natures-gems.jpg",
    intro: "Very close photography of very small things: dew on a leaf, an insect, the surface of a petal.",
    send: "Tell me what you would like photographed, roughly how big it is, and where it is.",
  },
  events: {
    id: "events",
    title: "Events & Birthdays",
    blurb: "Celebrations, milestones and the room around them.",
    linkLabel: "Event sessions",
    filter: "Events",
    bg: "grand-celebration.jpg",
    intro: "Birthdays, parties and family milestones: the people, the big moment, and the room that was set for it.",
    send: "The date, the place, when it starts, and the moments you do not want missed.",
  },
  newborn: {
    id: "newborn",
    title: "Newborn & Baby Shower",
    blurb: "Newborn sessions and baby showers, in Brampton and across the GTA.",
    linkLabel: "Newborn sessions",
    filter: null,
    bg: "newborn.jpg",
    bgPosition: "34% 50%",
    intro: "The shower before and the first weeks after: small hands, sleepy faces and the family around them.",
    send: "Tell me the date of the shower, or your baby's age or due date, and the place you have in mind.",
  },
  landscape: {
    id: "landscape",
    title: "Landscape & Nature",
    blurb: "Misty mornings and mountain light.",
    linkLabel: "Landscape sessions",
    filter: "Landscape",
    bg: "misty-morning.jpg",
    intro: "Valleys, forests and hills, photographed when the light is worth waiting for.",
    send: "Tell me the place or the kind of view you have in mind, and the time of year.",
  },
};
