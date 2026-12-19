import { FEATURED, OTHERS, type Testimonial } from "../data/testimonials";

function Stars() {
  return (
    <span className="stars" role="img" aria-label="Five out of five stars">
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M8 1.2l2.1 4.5 4.9.6-3.6 3.4.9 4.8L8 12.1 3.7 14.5l.9-4.8L1 6.3l4.9-.6L8 1.2z"
            fill="currentColor"
          />
        </svg>
      ))}
    </span>
  );
}

function Byline({ t }: { t: Testimonial }) {
  return (
    <figcaption className="byline">
      <span className="byline__name">{t.name}</span>
      <span className="caption">{t.context}</span>
    </figcaption>
  );
}

export function Testimonials() {
  return (
    <section id="testimonials" className="testimonials" aria-labelledby="testimonials-title">
      <div className="wrap">
        <h2 id="testimonials-title" className="h-l">
          In their words.
        </h2>
        <div className="testimonials__grid">
          <figure className="quote quote--lead">
            <span className="quote__mark" aria-hidden="true">
              &ldquo;
            </span>
            <blockquote>
              <p className="t-display">{FEATURED.quote}</p>
            </blockquote>
            <div className="quote__by">
              <Stars />
              <Byline t={FEATURED} />
            </div>
          </figure>

          <div className="testimonials__side">
            {OTHERS.map((t) => (
              <figure key={t.name} className="quote quote--small">
                <Stars />
                <blockquote>
                  <p className="title-m">{t.quote}</p>
                </blockquote>
                <Byline t={t} />
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
