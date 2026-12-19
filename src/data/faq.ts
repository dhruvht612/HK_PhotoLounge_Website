export interface FaqItem {
  question: string;
  answer: string;
  link?: { label: string; href: string };
}

export interface FaqGroup {
  title: string;
  intro: string;
  items: FaqItem[];
}

export const FAQ: FaqGroup[] = [
  {
    title: "Booking a session",
    intro: "How to get a date in the diary, and what helps me plan for it.",
    items: [
      {
        question: "How do I book?",
        answer: "Send the inquiry form with the type of session, the date and the place. I reply personally by email or phone.",
        link: { label: "Go to the form", href: "/contact" },
      },
      {
        question: "What should I put in my inquiry?",
        answer:
          "The date, the place and anything I should know. For a wedding or a party, list each event and roughly when it starts. For wildlife or landscape, tell me the subject you have in mind.",
      },
      {
        question: "How much does a session cost?",
        answer: "It depends on the type of session, the place and how long you need me. Send those details and I will reply with a price.",
      },
      {
        question: "Where do you work?",
        answer: "I am based in Brampton, Ontario, and photograph across the Greater Toronto Area.",
      },
    ],
  },
  {
    title: "What I photograph",
    intro: "Six kinds of work, from a drop of water to a wedding hall.",
    items: [
      {
        question: "Do you cover every part of an Indian or Punjabi wedding?",
        answer: "Yes, from the Mehndi and the Sangeet through to the ceremony itself. Tell me which events you would like photographed.",
        link: { label: "See wedding sessions", href: "/photography/weddings" },
      },
      {
        question: "Do you photograph newborns and baby showers?",
        answer: "Yes, both, in Brampton and across the GTA.",
      },
      {
        question: "What is macro photography?",
        answer:
          "Very close photography of very small things: dew on a leaf, an insect, the surface of a petal. It shows detail you would normally walk past.",
      },
      {
        question: "Can I see your work first?",
        answer: "Yes. The portfolio can be filtered by wildlife, macro, weddings, events and landscape.",
        link: { label: "View the portfolio", href: "/portfolio" },
      },
    ],
  },
];
