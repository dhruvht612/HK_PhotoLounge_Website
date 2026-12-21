import { useState } from "react";
import { photoUrl } from "../../data/photos";
import { SERVICES } from "../../data/services";
import { navigate } from "../../lib/router";
import { BASE, ask, supabase, useLoad, type Row } from "../../lib/supabase";
import { longDay, shortDay, timeOf } from "../../lib/studioTime";
import { Problem, useSend } from "../Auth";
import { SlotPicker } from "../SlotPicker";
import { BOOKING_STATUS, Dialog, Empty, Head, Show, Status, usePortal } from "../ui";

export type Booking = Row<"bookings"> & { services: { title: string } };
export const loadBookings = () => ask(supabase.from("bookings").select("*, services(title)").order("starts_at", { ascending: false })) as Promise<Booking[]>;
export const isAhead = (b: Booking) => b.status === "confirmed" && Date.parse(b.ends_at) > Date.now();

export function Bookings({ openId }: { openId: string | null }) {
  const { news } = usePortal();
  const load = useLoad(async () => ({ list: await loadBookings(), rules: await ask(supabase.from("booking_settings").select("change_notice_hours").single()) }), [news]);
  return (
    <>
      <Head title="My bookings"><a className="btn btn--solid" href={`${BASE}/bookings/new`}>Book a session</a></Head>
      <Show from={load}>
        {({ list, rules }) => {
          const ahead = list.filter(isAhead).reverse();
          const rest = list.filter((b) => !isAhead(b));
          const open = list.find((b) => b.id === openId);
          return (
            <>
              {ahead.length ? (
                <ul className="ptl-sessions">
                  {ahead.map((b) => (
                    <li key={b.id}>
                      <a href={`${BASE}/bookings?open=${b.id}`}>
                        <img src={photoUrl(SERVICES[b.service_id]?.bg ?? "valley-at-dawn.jpg")} alt="" style={{ objectPosition: SERVICES[b.service_id]?.bgPosition }} />
                        <span><strong>{b.services.title}</strong>{longDay(b.starts_at)}, {timeOf(b.starts_at)}<small>{b.location}</small></span>
                        <Status is={b.status} label={BOOKING_STATUS[b.status]} />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : <Empty title={rest.length ? "Nothing booked ahead" : "Nothing booked yet"} action={<a className="btn btn--solid" href={`${BASE}/bookings/new`}>Choose a session</a>}>Pick a session and a time, and it is confirmed right away.</Empty>}
              {rest.length > 0 && (
                <section className="ptl-section">
                  <h2>History</h2>
                  <ul className="ptl-rows">
                    {rest.map((b) => (
                      <li key={b.id}><a href={`${BASE}/bookings?open=${b.id}`}><span><strong>{b.services.title}</strong><small>{shortDay(b.starts_at)}, {timeOf(b.starts_at)}</small></span><Status is={b.status} label={BOOKING_STATUS[b.status]} /></a></li>
                    ))}
                  </ul>
                </section>
              )}
              {open && <Detail key={open.id} b={open} noticeHours={rules.change_notice_hours} next={list.find((x) => x.rescheduled_from === open.id)} changed={load.reload} />}
            </>
          );
        }}
      </Show>
    </>
  );
}

function Detail({ b, noticeHours, next, changed }: { b: Booking; noticeHours: number; next?: Booking; changed: () => void }) {
  const { say } = usePortal();
  const [mode, setMode] = useState<"see" | "move" | "cancel">("see");
  const [at, setAt] = useState("");
  const { busy, error, send } = useSend();
  const close = () => navigate(`${BASE}/bookings`, true);
  const canChange = b.status === "confirmed" && Date.parse(b.starts_at) - Date.now() > noticeHours * 36e5;
  const notice = noticeHours % 24 ? `${noticeHours} hours` : `${noticeHours / 24} ${noticeHours === 24 ? "day" : "days"}`;
  return (
    <Dialog title={mode === "move" ? "Choose a new time" : mode === "cancel" ? "Cancel this session?" : b.services.title} onClose={close} className={mode === "move" ? "is-wide" : ""}>
      {mode === "see" && (
        <>
          <dl className="ptl-facts">
            <div><dt>Status</dt><dd><Status is={b.status} label={BOOKING_STATUS[b.status]} /></dd></div>
            <div><dt>When</dt><dd>{longDay(b.starts_at)}<br />{timeOf(b.starts_at)} to {timeOf(b.ends_at)}</dd></div>
            <div><dt>Where</dt><dd>{b.location}</dd></div>
            {b.participants && <div><dt>People</dt><dd>{b.participants}</dd></div>}
            {b.contact_phone && <div><dt>Phone</dt><dd>{b.contact_phone}</dd></div>}
            {b.requests && <div><dt>Requests</dt><dd>{b.requests}</dd></div>}
            {next && <div><dt>Moved to</dt><dd><a href={`${BASE}/bookings?open=${next.id}`}>{longDay(next.starts_at)}</a></dd></div>}
          </dl>
          {b.status === "confirmed" && !canChange && <p className="ptl-quiet">Sessions can be moved or cancelled here until {notice} before they start. Send a message if something comes up.</p>}
          <div className="ptl-row">
            {canChange && <button type="button" className="btn btn--solid" onClick={() => setMode("move")}>Move session</button>}
            <a className="btn btn--ghost" href={`${BASE}/messages?booking=${b.id}`}>Ask about it</a>
            {canChange && <button type="button" className="ptl-link is-danger" onClick={() => setMode("cancel")}>Cancel session</button>}
          </div>
        </>
      )}
      {mode === "move" && (
        <>
          <SlotPicker service={b.service_id} moving={b.id} value={at} onChange={setAt} />
          <Problem>{error}</Problem>
          <div className="ptl-row">
            <button type="button" className="btn btn--solid" disabled={!at || busy} onClick={() => send(async () => {
              const id = await ask(supabase.rpc("reschedule_booking", { p_id: b.id, p_starts_at: at }));
              say(`Moved to ${longDay(at)}.`);
              changed();
              navigate(`${BASE}/bookings?open=${id}`, true);
            })}>{busy ? "Moving…" : "Move to this time"}</button>
            <button type="button" className="btn btn--ghost" onClick={() => setMode("see")}>Keep the old time</button>
          </div>
        </>
      )}
      {mode === "cancel" && (
        <>
          <p>{b.services.title} on {longDay(b.starts_at)}. The time will be offered to others, so it may not be free if you change your mind.</p>
          <Problem>{error}</Problem>
          <div className="ptl-row">
            <button type="button" className="btn btn--solid" disabled={busy} onClick={() => send(async () => { await ask(supabase.rpc("cancel_booking", { p_id: b.id })); say("Your session is cancelled."); changed(); close(); })}>{busy ? "Cancelling…" : "Cancel session"}</button>
            <button type="button" className="btn btn--ghost" onClick={() => setMode("see")}>Keep it</button>
          </div>
        </>
      )}
    </Dialog>
  );
}
