import { Page } from "../components/Backdrop";
import { Gallery } from "../components/Gallery";
import { Photo } from "../components/Photo";
import { PHOTOS } from "../data/photos";
import { SERVICES, type Service } from "../data/services";

export function ServicePage({ s }: { s: Service }) {
  const photos = PHOTOS.filter((p) => p.category === s.filter);
  return (
    <Page bg={s.bg} bgPosition={s.bgPosition} title={s.title} lede={s.blurb}>
      <section className="service" aria-label={s.title}>
        <div className="wrap">
          <div className="service__intro">
            <p className="t-display">{s.intro}</p>
            <div>
              <h2>What to send me</h2>
              <p className="body-l">{s.send}</p>
              <a className="btn btn--solid" href={`/contact?session=${s.id}`}>
                Ask about a session
              </a>
            </div>
          </div>

          {photos.length ? (
            <Gallery items={photos} />
          ) : (
            <Photo className="service__photo" photo={{ title: s.title, file: s.bg, ratio: 3 / 2 }} />
          )}

          <nav className="service__more" aria-label="Other sessions">
            <h2>Other sessions</h2>
            <ul>
              {Object.values(SERVICES)
                .filter((o) => o !== s)
                .map((o) => (
                  <li key={o.id}>
                    <a href={`/photography/${o.id}`}>{o.title}</a>
                  </li>
                ))}
            </ul>
          </nav>
        </div>
      </section>
    </Page>
  );
}
