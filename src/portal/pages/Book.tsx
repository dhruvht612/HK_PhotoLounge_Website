import { useEffect, useRef, useState } from "react";
import { checkPhone, Field, useForm } from "../../admin/ui";
import { photoUrl } from "../../data/photos";
import { SERVICES } from "../../data/services";
import { BASE, ask, explain, supabase, useLoad, type Row } from "../../lib/supabase";
import { longDay, timeOf } from "../../lib/studioTime";
import { Problem, useSend } from "../Auth";
import { SlotPicker } from "../SlotPicker";
import { Head, I, Show, usePortal } from "../ui";

export const hours = (mins: number) => (mins % 60 ? `${Math.floor(mins / 60) ? `${Math.floor(mins / 60)} h ` : ""}${mins % 60} min` : `${mins / 60} ${mins === 60 ? "hour" : "hours"}`);
const STEPS = ["Session", "Date and time", "Details", "Review"];

/** `asked` is the service in /portal/bookings/new?service=weddings. */
export function Book({ asked }: { asked: string | null }) {
  const services = useLoad(() => ask(supabase.from("services").select("*").eq("active", true).order("position")), []);
  return (
    <>
      <Head title="Book a session" back={{ href: `${BASE}/bookings`, label: "My bookings" }} />
      <Show from={services}>{(list) => <Steps list={list} asked={list.find((s) => s.id === asked)} />}</Show>
    </>
  );
}

function Steps({ list, asked }: { list: Row<"services">[]; asked?: Row<"services"> }) {
  const { profile, say } = usePortal();
  const [service, setService] = useState(asked);
  const [at, setAt] = useState("");
  const [step, setStep] = useState(asked ? 1 : 0);
  const [done, setDone] = useState("");
  const { busy, error, send, setError } = useSend();
  const top = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const f = useForm({ people: "", location: "", requests: "", phone: profile.phone }, (v) => ({
    people: service?.max_participants && !(/^\d+$/.test(v.people) && +v.people >= 1 && +v.people <= service.max_participants) ? `Enter a number from 1 to ${service.max_participants}.` : undefined,
    location: v.location.trim() ? undefined : "Enter where the session will be.",
    phone: checkPhone(v.phone),
  }));
  useEffect(() => {
    if (moved.current) top.current?.focus();
    moved.current = true;
  }, [step, done]);
  const go = (n: number) => { setError(""); setStep(n); };

  const confirm = () => send(async () => {
    try {
      setDone(await ask(supabase.rpc("book_session", {
        p_service: service!.id, p_starts_at: at, p_location: f.values.location, p_requests: f.values.requests, p_phone: f.values.phone,
        ...(service!.max_participants && { p_participants: +f.values.people }),
      })));
    } catch (e) {
      if ((e as Error).message !== "slot_taken") throw e;
      // Back to the calendar, which now shows what is really free.
      setAt("");
      setStep(1);
      say(explain(e), "error");
    }
  });

  if (done && service) {
    return (
      <section className="ptl-done">
        <span className="ptl-done__tick"><I.check size={28} /></span>
        <h2 ref={top} tabIndex={-1}>Your session is booked</h2>
        <p>{service.title} on {longDay(at)} at {timeOf(at)}. Harikishan has been told, and you can change it from your bookings.</p>
        <div className="ptl-row"><a className="btn btn--solid" href={`${BASE}/bookings?open=${done}`}>See the booking</a><a className="btn btn--ghost" href={BASE}>Go to overview</a></div>
      </section>
    );
  }
  return (
    <div className="ptl-book">
      <ol className="ptl-steps">
        {STEPS.map((s, i) => <li key={s} aria-current={i === step ? "step" : undefined} className={i < step ? "is-done" : ""}>{i < step ? <button type="button" onClick={() => go(i)}>{s}</button> : s}</li>)}
      </ol>
      <h2 ref={top} tabIndex={-1}>{["What would you like photographed?", `When should we meet for ${service?.title ?? "it"}?`, "Tell me about the session", "Check the details"][step]}</h2>

      {step === 0 && (
        <ul className="ptl-services">
          {list.map((s) => {
            const words = SERVICES[s.id];
            return (
              <li key={s.id}>
                <button type="button" onClick={() => { if (s.id !== service?.id) setAt(""); setService(s); go(1); }}>
                  {words && <img src={photoUrl(words.bg)} alt="" loading="lazy" style={{ objectPosition: words.bgPosition }} />}
                  <strong>{s.title}</strong>
                  <span>{words?.intro}</span>
                  <small>{hours(s.duration_minutes)}</small>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {step === 1 && service && (
        <>
          <SlotPicker service={service.id} value={at} onChange={setAt} />
          <div className="ptl-row"><button type="button" className="btn btn--solid" disabled={!at} onClick={() => go(2)}>Continue</button></div>
        </>
      )}

      {step === 2 && service && (
        <form className="ptl-form" noValidate onSubmit={f.submit(() => go(3))}>
          <p className="ptl-quiet">{SERVICES[service.id]?.send}</p>
          <Field label="Where" error={f.errors.location} hint="An address, a park or a venue.">{(p) => <input {...p} maxLength={200} value={f.values.location} onChange={(e) => f.set("location", e.target.value)} />}</Field>
          <div className="field-row">
            {service.max_participants && <Field label="Number of people" error={f.errors.people}>{(p) => <input {...p} inputMode="numeric" value={f.values.people} onChange={(e) => f.set("people", e.target.value)} />}</Field>}
            <Field label="Phone on the day (optional)" error={f.errors.phone}>{(p) => <input {...p} type="tel" autoComplete="tel" value={f.values.phone} onChange={(e) => f.set("phone", e.target.value)} />}</Field>
          </div>
          <Field label="Anything special (optional)">{(p) => <textarea {...p} rows={4} maxLength={2000} value={f.values.requests} onChange={(e) => f.set("requests", e.target.value)} />}</Field>
          <div><button className="btn btn--solid">Review booking</button></div>
        </form>
      )}

      {step === 3 && service && (
        <>
          <dl className="ptl-facts">
            <div><dt>Session</dt><dd>{service.title}, {hours(service.duration_minutes)}</dd></div>
            <div><dt>When</dt><dd>{longDay(at)}, {timeOf(at)}</dd></div>
            <div><dt>Where</dt><dd>{f.values.location}</dd></div>
            {service.max_participants && <div><dt>People</dt><dd>{f.values.people}</dd></div>}
            <div><dt>Contact</dt><dd>{[profile.full_name, profile.email, f.values.phone].filter(Boolean).join(", ")}</dd></div>
            {f.values.requests.trim() && <div><dt>Requests</dt><dd>{f.values.requests}</dd></div>}
          </dl>
          <Problem>{error}</Problem>
          <div className="ptl-row"><button type="button" className="btn btn--solid" disabled={busy} onClick={confirm}>{busy ? "Booking…" : "Confirm booking"}</button><button type="button" className="btn btn--ghost" onClick={() => go(2)}>Change details</button></div>
        </>
      )}
    </div>
  );
}
