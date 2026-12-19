import { PHOTOS, type PhotoItem } from "../data/photos";
import type { HeroLayout } from "../hooks/useMediaQuery";

/** One print on the hero wall. Units are stage pixels / 100 (so 1 unit = 100 design px). */
export interface PrintSpec {
  id: number;
  photo: PhotoItem;
  /** Centre of the print on the stage, in design pixels from the top-left. */
  cx: number;
  cy: number;
  /** Width in design pixels. Height is derived from the photo ratio. */
  w: number;
  h: number;
  /** Depth offset in design pixels. */
  z: number;
  /** Rotations in degrees, as authored in the design (CSS convention). */
  rx: number;
  ry: number;
  rz: number;
  /** Entrance delay in seconds. */
  delay: number;
  floatDur: number;
  floatPhase: number;
  /** Optional focal emphasis for hero composition. */
  focal?: boolean;
}

export interface StageSpec {
  sw: number;
  sh: number;
  prints: PrintSpec[];
  /** Resting tilt of the whole field, degrees (CSS convention). */
  fieldRx: number;
  fieldRy: number;
  /** Pointer influence on the field tilt. */
  tiltX: number;
  tiltY: number;
  /** Cursor lift radius, forward lift and rise, all in design pixels. */
  liftRadius: number;
  liftZ: number;
  liftY: number;
  /** Where the cursor rests when nobody is pointing, in design pixels. */
  rest: [number, number];
  fov: number;
}

interface Config {
  sw: number;
  sh: number;
  count: number;
  widths: number[];
  pos: (i: number, t: number, band: number) => [number, number];
  tIndex: (i: number) => { t: number; band: number };
  z: (i: number) => number;
  fieldRx: number;
  fieldRy: number;
  tiltX: number;
  tiltY: number;
  liftRadius: number;
  liftZ: number;
  liftY: number;
  rest: [number, number];
  fov: number;
}

const CONFIGS: Record<HeroLayout, Config> = {
  desktop: {
    sw: 1440,
    sh: 960,
    count: 14,
    widths: [150, 184, 132, 168, 214, 146, 176, 136, 196, 154, 172, 142, 188, 160],
    tIndex: (i) => ({ band: i % 3, t: i / 13 }),
    pos: (i, t, band) => {
      // Diagonal exhibition flow: lower-left to upper-right, with deliberate spacing.
      const x = 220 + t * 980 + (band - 1) * 54 + (i % 2 === 0 ? -26 : 18);
      const y = 700 - t * 430 + (band - 1) * 78 + (i % 3 === 0 ? 18 : -10);
      return [x, y];
    },
    z: (i) => 96 - i * 12 + (i % 3) * 4,
    fieldRx: 7,
    fieldRy: -8,
    tiltX: 5.5,
    tiltY: 4.5,
    liftRadius: 260,
    liftZ: 165,
    liftY: 36,
    rest: [960, 350],
    fov: 28.5,
  },
  tablet: {
    sw: 768,
    sh: 1024,
    count: 10,
    widths: [128, 156, 116, 144, 176, 126, 150, 120, 164, 134],
    tIndex: (i) => ({ band: i % 2, t: i / 9 }),
    pos: (i, t, band) => [130 + t * 500 + (band === 0 ? -18 : 44), 720 - t * 360 + (band === 0 ? -24 : 92) + (i % 3) * 8],
    z: (i) => 72 - i * 13,
    fieldRx: 8,
    fieldRy: -9,
    tiltX: 5,
    tiltY: 4,
    liftRadius: 210,
    liftZ: 120,
    liftY: 28,
    rest: [520, 430],
    fov: 34,
  },
  mobile: {
    sw: 390,
    sh: 844,
    count: 7,
    widths: [104, 132, 96, 122, 148, 108, 126],
    tIndex: (i) => ({ band: i % 2, t: i / 6 }),
    pos: (i, t, band) => [78 + t * 232 + (band === 0 ? -10 : 22), 560 - t * 270 + (band === 0 ? -8 : 58) + (i % 2) * 10],
    z: (i) => 48 - i * 13,
    fieldRx: 7,
    fieldRy: -8,
    tiltX: 4,
    tiltY: 3.5,
    liftRadius: 140,
    liftZ: 78,
    liftY: 18,
    rest: [250, 390],
    fov: 40,
  },
};

const ORDER = [
  "scarlet-macaw",
  "eagle-in-flight",
  "traditional-splendor",
  "misty-morning",
  "intricate-details",
  "celebration-of-love",
  "natures-gems",
  "grand-celebration",
  "wildlife-portrait",
  "scarlet-macaw",
  "traditional-splendor",
  "misty-morning",
  "eagle-in-flight",
  "intricate-details",
] as const;

function pickPhoto(i: number): PhotoItem {
  const id = ORDER[i % ORDER.length];
  const found = PHOTOS.find((p) => p.id === id);
  return found ?? PHOTOS[i % PHOTOS.length];
}

export function buildStage(layout: HeroLayout): StageSpec {
  const c = CONFIGS[layout];
  const prints: PrintSpec[] = [];
  for (let i = 0; i < c.count; i++) {
    const { t, band } = c.tIndex(i);
    const photo = pickPhoto(i);
    const w = c.widths[i % c.widths.length];
    const h = w / photo.ratio;
    const [cx, cy] = c.pos(i, t, band);
    prints.push({
      id: i,
      photo,
      cx,
      cy,
      w,
      h,
      z: c.z(i),
      ry: -10 + Math.sin(i * 1.7) * 4.2 + (i % 2 === 0 ? -1.2 : 1.2),
      rx: 3.6 + Math.cos(i * 1.3) * 1.8,
      rz: -2.4 + Math.sin(i * 0.85) * 3.2,
      delay: 0.1 + i * 0.085,
      floatDur: 7.2 + (i % 5) * 0.9,
      floatPhase: i * 0.7,
      focal: i === 4 || (layout === "mobile" && i === 3),
    });
  }
  return {
    sw: c.sw,
    sh: c.sh,
    prints,
    fieldRx: c.fieldRx,
    fieldRy: c.fieldRy,
    tiltX: c.tiltX,
    tiltY: c.tiltY,
    liftRadius: c.liftRadius,
    liftZ: c.liftZ,
    liftY: c.liftY,
    rest: c.rest,
    fov: c.fov,
  };
}
