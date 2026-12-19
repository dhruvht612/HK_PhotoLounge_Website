import { PHOTOS, type PhotoItem } from "../data/photos";
import type { HeroLayout } from "../hooks/useMediaQuery";

/** One print on the hero wall. Units are stage pixels / 100 (so 1 unit = 100 design px). */
export interface PrintSpec {
  id: number;
  photo: PhotoItem;
  /** Centre of the print on the stage, in design pixels from the top-left. */
  cx: number;
  cy: number;
  /** Width and height in design pixels. */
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
  // Matches "01 Home, 3D hero" in the design canvas.
  desktop: {
    sw: 1440,
    sh: 960,
    count: 28,
    widths: [102, 124, 92, 112, 132, 98, 118],
    tIndex: (i) => ({ band: i % 2, t: Math.floor(i / 2) / 13 }),
    pos: (_i, t, band) => [170 + t * 1150 + band * 70, 650 - t * 400 + band * 120],
    z: (i) => 60 - i * 9,
    fieldRx: 8,
    fieldRy: -7,
    tiltX: 8,
    tiltY: 6,
    liftRadius: 230,
    liftZ: 150,
    liftY: 38,
    rest: [1010, 330],
    fov: 28.4,
  },
  // Matches "Tablet 768, hero".
  tablet: {
    sw: 768,
    sh: 1024,
    count: 14,
    widths: [118, 140, 104, 128, 150, 112, 136],
    tIndex: (i) => ({ band: i % 2, t: Math.floor(i / 2) / 6 }),
    pos: (_i, t, band) => [120 + t * 470 + band * 58, 640 - t * 290 + band * 90],
    z: (i) => 40 - i * 10,
    fieldRx: 9,
    fieldRy: -10,
    tiltX: 8,
    tiltY: 6,
    liftRadius: 200,
    liftZ: 120,
    liftY: 30,
    rest: [520, 420],
    fov: 34,
  },
  // Matches "Mobile 390, hero".
  mobile: {
    sw: 390,
    sh: 844,
    count: 9,
    widths: [92, 108, 84, 100, 116, 88, 104, 96, 110],
    tIndex: (i) => ({ band: i % 2, t: i / 8 }),
    pos: (i, t) => [74 + t * 244 + (i % 2) * 20, 495 - t * 220 + (i % 2) * 34],
    z: (i) => 30 - i * 14,
    fieldRx: 8,
    fieldRy: -9,
    tiltX: 8,
    tiltY: 6,
    liftRadius: 120,
    liftZ: 70,
    liftY: 18,
    rest: [260, 380],
    fov: 40,
  },
};

export function buildStage(layout: HeroLayout): StageSpec {
  const c = CONFIGS[layout];
  const prints: PrintSpec[] = [];
  for (let i = 0; i < c.count; i++) {
    const { t, band } = c.tIndex(i);
    // The first nine prints on mobile show each photograph once; the rest of
    // the wall cycles through them with a stride so neighbours differ.
    const photo = PHOTOS[layout === "mobile" ? i % PHOTOS.length : (i * 4) % PHOTOS.length];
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
      ry: -9 + Math.sin(i * 2.3) * 3,
      rx: 4 + Math.cos(i * 1.3) * 2,
      rz: -4 + Math.sin(i * 0.9) * 5,
      delay: 0.15 + i * 0.07,
      floatDur: 7 + (i % 5) * 0.8,
      floatPhase: i * 0.9,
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
