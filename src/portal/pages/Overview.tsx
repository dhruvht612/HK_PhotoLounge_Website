import { plural } from "../../admin/lib/format";
import { photoUrl } from "../../data/photos";
import { SERVICES } from "../../data/services";
import { BASE, supabase, useLoad } from "../../lib/supabase";
import { longDay, timeOf } from "../../lib/studioTime";
import { NoteList } from "../PortalApp";
import { BOOKING_STATUS, Show, Status, usePortal } from "../ui";
import { isAhead, loadBookings } from "./Bookings";
import { GalleryTile, isExpired, loadGalleries } from "./Galleries";

const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };

export function Overview() {
  const { profile, notes, news } = usePortal();
  const load = useLoad(async () => {
    const [bookings, galleries, favs] = await Promise.all([loadBookings(), loadGalleries(), supabase.from("photo_favourites").select("*", { count: "exact", head: true })]);
    if (favs.error) throw favs.error;
    return { bookings, galleries, favourites: favs.count ?? 0 };
  }, [news]);
  const first = profile.full_name.split(" ")[0];
  return (
    <Show from={load}>
      {({ bookings, galleries, favourites }) => {
        const ahead = bookings.filter(isAhead).reverse();
        const next = ahead[0];
        const open = galleries.filter((g) => !isExpired(g));
        const words = next && SERVICES[next.service_id];
        const line = open[0] ? `“${open[0].title}” is open for you.` : next ? `Your next session is on ${longDay(next.starts_at)}.` : "Choose a session and a time, and it is confirmed right away.";
        // Moved sessions are the same session, so they are counted once.
        const booked = bookings.filter((b) => b.status !== "rescheduled").length;
        const figures: [number, string, string][] = [
          [booked, booked === 1 ? "booking" : "bookings", `${BASE}/bookings`], [ahead.length, "upcoming", `${BASE}/bookings`],
          [open.length, open.length === 1 ? "gallery" : "galleries", `${BASE}/galleries`], [favourites, favourites === 1 ? "favourite" : "favourites", `${BASE}/favourites`],
        ];
        return (
          <>
            <header className="ptl-hero">
              <img src={open[0]?.image || photoUrl(words?.bg ?? "misty-morning.jpg")} alt="" />
              <div>
                <h1>{greeting()}{first && `, ${first}`}.</h1>
                <p>{line}</p>
                <p className="ptl-row">
                  {open[0] && <a className="btn btn--solid" href={`${BASE}/galleries/${open[0].id}`}>Open gallery</a>}
                  <a className={`btn ${open[0] ? "btn--ghost" : "btn--solid"}`} href={`${BASE}/bookings/new`}>Book a session</a>
                </p>
              </div>
            </header>
            <ul className="ptl-figures">{figures.map(([n, label, href]) => <li key={label}><a href={href}><b>{n}</b> {label}</a></li>)}</ul>
            <div className="ptl-two">
              <div>
                <section className="ptl-section">
                  <h2>Upcoming session</h2>
                  {next ? (
                    <a className="ptl-next" href={`${BASE}/bookings?open=${next.id}`}>
                      <img src={photoUrl(words?.bg ?? "valley-at-dawn.jpg")} alt="" style={{ objectPosition: words?.bgPosition }} />
                      <dl className="ptl-facts">
                        <div><dt>Session</dt><dd>{next.services.title}</dd></div>
                        <div><dt>Date</dt><dd>{longDay(next.starts_at)}</dd></div>
                        <div><dt>Time</dt><dd>{timeOf(next.starts_at)} to {timeOf(next.ends_at)}</dd></div>
                        <div><dt>Where</dt><dd>{next.location}</dd></div>
                        <div><dt>Status</dt><dd><Status is={next.status} label={BOOKING_STATUS[next.status]} /></dd></div>
                      </dl>
                    </a>
                  ) : <p className="ptl-quiet">Nothing is booked. <a href={`${BASE}/bookings/new`}>Choose a session</a></p>}
                </section>
                <section className="ptl-section">
                  <div className="ptl-section__head"><h2>Recent galleries</h2>{galleries.length > 2 && <a href={`${BASE}/galleries`}>See all {plural(galleries.length, "gallery", "galleries")}</a>}</div>
                  {galleries.length ? <ul className="ptl-tiles">{galleries.slice(0, 2).map((g) => <li key={g.id}><GalleryTile g={g} /></li>)}</ul> : <p className="ptl-quiet">Your photos will appear here after a session.</p>}
                </section>
              </div>
              <aside>
                <section className="ptl-section">
                  <h2>Latest news</h2>
                  {notes.length ? <NoteList notes={notes.slice(0, 5)} /> : <p className="ptl-quiet">Nothing yet.</p>}
                </section>
                <section className="ptl-section">
                  <h2>Need something?</h2>
                  <p className="ptl-quiet"><a href={`${BASE}/messages?open=new`}>Write to Harikishan</a> or <a href={`${BASE}/downloads`}>download your photos</a>.</p>
                </section>
              </aside>
            </div>
          </>
        );
      }}
    </Show>
  );
}
