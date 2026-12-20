import { useState } from "react";
import { addDays } from "../admin/lib/format";
import { ask, supabase, useLoad } from "../lib/supabase";
import { dayOf, plainDay, timeOf } from "../lib/studioTime";
import { I } from "./ui";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Month calendar of days with free times, then the times. The server works out what is free, and checks again on booking. */
export function SlotPicker({ service, moving, value, onChange }: { service: string; moving?: string; value: string; onChange: (at: string) => void }) {
  const today = dayOf(new Date());
  const [month, setMonth] = useState((value ? dayOf(value) : today).slice(0, 7));
  const [day, setDay] = useState(value ? dayOf(value) : "");
  const first = `${month}-01`;
  const nextMonth = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 1)).toISOString().slice(0, 7);
  const { data, error, reload } = useLoad(async () => {
    const slots = await ask(supabase.rpc("open_slots", { p_service: service, p_from: first, p_to: addDays(`${nextMonth}-01`, -1), ...(moving && { p_moving: moving }) }));
    const days: Record<string, string[]> = {};
    for (const at of slots) (days[dayOf(at)] ??= []).push(at);
    return { month, days };
  }, [service, month, moving]);
  const days = data?.month === month ? data.days : undefined;
  const step = (n: number) => {
    setMonth(new Date(Date.UTC(+month.slice(0, 4), +month.slice(5) - 1 + n, 1)).toISOString().slice(0, 7));
    setDay("");
    onChange("");
  };
  const blanks = new Date(`${first}T00:00:00Z`).getUTCDay();
  const count = +addDays(`${nextMonth}-01`, -1).slice(8);
  const title = new Date(`${first}T12:00:00Z`).toLocaleDateString("en-CA", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <div className="ptl-slots">
      <div className="ptl-cal">
        <div className="ptl-cal__bar">
          <h3 aria-live="polite">{title}</h3>
          <button type="button" className="ptl-icon" aria-label="Previous month" disabled={month <= today.slice(0, 7)} onClick={() => step(-1)}><I.chevronLeft /></button>
          <button type="button" className="ptl-icon" aria-label="Next month" onClick={() => step(1)}><I.chevronRight /></button>
        </div>
        <div className="ptl-cal__days" aria-busy={!days}>
          {WEEKDAYS.map((d) => <abbr key={d} title={d}>{d.slice(0, 2)}</abbr>)}
          {Array.from({ length: count }, (_, i) => {
            const d = `${month}-${String(i + 1).padStart(2, "0")}`;
            const free = days?.[d]?.length ?? 0;
            return (
              <button key={d} type="button" style={i ? undefined : { gridColumnStart: blanks + 1 }} disabled={!free} aria-pressed={d === day}
                aria-label={`${plainDay(d, true)}, ${free ? `${free} ${free === 1 ? "time" : "times"} free` : "nothing free"}`} onClick={() => { setDay(d); onChange(""); }}>
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>
      <div className="ptl-times">
        {error ? <p role="alert">{error} <button type="button" className="ptl-link" onClick={reload}>Try again</button></p>
          : !days ? <p role="status">Looking for free times…</p>
          : !Object.keys(days).length ? <p>Nothing is free in {title}. Try the next month.</p>
          : !days[day] ? <p>Choose a day to see its start times.</p> : (
            <>
              <h3>{plainDay(day, true)}</h3>
              <div role="group" aria-label="Start time">
                {days[day].map((at) => <button key={at} type="button" className={`ptl-chip ${at === value ? "is-on" : ""}`} aria-pressed={at === value} onClick={() => onChange(at)}>{timeOf(at)}</button>)}
              </div>
              <p className="ptl-quiet">Times are in Brampton, Ontario.</p>
            </>
          )}
      </div>
    </div>
  );
}
