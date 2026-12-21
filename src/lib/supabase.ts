import { useCallback, useEffect, useRef, useState, type DependencyList } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isDemo, SUPABASE_KEY, SUPABASE_URL } from "./config";
import type { Database } from "./database.types";

/** The demo at /demo. Fixed when this file first loads, so App.tsx loads the page again to switch. */
export const DEMO = isDemo(window.location);
/** Where the portal's pages live. */
export const BASE = DEMO ? "/demo" : "/portal";

// Import this only from the portal and the studio. The demo is fetched only by those who open it.
export const supabase = DEMO
  ? ((await import("../portal/demo")).demoClient() as unknown as SupabaseClient<Database>)
  : createClient<Database>(SUPABASE_URL!, SUPABASE_KEY!);

export type Row<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];

/** The short words raised by the database functions, as sentences. */
const SAY: Record<string, string> = {
  not_signed_in: "Please sign in again.",
  service_unavailable: "This session cannot be booked right now.",
  slot_taken: "That time has just been taken. Please choose another.",
  location_needed: "Enter where the session will be.",
  bad_participants: "Check the number of people.",
  not_a_client: "Photographer accounts cannot book sessions.",
  too_many_bookings: "You already have the most sessions that can be booked at once. Send a message if you need another.",
  booking_closed: "This booking can no longer be changed.",
  too_late: "It is too close to the session to change it here. Please send a message.",
  not_found: "That is no longer available.",
  selection_locked: "This selection has been submitted, so it can no longer be changed.",
  selection_full: "You have reached the number of photos in your package.",
  selection_empty: "Choose at least one photo first.",
  empty_message: "Write a message first.",
  not_ready: "These photos are not ready to download yet.",
  zip_too_big: "This gallery is too large for one full-size ZIP. Download an album, single photos or the web-size version.",
  bad_image: "This picture could not be read. Try a JPEG or PNG.",
  "Invalid login credentials": "That email and password do not match.",
  "Email not confirmed": "Confirm your email first. The link is in the message we sent you.",
  "Failed to fetch": "Could not reach the studio. Check your connection and try again.",
};

export function explain(e: unknown): string {
  const text = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e);
  if (SAY[text]) return SAY[text];
  if (/rate limit|security purposes/i.test(text)) return "Too many tries. Wait a minute and try again.";
  if (/password/i.test(text)) return text; // Supabase explains what the password is missing
  console.error(e);
  return "Something went wrong. Please try again.";
}

/** Unwraps a Supabase reply: the data, or a thrown error. */
export async function ask<T>(q: PromiseLike<{ data: T; error: unknown }>): Promise<NonNullable<T>> {
  const { data, error } = await q;
  if (error) throw error;
  return data as NonNullable<T>;
}

/** Reads past the 1,000 rows a single reply can hold. */
export async function askAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (;;) {
    const rows = await ask(page(out.length, out.length + 999));
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

export interface Load<T> {
  data: T | undefined;
  error: string;
  reload: () => void;
  /** Change the data on screen before the server answers. */
  set: (fn: (d: T) => T) => void;
}

/** Loads on mount and whenever deps change. Keeps the old data on screen meanwhile and ignores late answers. */
export function useLoad<T>(fn: () => Promise<T>, deps: DependencyList): Load<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const latest = useRef(0);
  const run = useRef(fn);
  run.current = fn;
  const reload = useCallback(() => {
    const turn = ++latest.current;
    run.current().then(
      (d) => { if (turn === latest.current) { setData(d); setError(""); } },
      (e) => { if (turn === latest.current) setError(explain(e)); },
    );
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { reload(); return () => { latest.current++; }; }, deps);
  const set = useCallback((change: (d: T) => T) => setData((d) => (d === undefined ? d : change(d))), []);
  return { data, error, reload, set };
}

/* Private files: links that stop working after an hour, reused for 50 minutes. */
const links = new Map<string, { url: string; until: number }>();

export async function sign(bucket: "previews" | "originals" | "avatars", paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  const all = [...new Set(paths.filter((p): p is string => !!p))];
  const need = all.filter((p) => (links.get(p)?.until ?? 0) < Date.now());
  for (let i = 0; i < need.length; i += 500) {
    const rows = await ask(supabase.storage.from(bucket).createSignedUrls(need.slice(i, i + 500), 3600));
    for (const r of rows) if (r.path && r.signedUrl) links.set(r.path, { url: r.signedUrl, until: Date.now() + 3_000_000 });
  }
  return Object.fromEntries(all.map((p) => [p, links.get(p)?.url ?? ""]));
}
export const forgetLinks = () => links.clear();
