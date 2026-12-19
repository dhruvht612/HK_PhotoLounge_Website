import type { MouseEvent } from "react";
import { photoById, type Filter } from "../data/photos";
import { SERVICES, type Service } from "../data/services";
import type { SessionType } from "../data/site";
import { Photo } from "./Photo";

interface Props {
  onPortfolio: (f: Filter) => void;
  onAsk: (s: SessionType) => void;
}

function ServiceLink({ s, onPortfolio, onAsk }: { s: Service } & Props) {
  const handle = (e: MouseEvent) => {
    e.preventDefault();
    if (s.filter) onPortfolio(s.filter);
    else onAsk(s.title);
  };
  return (
    <a className="link-line" href={s.filter ? "#portfolio" : "#contact"} onClick={handle}>
      {s.linkLabel}
    </a>
  );
}

export function Services({ onPortfolio, onAsk }: Props) {
  const p = { onPortfolio, onAsk };
  const { wildlife, weddings, macro, events, newborn, landscape } = SERVICES;
  return (
    <section id="services" className="services" aria-labelledby="services-title">
      <div className="wrap">
        <header className="services__head">
          <div className="services__intro">
            <p className="eyebrow section-kicker">Photography Services</p>
            <h2 id="services-title" className="h-l">
              Six ways
              <br />
              of seeing.
            </h2>
          </div>
          <p className="body-l services__note">
            From quiet details to once-in-a-lifetime celebrations, each session is photographed with care across Brampton and the
            Greater Toronto Area.
          </p>
        </header>

        <div className="services__grid">
          <article className="plate plate--wildlife">
            <div className="plate__media">
              <Photo photo={photoById("eagle-in-flight")} ratio={16 / 9} />
            </div>
            <p className="plate__index">01</p>
            <h3 className="title-m">{wildlife.title}</h3>
            <p>{wildlife.blurb}</p>
            <ServiceLink s={wildlife} {...p} />
          </article>

          <article className="plate plate--weddings">
            <div className="plate__media">
              <span className="tag">Signature</span>
              <Photo photo={photoById("traditional-splendor")} ratio={3 / 4} />
            </div>
            <p className="plate__index">02</p>
            <h3 className="title-m">{weddings.title}</h3>
            <p>{weddings.blurb}</p>
            <ServiceLink s={weddings} {...p} />
          </article>

          <article className="plate plate--macro">
            <div className="plate__media">
              <Photo photo={photoById("intricate-details")} ratio={1} className="is-circle" />
            </div>
            <p className="plate__index">03</p>
            <h3 className="title-m">{macro.title}</h3>
            <p>{macro.blurb}</p>
            <ServiceLink s={macro} {...p} />
          </article>

          <article className="plate plate--events">
            <div className="plate__media">
              <Photo photo={photoById("grand-celebration")} ratio={4 / 5} />
            </div>
            <p className="plate__index">04</p>
            <h3 className="title-m">{events.title}</h3>
            <p>{events.blurb}</p>
            <ServiceLink s={events} {...p} />
          </article>

          <article className="plate plate--newborn">
            <div className="plate__media">
              <Photo photo={{ title: "Newborn & Baby Shower", category: "Portrait session", file: "newborn.jpg", ratio: 3 / 2 }} ratio={4 / 5} className="is-arch" />
            </div>
            <p className="plate__index">05</p>
            <h3 className="title-m">{newborn.title}</h3>
            <p>{newborn.blurb}</p>
            <ServiceLink s={newborn} {...p} />
          </article>

          <article className="plate plate--landscape">
            <div className="plate__media">
              <Photo photo={photoById("misty-morning")} ratio={2.5} className="is-letterbox" />
            </div>
            <p className="plate__index">06</p>
            <h3 className="title-m">{landscape.title}</h3>
            <p>{landscape.blurb}</p>
            <ServiceLink s={landscape} {...p} />
          </article>
        </div>
      </div>
    </section>
  );
}
