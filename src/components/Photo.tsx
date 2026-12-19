import { useEffect, useState, type CSSProperties } from "react";
import { photoUrl, type PhotoItem } from "../data/photos";

interface Props {
  /** A real photograph from the manifest, or a bare slot with only a label. */
  photo?: Pick<PhotoItem, "title" | "file" | "ratio" | "category"> | { title: string; file?: undefined; ratio?: number; category?: string };
  /** Fixed aspect ratio (width / height). Omit to follow the photo's own ratio. */
  ratio?: number;
  /** Let the box adopt the real image ratio once it loads (masonry). */
  natural?: boolean;
  alt?: string;
  className?: string;
  loading?: "eager" | "lazy";
  /** Show the title inside the placeholder. Defaults to true. */
  label?: boolean;
  style?: CSSProperties;
}

/**
 * Renders a photograph from /public/photos. If the file is not there yet it
 * shows a quiet placeholder so the layout still holds.
 */
export function Photo({ photo, ratio, natural = false, alt, className = "", loading = "lazy", label = true, style }: Props) {
  const [state, setState] = useState<"loading" | "loaded" | "missing">(photo?.file ? "loading" : "missing");
  const [naturalRatio, setNaturalRatio] = useState<number | null>(null);

  useEffect(() => {
    setState(photo?.file ? "loading" : "missing");
    setNaturalRatio(null);
  }, [photo?.file]);

  const r = ratio ?? (natural ? naturalRatio : null) ?? photo?.ratio ?? 4 / 3;
  const title = photo?.title ?? "";
  const description =
    alt ?? (title ? `${title}${photo?.category ? `, ${photo.category.toLowerCase()}` : ""}, photograph by Harikishan Thakar` : "");

  return (
    <div
      className={`photo ${state === "loaded" ? "is-loaded" : ""} ${state === "missing" ? "is-missing" : ""} ${className}`}
      style={{ aspectRatio: String(r), ...style }}
    >
      {photo?.file && state !== "missing" && (
        <img
          src={photoUrl(photo.file)}
          alt={description}
          loading={loading}
          decoding="async"
          draggable={false}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (natural && img.naturalWidth && img.naturalHeight) setNaturalRatio(img.naturalWidth / img.naturalHeight);
            setState("loaded");
          }}
          onError={() => setState("missing")}
        />
      )}
      {state === "missing" && label && (
        <div className="photo__fallback" role="img" aria-label={description || "Photograph placeholder"}>
          <span>{title}</span>
          {import.meta.env.DEV && photo?.file && <small>add public/photos/{photo.file}</small>}
        </div>
      )}
    </div>
  );
}
