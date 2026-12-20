/** Sessions happen in Brampton, so every date and time is shown in that zone, wherever the reader is. Same as booking_settings.timezone. */
export const ZONE = "America/Toronto";

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, ...o });
const DAY = fmt({ year: "numeric", month: "2-digit", day: "2-digit" });
const LONG = fmt({ weekday: "long", month: "long", day: "numeric", year: "numeric" });
const SHORT = fmt({ month: "short", day: "numeric", year: "numeric" });
const TIME = fmt({ hour: "numeric", minute: "2-digit", hour12: true });
const CLOCK = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** "2026-12-19" in Brampton. */
export const dayOf = (at: string | Date) => DAY.format(new Date(at));
export const longDay = (at: string | Date) => LONG.format(new Date(at));
export const shortDay = (at: string | Date) => SHORT.format(new Date(at));
export const timeOf = (at: string | Date) => TIME.format(new Date(at)).replace(/\./g, "").toUpperCase();
/** For a datetime-local field: "2026-12-19T14:30". */
export const toField = (at: string | Date) => `${dayOf(at)}T${CLOCK.format(new Date(at))}`;

/** A plain date such as "2026-12-19", which has no zone. */
export const plainDay = (day: string, long = false) => (long ? LONG : SHORT).format(new Date(`${day}T17:00:00Z`));

/** The moment a Brampton wall-clock time ("2026-12-19T14:30") happens, with daylight saving taken into account. */
export function fromField(local: string): string {
  const wanted = Date.parse(`${local}:00Z`);
  let at = wanted;
  for (let i = 0; i < 2; i++) at += wanted - Date.parse(`${toField(new Date(at))}:00Z`);
  return new Date(at).toISOString();
}

/** "5 minutes ago" for today, then the date. */
export function ago(at: string): string {
  const mins = Math.round((Date.now() - Date.parse(at)) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  if (dayOf(at) === dayOf(new Date())) return timeOf(at);
  return shortDay(at);
}
