import { useMemo, useState } from "react";
import { FILTERS, PHOTOS, type Filter } from "../data/photos";
import { Photo } from "./Photo";
import { Lightbox } from "./Lightbox";

interface Props {
  filter: Filter;
  onFilter: (f: Filter) => void;
}

export function Portfolio({ filter, onFilter }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  const items = useMemo(() => (filter === "All" ? PHOTOS : PHOTOS.filter((p) => p.category === filter)), [filter]);
  const n = items.length;

  return (
    <section id="portfolio" className="portfolio" aria-labelledby="portfolio-title">
      <div className="wrap">
        <header className="portfolio__head">
          <div>
            <p className="eyebrow section-kicker">Selected Work</p>
            <h2 id="portfolio-title" className="h-xl">
              Portfolio
            </h2>
          </div>
          <p className="body-l" aria-live="polite">
            {n} {n === 1 ? "photograph" : "photographs"}
            {filter === "All" ? " spanning wildlife, weddings, and intimate detail." : ` in ${filter.toLowerCase()}.`}
          </p>
        </header>

        <div className="filters" role="group" aria-label="Filter by category">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={`chip ${filter === f ? "is-on" : ""}`}
              aria-pressed={filter === f}
              onClick={() => onFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <ul className="masonry" key={filter}>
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
      </div>

      {open !== null && <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </section>
  );
}
