import { useState } from "react";
import { BookPanel, Panel } from "../components/Backdrop";
import { Gallery } from "../components/Gallery";
import { Hero } from "../components/Hero";
import { Testimonials } from "../components/Testimonials";
import { PHOTOS, photoById, photoUrl } from "../data/photos";
import { SERVICES } from "../data/services";
import { useMediaQuery } from "../hooks/useMediaQuery";

const SELECTED = ["celebration-of-love", "eagle-in-flight", "birthday-candles"].map(photoById);

/** The six sessions as a list. Pointing at one brings up its photograph behind the list. */
function Sessions() {
  const [over, setOver] = useState<string | null>(null);
  const canHover = useMediaQuery("(hover: hover)");
  const all = Object.values(SERVICES);
  return (
    <Panel
      className="panel--sessions"
      label="sessions-title"
      bg={
        <>
          <img src={photoUrl("bg-photography.webp")} alt="" loading="lazy" />
          {canHover &&
            all.map((s) => (
              <img
                key={s.id}
                src={photoUrl(s.bg)}
                alt=""
                loading="lazy"
                className={`panel__swap ${over === s.id ? "is-on" : ""}`}
                style={{ objectPosition: s.bgPosition }}
              />
            ))}
        </>
      }
    >
      <h2 id="sessions-title" className="h-l">
        Six ways of seeing.
      </h2>
      <ul onMouseLeave={() => setOver(null)} onBlur={() => setOver(null)}>
        {all.map((s) => (
          <li key={s.id}>
            <a href={`/photography/${s.id}`} onMouseEnter={() => setOver(s.id)} onFocus={() => setOver(s.id)}>
              {s.title}
            </a>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function Home() {
  return (
    <>
      <Hero />
      <Panel bg="bg-about.webp" className="panel--about" label="home-about">
        <h2 id="home-about" className="h-l">
          Beyond the Frame.
          <br />
          Into the Moment.
        </h2>
        <p className="body-l">
          Harikishan Thakar is a photographer based in Brampton, Ontario, creating work that feels intimate, patient, and alive
          with detail.
        </p>
        <a className="link-line" href="/about">
          About Harikishan
        </a>
      </Panel>
      <Sessions />
      <Panel bg="bg-portfolio.webp" className="panel--work" label="home-work">
        <header>
          <h2 id="home-work" className="h-l">
            Selected work
          </h2>
          <a className="link-line" href="/portfolio">
            See all {PHOTOS.length} photographs
          </a>
        </header>
        <Gallery items={SELECTED} />
      </Panel>
      <Testimonials />
      <BookPanel />
    </>
  );
}
