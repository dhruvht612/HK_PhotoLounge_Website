export interface Testimonial {
  quote: string;
  name: string;
  context: string;
}

export const FEATURED: Testimonial = {
  quote: "Harikishan captured our wedding beautifully! Every photo tells a story.",
  name: "Priya & Sahil",
  context: "Wedding, Brampton",
};

export const OTHERS: Testimonial[] = [
  {
    quote: "The wildlife photos were absolutely stunning.",
    name: "Rajesh Kumar",
    context: "Nature enthusiast, Toronto",
  },
  {
    quote: "The photos are absolutely precious and he made our little one look like a tiny angel.",
    name: "Anita & Naveen",
    context: "Newborn shoot, Mississauga",
  },
];
