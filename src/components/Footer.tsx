import { SECTIONS, SITE } from "../data/site";

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__grid">
          <div className="footer__brand">
            <p className="title-m">{SITE.name}</p>
            <p>{SITE.tagline}</p>
          </div>
          <nav aria-label="Pages">
            <h2 className="caption">Pages</h2>
            <ul>
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>{s.label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="caption">Contact</h2>
            <ul>
              <li>
                <a href={SITE.phoneHref}>{SITE.phone}</a>
              </li>
              <li>
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              </li>
              <li>{SITE.locationLong}</li>
            </ul>
          </div>
          <div>
            <h2 className="caption">Follow</h2>
            <ul>
              {SITE.socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer">
                    {s.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="footer__legal">
          © {new Date().getFullYear()} {SITE.name}. All rights reserved. | {SITE.locationLong}
          {/* Demo only: remove before launch, /admin has no login. */}
          <a href="#/admin">Admin</a>
        </p>
      </div>
    </footer>
  );
}
