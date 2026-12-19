import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { photoUrl, type PhotoItem } from "../data/photos";
import { useBodyLock } from "../hooks/useBodyLock";
import { useReducedMotion } from "../hooks/useMediaQuery";
import { Photo } from "./Photo";

interface Props {
  items: PhotoItem[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}

export function Lightbox({ items, index, onIndex, onClose }: Props) {
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [dir, setDir] = useState(1);
  const n = items.length;
  const item = items[index];

  useBodyLock(true);

  const go = useCallback(
    (to: number) => {
      if (n < 2) return;
      const next = (to + n) % n;
      setDir(to > index || (index === n - 1 && next === 0) ? 1 : -1);
      onIndex(next);
    },
    [index, n, onIndex],
  );

  // Keyboard, focus trap, focus return.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    return () => opener?.focus?.();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
      else if (e.key === "Tab" && root.current) {
        const f = root.current.querySelectorAll<HTMLElement>("button:not([disabled])");
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go, index, onClose]);

  // Warm the neighbours.
  useEffect(() => {
    for (const d of [1, -1]) {
      const p = items[(index + d + n) % n];
      if (p) new Image().src = photoUrl(p.file);
    }
  }, [index, items, n]);

  const onDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (info.offset.x < -80 || info.velocity.x < -500) go(index + 1);
    else if (info.offset.x > 80 || info.velocity.x > 500) go(index - 1);
  };

  if (!item) return null;

  return createPortal(
    <div ref={root} className="lightbox" role="dialog" aria-modal="true" aria-label={`${item.title}, photograph ${index + 1} of ${n}`}>
      <div className="lightbox__bar">
        <p className="lightbox__count" aria-live="polite">
          <b>{index + 1}</b> of {n}
        </p>
        <button ref={closeBtn} type="button" className="btn btn--ghost" onClick={onClose}>
          Close
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ marginLeft: 10 }}>
            <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="lightbox__stage">
        <button type="button" className="round" onClick={() => go(index - 1)} aria-label="Previous photograph" disabled={n < 2}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M11 3L5 9l6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="lightbox__frame">
          <AnimatePresence initial={false} custom={dir} mode="popLayout">
            <motion.div
              key={item.id}
              className="lightbox__slide"
              custom={dir}
              drag={n > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.25}
              onDragEnd={onDragEnd}
              initial={reduced ? { opacity: 0 } : { opacity: 0, x: dir * 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: dir * -60 }}
              transition={{ duration: reduced ? 0.01 : 0.38, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <Photo
                photo={item}
                loading="eager"
                className="lightbox__photo"
                style={{ ["--r" as string]: item.ratio } as React.CSSProperties}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <button type="button" className="round" onClick={() => go(index + 1)} aria-label="Next photograph" disabled={n < 2}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M7 3l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className="lightbox__foot">
        <p className="lightbox__cap">
          <span className="title-m">{item.title}</span>
          <span className="tile__cat">{item.category}</span>
        </p>
        {n > 1 && (
          <ul className="lightbox__thumbs" aria-label="Choose a photograph">
            {items.map((p, i) => (
              <li key={p.id}>
                <button
                  type="button"
                  className={i === index ? "is-current" : undefined}
                  aria-label={`${p.title}, photograph ${i + 1}`}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => go(i)}
                >
                  <Photo photo={p} ratio={4 / 3} label={false} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="caption lightbox__hint">Arrow keys to browse, Esc to close</p>
      </div>
    </div>,
    document.body,
  );
}
