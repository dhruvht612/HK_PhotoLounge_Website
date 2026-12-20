import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { NAV, SITE, isUnder } from "../data/site";
import { useBodyLock } from "../hooks/useBodyLock";
import { useReducedMotion } from "../hooks/useMediaQuery";
import { PORTAL_ON } from "../lib/config";

interface Props {
  open: boolean;
  path: string;
  onClose: () => void;
}

export function MobileMenu({ open, path, onClose }: Props) {
  const reduced = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useBodyLock(open);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const f = panel.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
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
    };
    document.addEventListener("keydown", onKey);
    // Close if the window grows into the desktop layout.
    const mql = window.matchMedia("(min-width: 1024px)");
    const onMql = () => mql.matches && onClose();
    mql.addEventListener("change", onMql);
    return () => {
      document.removeEventListener("keydown", onKey);
      mql.removeEventListener("change", onMql);
      opener.current?.focus?.();
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          ref={panel}
          className="menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          initial={reduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.28, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <div className="menu__bar">
            <a className="header__brand" href="/" onClick={onClose}>
              <span className="header__name">HK Photo Lounge</span>
              <span className="header__descriptor">Photography by Harikishan Thakar</span>
            </a>
            <button ref={closeBtn} type="button" className="header__menu" onClick={onClose} aria-label="Close menu">
              <span className="header__menu-label">Close</span>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <nav className="menu__links" aria-label="Menu">
            {NAV.map((s, i) => (
              <motion.a
                key={s.href}
                href={s.href}
                onClick={onClose}
                className={isUnder(path, s.href) ? "is-active" : undefined}
                aria-current={isUnder(path, s.href) ? "page" : undefined}
                initial={reduced ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: reduced ? 0 : 0.05 + i * 0.04, duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <span className="menu__index">0{i + 1}</span>
                <span>{s.label}</span>
              </motion.a>
            ))}
          </nav>

          <div className="menu__foot">
            <div className="menu__contact">
              <a href={SITE.phoneHref}>{SITE.phone}</a>
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              <span className="caption">{SITE.locationLong}</span>
              {PORTAL_ON && (
                <a href="/portal" onClick={onClose}>
                  Client portal
                </a>
              )}
            </div>
            <a className="btn btn--solid" href="/contact" onClick={onClose}>
              Book a session
            </a>
            <ul className="menu__social" aria-label="Social media">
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
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
