import type { ReactNode } from "react";
import { photoUrl } from "../data/photos";

interface PageProps {
  /** File in /public/photos. */
  bg: string;
  bgPosition?: string;
  title?: string;
  lede?: string;
  children?: ReactNode;
}

/** A page over one photograph, which holds still and darkens as the content scrolls over it. */
export function Page({ bg, bgPosition, title, lede, children }: PageProps) {
  return (
    <div className="page">
      <div className="page__bg">
        <img src={photoUrl(bg)} alt="" style={{ objectPosition: bgPosition }} />
      </div>
      {title && (
        <header className="page__head wrap">
          <h1 className="h-l">{title}</h1>
          {lede && <p>{lede}</p>}
        </header>
      )}
      {children}
    </div>
  );
}

interface PanelProps {
  /** File in /public/photos, or the pictures themselves. */
  bg: ReactNode;
  className: string;
  /** id of the panel's heading. */
  label: string;
  children: ReactNode;
}

/** One section over its own photograph. */
export function Panel({ bg, className, label, children }: PanelProps) {
  return (
    <section className={`panel ${className}`} aria-labelledby={label}>
      <div className="panel__bg">{typeof bg === "string" ? <img src={photoUrl(bg)} alt="" loading="lazy" /> : bg}</div>
      <div className="wrap">{children}</div>
    </section>
  );
}

/** Closes most pages. */
export function BookPanel() {
  return (
    <Panel bg="bg-contact.webp" className="panel--book" label="book-title">
      <h2 id="book-title" className="h-l">
        Let's Create Something Timeless.
      </h2>
      <p className="body-l">Tell me about the moment you want to preserve.</p>
      <a className="btn btn--solid" href="/contact">
        Book a session
      </a>
    </Panel>
  );
}
