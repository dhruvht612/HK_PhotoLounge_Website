import { photoById } from "../data/photos";
import { SERVICES, type Service } from "../data/services";
import { Photo } from "./Photo";

function ServiceLink({ s }: { s: Service }) {
  return (
    <a className="link-line" href={`/photography/${s.id}`}>
      {s.linkLabel}
    </a>
  );
}

export function Services() {
  const { wildlife, weddings, macro, events, newborn, landscape } = SERVICES;
  return (
    <section className="services" aria-label="Sessions">
      <div className="wrap">
        <div className="services__grid">
          <article className="plate plate--wildlife">
            <div className="plate__media">
              <Photo photo={photoById("eagle-in-flight")} ratio={16 / 9} />
            </div>
            <h2 className="title-m">{wildlife.title}</h2>
            <p>{wildlife.blurb}</p>
            <ServiceLink s={wildlife} />
          </article>

          <article className="plate plate--weddings">
            <div className="plate__media">
              <span className="tag">Signature</span>
              <Photo photo={photoById("traditional-splendor")} ratio={3 / 4} />
            </div>
            <h2 className="title-m">{weddings.title}</h2>
            <p>{weddings.blurb}</p>
            <ServiceLink s={weddings} />
          </article>

          <article className="plate plate--macro">
            <div className="plate__media">
              <Photo photo={photoById("intricate-details")} ratio={1} className="is-circle" />
            </div>
            <h2 className="title-m">{macro.title}</h2>
            <p>{macro.blurb}</p>
            <ServiceLink s={macro} />
          </article>

          <article className="plate plate--events">
            <div className="plate__media">
              <Photo photo={photoById("grand-celebration")} ratio={4 / 5} />
            </div>
            <h2 className="title-m">{events.title}</h2>
            <p>{events.blurb}</p>
            <ServiceLink s={events} />
          </article>

          <article className="plate plate--newborn">
            <div className="plate__media">
              <Photo photo={{ title: "Newborn & Baby Shower", category: "Portrait session", file: "newborn.jpg", ratio: 3 / 2 }} ratio={4 / 5} className="is-arch" />
            </div>
            <h2 className="title-m">{newborn.title}</h2>
            <p>{newborn.blurb}</p>
            <ServiceLink s={newborn} />
          </article>

          <article className="plate plate--landscape">
            <div className="plate__media">
              <Photo photo={photoById("misty-morning")} ratio={2.5} className="is-letterbox" />
            </div>
            <h2 className="title-m">{landscape.title}</h2>
            <p>{landscape.blurb}</p>
            <ServiceLink s={landscape} />
          </article>
        </div>
      </div>
    </section>
  );
}
