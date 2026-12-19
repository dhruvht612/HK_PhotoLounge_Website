import * as THREE from "three";
import { photoUrl, type PhotoItem } from "../data/photos";

const loader = new THREE.TextureLoader();
const cache = new Map<string, THREE.Texture>();
const placeholders = new Map<string, THREE.Texture>();
const listeners = new Map<string, Set<(t: THREE.Texture, aspect: number) => void>>();
const dims = new Map<string, number>();

const TONES = ["#1b1a18", "#161615", "#201e1b", "#131312"];

/** A dark card with the category and title, used until (or instead of) the real file. */
export function placeholderTexture(photo: PhotoItem): THREE.Texture {
  const hit = placeholders.get(photo.id);
  if (hit) return hit;
  const W = 256;
  const H = Math.max(96, Math.round(W / photo.ratio));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  if (g) {
    g.fillStyle = TONES[photo.id.length % TONES.length];
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#a8a399";
    g.font = "500 15px Inter, system-ui, sans-serif";
    g.textBaseline = "alphabetic";
    g.fillText(photo.category, 14, H - 34);
    g.fillStyle = "#d9d4c9";
    g.font = "500 18px Inter, system-ui, sans-serif";
    g.fillText(photo.title, 14, H - 12, W - 24);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  placeholders.set(photo.id, tex);
  return tex;
}

/** Crop a texture so it fills a plane of the given aspect without stretching. */
export function coverTexture(tex: THREE.Texture, imageAspect: number, planeAspect: number) {
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  if (imageAspect > planeAspect) {
    const rx = planeAspect / imageAspect;
    tex.repeat.set(rx, 1);
    tex.offset.set((1 - rx) / 2, 0);
  } else {
    const ry = imageAspect / planeAspect;
    tex.repeat.set(1, ry);
    tex.offset.set(0, (1 - ry) / 2);
  }
}

/**
 * Loads the real photograph. Calls back once with the texture and its aspect.
 * If the file is missing, nothing is called and the placeholder stays.
 */
export function loadPhotoTexture(
  photo: PhotoItem,
  maxAnisotropy: number,
  cb: (t: THREE.Texture, aspect: number) => void,
): () => void {
  const key = photo.file;
  const done = cache.get(key);
  if (done) {
    cb(done, dims.get(key) ?? photo.ratio);
    return () => undefined;
  }
  let set = listeners.get(key);
  if (set) {
    set.add(cb);
    return () => set?.delete(cb);
  }
  set = new Set([cb]);
  listeners.set(key, set);
  loader.load(
    photoUrl(key),
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, maxAnisotropy);
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      const img = tex.image as { width: number; height: number };
      const aspect = img.width / img.height;
      cache.set(key, tex);
      dims.set(key, aspect);
      listeners.get(key)?.forEach((fn) => fn(tex, aspect));
      listeners.delete(key);
    },
    undefined,
    () => {
      listeners.delete(key);
    },
  );
  return () => set?.delete(cb);
}

let sheen: THREE.Texture | null = null;
/** Soft diagonal highlight and shade laid over every photo, as in the design. */
export function sheenTexture(): THREE.Texture {
  if (sheen) return sheen;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (g) {
    const grad = g.createLinearGradient(0, 0, 128, 128);
    grad.addColorStop(0, "rgba(255,255,255,0.16)");
    grad.addColorStop(0.38, "rgba(255,255,255,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.38)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  sheen = new THREE.CanvasTexture(c);
  sheen.colorSpace = THREE.SRGBColorSpace;
  return sheen;
}
