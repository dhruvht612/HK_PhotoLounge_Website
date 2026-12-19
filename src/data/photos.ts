export type Category = "Wildlife" | "Macro" | "Weddings" | "Events" | "Landscape";

export interface PhotoItem {
  id: string;
  title: string;
  category: Category;
  /** File name inside /public/photos. */
  file: string;
  /** Width divided by height. Replaced by the real ratio once the image loads. */
  ratio: number;
}

/**
 * Stock stand-ins from Unsplash, titled to match the photographs on hkphotolounge.com.
 * Replace each file in /public/photos with the original before launch.
 */
export const PHOTOS: PhotoItem[] = [
  { id: "scarlet-macaw", title: "Scarlet Macaw", category: "Wildlife", file: "scarlet-macaw.jpg", ratio: 2 / 3 },
  { id: "misty-morning", title: "Misty Morning", category: "Landscape", file: "misty-morning.jpg", ratio: 5 / 3 },
  { id: "celebration-of-love", title: "Celebration of Love", category: "Weddings", file: "celebration-of-love.jpg", ratio: 4 / 5 },
  { id: "eagle-in-flight", title: "Eagle in Flight", category: "Wildlife", file: "eagle-in-flight.jpg", ratio: 3 / 4 },
  { id: "intricate-details", title: "Intricate Details", category: "Macro", file: "intricate-details.jpg", ratio: 4 / 3 },
  { id: "traditional-splendor", title: "Traditional Splendor", category: "Weddings", file: "traditional-splendor.jpg", ratio: 2 / 3 },
  { id: "natures-gems", title: "Nature's Gems", category: "Macro", file: "natures-gems.jpg", ratio: 3 / 2 },
  { id: "grand-celebration", title: "Grand Celebration", category: "Events", file: "grand-celebration.jpg", ratio: 3 / 2 },
  { id: "wildlife-portrait", title: "Wildlife Portrait", category: "Wildlife", file: "wildlife-portrait.jpg", ratio: 2 / 3 },
  { id: "henna-and-bangles", title: "Henna and Bangles", category: "Weddings", file: "henna-and-bangles.jpg", ratio: 3 / 2 },
  { id: "valley-at-dawn", title: "Valley at Dawn", category: "Landscape", file: "valley-at-dawn.jpg", ratio: 3 / 2 },
  { id: "birthday-candles", title: "Birthday Candles", category: "Events", file: "birthday-candles.jpg", ratio: 2 / 3 },
];

export const FILTERS = ["All", "Wildlife", "Macro", "Weddings", "Events", "Landscape"] as const;
export type Filter = (typeof FILTERS)[number];

export const photoById = (id: string): PhotoItem => {
  const p = PHOTOS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown photo id: ${id}`);
  return p;
};

export const photoUrl = (file: string): string => `${import.meta.env.BASE_URL}photos/${file}`;
