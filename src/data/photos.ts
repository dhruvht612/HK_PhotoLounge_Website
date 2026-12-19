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
 * The nine photographs published on hkphotolounge.com.
 * Drop the original files into /public/photos using these exact names.
 */
export const PHOTOS: PhotoItem[] = [
  { id: "scarlet-macaw", title: "Scarlet Macaw", category: "Wildlife", file: "hero-parrot.png", ratio: 4 / 5 },
  { id: "misty-morning", title: "Misty Morning", category: "Landscape", file: "IMG_6769.JPG", ratio: 3 / 2 },
  { id: "celebration-of-love", title: "Celebration of Love", category: "Weddings", file: "IMG_6690.JPG", ratio: 3 / 4 },
  { id: "eagle-in-flight", title: "Eagle in Flight", category: "Wildlife", file: "hero-eagle.png", ratio: 16 / 10 },
  { id: "intricate-details", title: "Intricate Details", category: "Macro", file: "IMG_0804.JPG", ratio: 1 },
  { id: "traditional-splendor", title: "Traditional Splendor", category: "Weddings", file: "IMG_6443.JPG", ratio: 2 / 3 },
  { id: "natures-gems", title: "Nature's Gems", category: "Macro", file: "IMG_6638.JPG", ratio: 4 / 3 },
  { id: "grand-celebration", title: "Grand Celebration", category: "Events", file: "IMG_7196.JPG", ratio: 3 / 2 },
  { id: "wildlife-portrait", title: "Wildlife Portrait", category: "Wildlife", file: "IMG_7175.JPG", ratio: 4 / 5 },
];

export const FILTERS = ["All", "Wildlife", "Macro", "Weddings", "Events", "Landscape"] as const;
export type Filter = (typeof FILTERS)[number];

export const photoById = (id: string): PhotoItem => {
  const p = PHOTOS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown photo id: ${id}`);
  return p;
};

export const photoUrl = (file: string): string => `${import.meta.env.BASE_URL}photos/${file}`;
