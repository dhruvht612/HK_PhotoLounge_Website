/** Shrinks a photo in the browser to fit inside max pixels, upright, without the camera's hidden data (location included). */
export async function shrink(file: Blob, max: number, quality = 0.85, square = false): Promise<{ blob: Blob; width: number; height: number; fullWidth: number; fullHeight: number }> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const side = Math.min(img.width, img.height);
  const [sw, sh] = square ? [side, side] : [img.width, img.height];
  const scale = Math.min(1, max / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
  const size = { width: canvas.width, height: canvas.height, fullWidth: img.width, fullHeight: img.height };
  img.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
  if (!blob) throw new Error("This image could not be read.");
  return { blob, ...size };
}
