import { FILTERS, PHOTOS, type Filter } from "../data/photos";
import { navigate } from "../lib/router";
import { Gallery } from "./Gallery";

/** `shown` comes from /portfolio?show=weddings, so a filtered view can be shared. */
export function Portfolio({ shown }: { shown: string | null }) {
  const filter: Filter = FILTERS.find((f) => f.toLowerCase() === shown) ?? "All";
  const items = filter === "All" ? PHOTOS : PHOTOS.filter((p) => p.category === filter);

  return (
    <section className="portfolio" aria-label="Photographs">
      <div className="wrap">
        <div className="portfolio__bar">
          <div className="filters" role="group" aria-label="Filter by category">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                className={`chip ${filter === f ? "is-on" : ""}`}
                aria-pressed={filter === f}
                onClick={() => navigate(f === "All" ? "/portfolio" : `/portfolio?show=${f.toLowerCase()}`, true)}
              >
                {f}
              </button>
            ))}
          </div>
          <p className="caption" aria-live="polite">
            {items.length} photographs
          </p>
        </div>
        <Gallery key={filter} items={items} />
      </div>
    </section>
  );
}
