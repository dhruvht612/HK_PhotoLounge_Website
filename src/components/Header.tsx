import { NAV, isUnder } from "../data/site";
import { useScrolled } from "../hooks/useScrolled";

interface Props {
  path: string;
  menuOpen: boolean;
  onMenu: () => void;
}

export function Header({ path, menuOpen, onMenu }: Props) {
  const scrolled = useScrolled();
  return (
    <header className={`header ${scrolled ? "is-scrolled" : ""}`}>
      <a className="header__brand" href="/" aria-label="HK Photo Lounge, home">
        <span className="header__name">HK Photo Lounge</span>
        <span className="header__descriptor">Photography by Harikishan Thakar</span>
      </a>
      <nav className="header__nav" aria-label="Primary">
        {NAV.map((s) => (
          <a
            key={s.href}
            href={s.href}
            className={isUnder(path, s.href) ? "is-active" : undefined}
            aria-current={isUnder(path, s.href) ? "page" : undefined}
          >
            {s.label}
          </a>
        ))}
      </nav>
      <a className="btn btn--ghost header__cta" href="/contact">
        Book a session
      </a>
      <button
        type="button"
        className="header__menu"
        aria-expanded={menuOpen}
        aria-controls="mobile-menu"
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        onClick={onMenu}
      >
        <span className="header__menu-label">Menu</span>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M2 6h16M2 14h16" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </button>
    </header>
  );
}
