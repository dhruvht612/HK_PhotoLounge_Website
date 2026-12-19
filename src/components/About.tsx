import { photoById } from "../data/photos";
import { Photo } from "./Photo";

const FACTS: [string, string][] = [
  ["Based in", "Brampton, Ontario"],
  ["Serving", "Greater Toronto Area"],
  ["Experience", "10+ years"],
  ["Focus", "Wildlife, macro, weddings, events, portraits"],
];

export function About() {
  const macaw = photoById("scarlet-macaw");
  const mist = photoById("misty-morning");
  const detail = photoById("intricate-details");
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <div className="wrap about__grid">
        <figure className="about__p1">
          <Photo photo={macaw} ratio={4 / 5} />
          <figcaption className="caption">Scarlet Macaw, wildlife</figcaption>
        </figure>

        <div className="about__text">
          <p className="eyebrow section-kicker">The Photographer</p>
          <h2 id="about-title" className="h-l">
            Beyond the Frame.
            <br />
            Into the Moment.
          </h2>
          <p className="about__lede">
            Harikishan Thakar is a photographer based in Brampton, Ontario, creating work that feels intimate, patient, and
            alive with detail.
          </p>
          <div className="about__cols">
            <div className="about__copy">
              <p className="body-l">
                His lens moves between the very small and the very grand: the delicate structure of a garden detail, the quiet
                power of wildlife, and the emotion carried through family milestones.
              </p>
              <p className="body-l">
                From Indian and Punjabi weddings to newborn sessions, events, and landscapes, every photograph is made to hold a
                story long after the moment has passed.
              </p>
            </div>
            <dl className="about__facts">
              {FACTS.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <figure className="about__p2">
          <Photo photo={mist} ratio={3 / 2} />
          <figcaption className="caption">Misty Morning, landscape</figcaption>
        </figure>

        <figure className="about__p3">
          <Photo photo={detail} ratio={1} />
          <figcaption className="caption">Intricate Details, macro</figcaption>
        </figure>

        <blockquote className="about__quote">
          <p className="t-display">Do not stop the Imagination. It will create endless fun and joy.</p>
          <cite>Harikishan Thakar</cite>
        </blockquote>
      </div>
    </section>
  );
}
