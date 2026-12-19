import { useState, type CSSProperties } from "react";
import type { PhotoItem } from "../data/photos";
import { Lightbox } from "./Lightbox";
import { Photo } from "./Photo";

/** Photographs in columns. Choosing one opens the viewer on this same set. */
export function Gallery({ items }: { items: PhotoItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ul className="masonry" style={{ "--cols": Math.min(items.length, 3) } as CSSProperties}>
        {items.map((p, i) => (
          <li key={p.id} className="masonry__item" style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
            <button type="button" className="tile" onClick={() => setOpen(i)} aria-label={`View ${p.title}, ${p.category}`}>
              <span className="tile__media">
                <Photo photo={p} natural />
                <span className="tile__view" aria-hidden="true">
                  View
                </span>
              </span>
              <span className="tile__cap">
                <span className="title-s">{p.title}</span>
                <span className="tile__cat">{p.category}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}
