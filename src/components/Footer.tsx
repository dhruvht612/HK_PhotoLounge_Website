import { motion } from "framer-motion";
import { photoUrl } from "../data/photos";
import { SERVICES } from "../data/services";
import { NAV, SITE } from "../data/site";
import { useReducedMotion } from "../hooks/useMediaQuery";

/** Layout from Watermelon UI footer-16: the name rises from behind a cut-out photograph. */
export function Footer() {
  const reduced = useReducedMotion();
  return (
    <footer className="footer">
      <motion.div
        className="footer__scene"
        aria-hidden="true"
        initial={reduced ? false : "hidden"}
        whileInView="visible"
        viewport={{ once: true, amount: 0.4 }}
      >
        <motion.svg
          className="footer__wordmark"
          viewBox="0 0 1000 104"
          variants={{ hidden: { opacity: 0, y: "70%" }, visible: { opacity: 1, y: 0 } }}
          transition={{ type: "spring", duration: 1.4, bounce: 0 }}
        >
          <defs>
            <linearGradient id="footer-ink" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.1" stopColor="var(--ivory)" />
              <stop offset="1" stopColor="var(--bronze)" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <text x="500" y="96" textAnchor="middle" textLength="990" lengthAdjust="spacingAndGlyphs" fontSize="124" fill="url(#footer-ink)">
            {SITE.name.toUpperCase()}
          </text>
        </motion.svg>
        <img src={photoUrl("footer-camera.webp")} alt="" loading="lazy" />
      </motion.div>

      <div className="footer__panel">
        <div className="wrap">
          <div className="footer__grid">
            <div className="footer__brand">
              <p className="title-m">{SITE.name}</p>
              <p>{SITE.tagline}</p>
            </div>
            <nav aria-label="Pages">
              <h2>Pages</h2>
              <ul>
                {NAV.map((s) => (
                  <li key={s.href}>
                    <a href={s.href}>{s.label}</a>
                  </li>
                ))}
                <li>
                  <a href="/questions">Questions</a>
                </li>
                <li>
                  <a href="/contact">Contact</a>
                </li>
                <li>
                  <a href="/portal">Client portal</a>
                </li>
                <li>
                  <a href="/demo">Client portal demo</a>
                </li>
              </ul>
            </nav>
            <div>
              <h2>Sessions</h2>
              <ul>
                {Object.values(SERVICES).map((s) => (
                  <li key={s.id}>
                    <a href={`/photography/${s.id}`}>{s.title}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2>Contact</h2>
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
          </div>
          <div className="footer__legal">
            <p>
              © {new Date().getFullYear()} {SITE.name}. All rights reserved.
            </p>
            <ul>
              {SITE.socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer">
                    {s.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
              {/* The sample-data demo, or the photographer's sign-in once Supabase is connected. */}
              <li>
                <a href="/#/admin">Admin</a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
