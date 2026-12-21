/**
 * The portal's demo: stands in for the Supabase client, so the real pages run on sample data without a backend.
 * It answers only the calls the portal makes, and keeps everything in memory, so a reload starts over.
 * The rules are short versions of supabase/migrations/20261219000002_functions.sql.
 */
import type { User } from "@supabase/supabase-js";
import { addDays } from "../admin/lib/format";
import { photoUrl } from "../data/photos";
import { SERVICES } from "../data/services";
import type { Row } from "../lib/supabase";
import { dayOf, fromField, longDay, timeOf } from "../lib/studioTime";

type Any = Record<string, any>;
const no = (code: string): never => { throw new Error(code); };
const isMonday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay() === 1; // the demo studio is closed on Mondays
const HOUR = 36e5;

export function demoClient() {
  let made = 0;
  const uid = () => `00000000-0000-4000-8000-${String(++made).padStart(12, "0")}`;
  const now = () => new Date().toISOString();
  const today = dayOf(new Date());
  /** A moment some days from today, never on a Monday. */
  const at = (days: number, time = "10:00") => {
    const day = addDays(today, days);
    return fromField(`${isMonday(day) ? addDays(day, 1) : day}T${time}`);
  };
  const later = (from: string, mins: number) => new Date(Date.parse(from) + mins * 6e4).toISOString();

  /* ---------- Sample data ---------- */

  const me = uid();
  const rules: Row<"booking_settings"> = {
    id: true, timezone: "America/Toronto", slot_minutes: 60, buffer_minutes: 30, min_notice_hours: 48, max_days_ahead: 180, change_notice_hours: 48, max_open_bookings: 3,
  };
  const profile: Row<"profiles"> = {
    id: me, full_name: "Maya Singh", email: "maya.singh@example.com", phone: "+1 (647) 555-0175", avatar_path: null,
    email_bookings: true, email_galleries: true, email_messages: true, created_at: at(-120),
  };
  const service = (id: string, duration_minutes: number, max_participants: number | null, position: number): Row<"services"> =>
    ({ id, title: SERVICES[id].title, duration_minutes, max_participants, selection_limit: null, position, active: true });
  const services = [
    service("wildlife", 180, null, 1), service("weddings", 480, 1000, 2), service("macro", 120, null, 3),
    service("events", 240, 500, 4), service("newborn", 180, 100, 5), service("landscape", 180, null, 6),
  ];

  const booking = (service_id: string, starts_at: string, rest: Partial<Row<"bookings">>): Row<"bookings"> => ({
    id: uid(), client_id: me, service_id, starts_at, ends_at: later(starts_at, services.find((s) => s.id === service_id)!.duration_minutes), busy: null,
    status: "confirmed", participants: null, location: "", requests: "", contact_phone: profile.phone, rescheduled_from: null, created_at: now(), updated_at: now(), ...rest,
  });
  const next = booking("newborn", at(12), { location: "At home, Brampton", participants: 8, requests: "The baby will be about two weeks old. Soft, natural light if possible." });
  const wedding = booking("weddings", at(-24, "09:00"), { status: "completed", location: "Banquet hall, Brampton", participants: 250 });
  const walk = booking("wildlife", at(-70, "09:00"), { status: "completed", location: "Conservation area, Caledon" });
  const valley = booking("landscape", at(-100, "09:00"), { status: "completed", location: "Forks of the Credit" });

  const gallery = (b: Row<"bookings">, published: number, rest: Partial<Row<"galleries">> & { title: string }): Row<"galleries"> => ({
    id: uid(), client_id: me, booking_id: b.id, service_id: b.service_id, description: "", shoot_date: dayOf(b.starts_at), status: "published", published_at: at(published),
    expires_on: addDays(today, 60), select_by: null, selection_limit: null, cover_photo_id: null, created_at: at(published), ...rest,
  });
  const galleries = [
    gallery(wedding, -3, { title: "The wedding", description: "Pick the photos you would like edited and printed. Your package includes three.", selection_limit: 3, select_by: addDays(today, 9) }),
    gallery(walk, -52, { title: "Into the wild", description: "Birds, a patient fox, and the small things along the path." }),
    gallery(valley, -88, { title: "Morning in the valley" }),
  ];
  const albums: Row<"albums">[] = [["The ceremony", "Henna, gold and red."], ["The reception", ""]].map(([title, description], position) =>
    ({ id: uid(), gallery_id: galleries[0].id, title, description, cover_photo_id: null, position }));
  const photo = (g: number, file: string, file_name: string, width: number, height: number, bytes: number, album?: number): Row<"photos"> => ({
    id: uid(), gallery_id: galleries[g].id, album_id: album === undefined ? null : albums[album].id, file_name, width, height, bytes,
    thumb_path: file, preview_path: file, original_path: file, meta: { taken: `${galleries[g].shoot_date}T17:00:00Z` }, position: made,
    approved_at: g ? galleries[g].published_at : null, created_at: galleries[g].published_at!,
  });
  const photos = [
    photo(0, "celebration-of-love.jpg", "wedding-014.jpg", 1400, 1750, 310112, 0),
    photo(0, "traditional-splendor.jpg", "wedding-021.jpg", 1400, 2100, 458631, 0),
    photo(0, "henna-and-bangles.jpg", "wedding-037.jpg", 1600, 1067, 187187, 0),
    photo(0, "grand-celebration.jpg", "wedding-112.jpg", 1600, 1067, 413254, 1),
    photo(1, "scarlet-macaw.jpg", "wild-003.jpg", 1400, 2100, 291260),
    photo(1, "eagle-in-flight.jpg", "wild-011.jpg", 1600, 2133, 175186),
    photo(1, "wildlife-portrait.jpg", "wild-019.jpg", 1400, 2049, 467771),
    photo(1, "natures-gems.jpg", "wild-024.jpg", 1600, 1067, 209249),
    photo(1, "intricate-details.jpg", "wild-030.jpg", 1600, 1200, 248054),
    photo(2, "misty-morning.jpg", "valley-001.jpg", 2000, 1192, 404233),
    photo(2, "valley-at-dawn.jpg", "valley-006.jpg", 1600, 1068, 269141),
  ];
  for (const g of galleries) g.cover_photo_id = photos.find((p) => p.gallery_id === g.id)!.id;
  galleries[0].cover_photo_id = photos[2].id; // wide, so the overview does not crop anyone's head

  const selection = (g: Row<"galleries">, status: string): Row<"photo_selections"> =>
    ({ id: uid(), gallery_id: g.id, client_id: me, status, note: "", submitted_at: null, submissions: [], updated_at: now() });
  const picks = selection(galleries[0], "draft");
  const edited = selection(galleries[1], "completed");
  const item = (s: Row<"photo_selections">, p: Row<"photos">, comment = ""): Row<"selection_items"> => ({ selection_id: s.id, photo_id: p.id, comment, created_at: now() });

  const talk = (subject: string, booking_id: string | null): Row<"conversations"> => ({
    id: uid(), client_id: me, booking_id, subject, last_message: "", last_message_at: now(), last_from_admin: false, client_read_at: at(-1), admin_read_at: now(), created_at: now(),
  });
  const talks = [talk("What to bring for the newborn session", next.id), talk("Wedding timeline", wedding.id)];
  const messages: Row<"messages">[] = [];
  const say = (c: Row<"conversations">, from_admin: boolean, body: string, created_at = now()) => {
    messages.push({ id: uid(), conversation_id: c.id, sender_id: from_admin ? null : me, from_admin, body, created_at });
    Object.assign(c, { last_message: body.slice(0, 140), last_message_at: created_at, last_from_admin: from_admin });
  };
  say(talks[1], false, "The ceremony now starts at 10:30. Does that still work?", at(-30, "14:10"));
  say(talks[1], true, "Yes, that works. I will be there from 9 for the preparations.", at(-30, "15:02"));
  talks[1].client_read_at = now();
  say(talks[0], false, "Is there anything we should have ready before you arrive?", at(-4, "11:20"));
  say(talks[0], true, "A warm room, a plain blanket and a feed just before I arrive. I will bring the wraps and props.", later(now(), -35));
  talks[0].client_read_at = at(-4, "11:20");

  const notifications: Row<"notifications">[] = [];
  const notify = (kind: string, title: string, body: string, link: string, created_at = now(), read = false) =>
    notifications.push({ id: uid(), user_id: me, kind, title, body, link, created_at, read_at: read ? created_at : null, emailed_at: null });
  const when = (b: Row<"bookings">) => `${services.find((s) => s.id === b.service_id)!.title}, ${longDay(b.starts_at)} at ${timeOf(b.starts_at)}`;
  notify("downloads", "Photos ready to download", galleries[1].title, `/demo/downloads?gallery=${galleries[1].id}`, at(-40), true);
  notify("booking", "Booking confirmed", when(next), `/demo/bookings?open=${next.id}`, at(-6), true);
  notify("gallery", "Your gallery is ready", galleries[0].title, `/demo/galleries/${galleries[0].id}`, at(-3));
  notify("message", "New message from HK Photo Lounge", talks[0].last_message, `/demo/messages?open=${talks[0].id}`, talks[0].last_message_at);

  const db = {
    user_roles: [{ user_id: me, role: "client" }], profiles: [profile], services, booking_settings: [rules], bookings: [next, wedding, walk, valley],
    galleries, albums, photos, photo_selections: [picks, edited],
    selection_items: [item(picks, photos[0], "Could you soften the light on the left?"), item(edited, photos[4]), item(edited, photos[6])],
    photo_favourites: [photos[1], photos[4], photos[6]].map((p): Row<"photo_favourites"> => ({ client_id: me, photo_id: p.id, created_at: p.created_at })),
    conversations: talks, messages, notifications,
    download_logs: [{ id: uid(), client_id: me, gallery_id: galleries[1].id, photo_id: photos[4].id, name: photos[4].file_name, version: "full", photos: 1, created_at: at(-38) }] as Row<"download_logs">[],
  };
  const find = <T extends { id: unknown }>(rows: T[], id: unknown): T => rows.find((r) => r.id === id) ?? no("not_found");
  const titleOf = (id: string | null) => ({ title: services.find((s) => s.id === id)?.title ?? "" });

  /** The related rows the pages ask for in select(). Always added, so select() itself can be ignored. */
  const related: Record<string, (r: Any) => Any> = {
    bookings: (b) => ({ services: titleOf(b.service_id) }),
    galleries: (g) => ({
      services: titleOf(g.service_id), photos: [{ count: photos.filter((p) => p.gallery_id === g.id).length }],
      cover: photos.find((p) => p.id === g.cover_photo_id) ?? null, photo_selections: db.photo_selections.find((s) => s.gallery_id === g.id) ?? null,
    }),
    photo_selections: (s) => ({ selection_items: db.selection_items.filter((i) => i.selection_id === s.id) }),
    photo_favourites: (f) => ({ photos: find(photos, f.photo_id) }),
    conversations: (c) => {
      const b = db.bookings.find((x) => x.id === c.booking_id);
      return { bookings: b ? { ...b, services: titleOf(b.service_id) } : null };
    },
  };

  /* ---------- Live updates ---------- */

  const listeners = new Set<{ channel: object; table: string; fn: () => void }>();
  const changed = (table: string) => setTimeout(() => listeners.forEach((l) => { if (l.table === table) l.fn(); }));
  const tell = (...n: Parameters<typeof notify>) => { notify(...n); changed("notifications"); };

  /* ---------- Reading and writing tables ---------- */

  function from(table: keyof typeof db) {
    const tests: ((r: Any) => boolean)[] = [];
    const sorts: { key: string; up: boolean }[] = [];
    let cut: [number, number] = [0, Infinity];
    let one: "" | "single" | "maybe" = "";
    let write: ((rows: Any[], hit: Any[]) => void) | undefined;
    const run = () => {
      const rows = db[table] as Any[];
      const hit = rows.filter((r) => tests.every((t) => t(r)));
      if (write) {
        write(rows, hit);
        changed(table);
        return { data: null, error: null, count: null };
      }
      hit.sort((a, b) => {
        for (const { key, up } of sorts) if (a[key] !== b[key]) return a[key] < b[key] === up ? -1 : 1;
        return 0;
      });
      const data = structuredClone(hit.slice(...cut).map((r) => ({ ...r, ...related[table]?.(r) })));
      if (one === "single" && !data.length) return { data: null, error: new Error("not_found"), count: null };
      return { data: one ? data[0] ?? null : data, error: null, count: hit.length };
    };
    const q = {
      select: () => q,
      eq: (k: string, v: unknown) => { tests.push((r) => r[k] === v); return q; },
      in: (k: string, v: unknown[]) => { tests.push((r) => v.includes(r[k])); return q; },
      not: (k: string, _is: string, v: unknown) => { tests.push((r) => r[k] !== v); return q; },
      order: (key: string, o?: { ascending?: boolean }) => { sorts.push({ key, up: o?.ascending !== false }); return q; },
      limit: (n: number) => { cut = [0, n]; return q; },
      range: (a: number, b: number) => { cut = [a, b + 1]; return q; },
      single: () => { one = "single"; return q; },
      maybeSingle: () => { one = "maybe"; return q; },
      update: (v: Any) => { write = (_, hit) => hit.forEach((r) => Object.assign(r, v)); return q; },
      delete: () => { write = (rows, hit) => rows.splice(0, rows.length, ...rows.filter((r) => !hit.includes(r))); return q; },
      insert: (v: Any) => { write = (rows) => rows.push({ client_id: me, created_at: now(), ...v }); return q; },
      then: (ok?: (r: ReturnType<typeof run>) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve().then(run).then(ok, bad),
    };
    return q;
  }

  /* ---------- The database functions ---------- */

  const openSlots = ({ p_service, p_from, p_to, p_moving }: Any): string[] => {
    const mins = (services.find((s) => s.id === p_service) ?? no("service_unavailable")).duration_minutes;
    const gap = rules.buffer_minutes * 6e4;
    const busy = db.bookings.filter((b) => b.status === "confirmed" && b.id !== p_moving);
    const out: string[] = [];
    for (let day: string = p_from; day <= p_to; day = addDays(day, 1)) {
      if (isMonday(day)) continue;
      for (let hour = 9; hour * 60 + mins <= 18 * 60; hour++) {
        const t = fromField(`${day}T${String(hour).padStart(2, "0")}:00`);
        const start = Date.parse(t);
        if (start < Date.now() + rules.min_notice_hours * HOUR || start >= Date.now() + rules.max_days_ahead * 24 * HOUR) continue;
        if (!busy.some((b) => Date.parse(b.starts_at) < start + mins * 6e4 + gap && Date.parse(b.ends_at) + gap > start)) out.push(t);
      }
    }
    return out;
  };
  const place = (service_id: string, starts_at: string, rest: Partial<Row<"bookings">>, p_moving?: string) => {
    const day = dayOf(starts_at);
    if (!openSlots({ p_service: service_id, p_from: day, p_to: day, p_moving }).includes(starts_at)) no("slot_taken");
    const b = booking(service_id, starts_at, rest);
    db.bookings.push(b);
    return b;
  };
  const changeable = (id: string) => {
    const b = find(db.bookings, id);
    if (b.status !== "confirmed") no("booking_closed");
    if (Date.parse(b.starts_at) < Date.now() + rules.change_notice_hours * HOUR) no("too_late");
    return b;
  };
  const draft = (galleryId: string) => {
    let s = db.photo_selections.find((x) => x.gallery_id === galleryId);
    if (!s) db.photo_selections.push(s = selection(find(galleries, galleryId), "draft"));
    if (s.status !== "draft") no("selection_locked");
    return s;
  };
  const picked = (s: Row<"photo_selections">) => db.selection_items.filter((i) => i.selection_id === s.id);

  const REPLY = "This is an automatic reply in the demo. In the real portal, Harikishan answers here.";
  const write = (c: Row<"conversations">, body: string) => {
    if (!body.trim()) no("empty_message");
    say(c, false, body.trim());
    c.client_read_at = c.last_message_at;
    changed("messages");
    if (messages.some((m) => m.conversation_id === c.id && m.body === REPLY)) return;
    setTimeout(() => {
      say(c, true, REPLY);
      changed("messages");
      tell("message", "New message from HK Photo Lounge", REPLY, `/demo/messages?open=${c.id}`);
    }, 1500);
  };

  const functions: Record<string, (a: Any) => unknown> = {
    open_slots: openSlots,
    book_session: (a) => {
      if (db.bookings.filter((b) => b.status === "confirmed" && Date.parse(b.starts_at) > Date.now()).length >= rules.max_open_bookings) no("too_many_bookings");
      const b = place(a.p_service, a.p_starts_at, { location: a.p_location.trim(), requests: a.p_requests.trim(), contact_phone: a.p_phone.trim(), participants: a.p_participants ?? null });
      tell("booking", "Booking confirmed", when(b), `/demo/bookings?open=${b.id}`);
      return b.id;
    },
    cancel_booking: (a) => {
      const b = changeable(a.p_id);
      b.status = "cancelled";
      tell("booking", "Booking cancelled", when(b), `/demo/bookings?open=${b.id}`);
    },
    reschedule_booking: (a) => {
      const old = changeable(a.p_id);
      const { location, requests, contact_phone, participants } = old;
      const b = place(old.service_id, a.p_starts_at, { location, requests, contact_phone, participants, rescheduled_from: old.id }, old.id);
      old.status = "rescheduled";
      for (const r of [...galleries, ...talks]) if (r.booking_id === old.id) r.booking_id = b.id;
      tell("booking", "Session moved", when(b), `/demo/bookings?open=${b.id}`);
      return b.id;
    },
    set_selected: (a) => {
      const p = find(photos, a.p_photo);
      const g = find(galleries, p.gallery_id);
      const s = draft(g.id);
      if (a.p_on && g.selection_limit && picked(s).filter((i) => i.photo_id !== p.id).length >= g.selection_limit) no("selection_full");
      db.selection_items = db.selection_items.filter((i) => i.selection_id !== s.id || i.photo_id !== p.id);
      if (a.p_on) db.selection_items.push(item(s, p));
    },
    set_selection_comment: (a) => {
      const s = draft(find(photos, a.p_photo).gallery_id);
      (picked(s).find((i) => i.photo_id === a.p_photo) ?? no("not_found")).comment = a.p_comment.trim();
    },
    submit_selection: (a) => {
      const s = draft(a.p_gallery);
      if (!picked(s).length) no("selection_empty");
      Object.assign(s, { status: "submitted", note: a.p_note.trim(), submitted_at: now() });
    },
    start_conversation: (a) => {
      const c = talk(a.p_subject.trim(), a.p_booking ?? null);
      write(c, a.p_body);
      talks.push(c);
      return c.id;
    },
    send_message: (a) => write(find(talks, a.p_conversation), a.p_body),
    read_conversation: (a) => {
      find(talks, a.p_conversation).client_read_at = now();
      const fresh = notifications.filter((n) => n.kind === "message" && !n.read_at && n.link.endsWith(a.p_conversation));
      for (const n of fresh) n.read_at = now();
      if (fresh.length) changed("notifications");
    },
    request_download: (a) => {
      const p = find(photos, a.p_photo);
      if (!p.approved_at) no("not_ready");
      db.download_logs.push({ id: uid(), client_id: me, gallery_id: p.gallery_id, photo_id: p.id, name: p.file_name, version: a.p_version, photos: 1, created_at: now() });
      return [{ bucket: "previews", path: p.preview_path, name: a.p_version === "full" ? p.file_name : p.file_name.replace(/\.[^.]+$/, "-web.jpg") }];
    },
    request_zip: async (a) => {
      const g = find(galleries, a.p_gallery);
      const shots = photos.filter((p) => p.gallery_id === g.id && p.approved_at && (!a.p_album || p.album_id === a.p_album));
      if (!shots.length) no("not_ready");
      const name = (p: (typeof photos)[number]) => (a.p_version === "full" ? p.file_name : p.file_name.replace(/\.[^.]+$/, "-web.jpg"));
      const packed = await zip(shots.map((p) => ({ name: name(p), url: urlOf(p.preview_path) })));
      db.download_logs.push({ id: uid(), client_id: me, gallery_id: g.id, photo_id: null, name: `${g.title}.zip`, version: a.p_version, photos: shots.length, created_at: now() });
      return URL.createObjectURL(packed);
    },
  };

  /* ---------- Files and the account ---------- */

  const uploads = new Map<string, string>();
  const urlOf = (path: string) => uploads.get(path) ?? new URL(photoUrl(path), window.location.href).href;
  const bucket = {
    createSignedUrls: async (paths: string[]) => ({ data: paths.map((path) => ({ path, signedUrl: urlOf(path), error: null })), error: null }),
    // A download gets a copy in the browser: the host's own file name would beat the one asked for.
    createSignedUrl: async (path: string, _: number, o?: { download?: string }) => ({
      data: { signedUrl: o?.download ? URL.createObjectURL(await (await fetch(urlOf(path))).blob()) : urlOf(path) },
      error: null,
    }),
    upload: async (path: string, file: Blob) => { uploads.set(path, URL.createObjectURL(file)); return { data: { path }, error: null }; },
    remove: async () => ({ data: [], error: null }),
  };

  const session = { user: { id: me, email: profile.email, identities: [{ provider: "email" }] } as unknown as User };
  type OnAuth = (event: string, s: typeof session | null) => void;
  const watching = new Set<OnAuth>();
  let current: typeof session | null = session; // the demo opens signed in
  const become = (event: string, s: typeof current) => { current = s; watching.forEach((fn) => fn(event, s)); };
  const enter = async () => { become("SIGNED_IN", session); return { data: { session }, error: null }; };
  const fine = async () => ({ data: {}, error: null });

  return {
    from,
    rpc: async (name: string, args: Any) => {
      try { return { data: (await functions[name](args)) ?? null, error: null }; } catch (error) { return { data: null, error }; }
    },
    storage: { from: () => bucket },
    channel: () => {
      const channel = {
        on: (_: string, what: { table: string }, fn: () => void) => { listeners.add({ channel, table: what.table, fn }); return channel; },
        subscribe: () => channel,
      };
      return channel;
    },
    removeChannel: (channel: object) => listeners.forEach((l) => { if (l.channel === channel) listeners.delete(l); }),
    auth: {
      onAuthStateChange: (fn: OnAuth) => {
        watching.add(fn);
        queueMicrotask(() => { if (watching.has(fn)) fn("INITIAL_SESSION", current); });
        return { data: { subscription: { unsubscribe: () => watching.delete(fn) } } };
      },
      signInWithPassword: enter,
      signUp: enter,
      signOut: async () => { become("SIGNED_OUT", null); return { error: null }; },
      resend: fine, resetPasswordForEmail: fine, updateUser: fine,
    },
  };
}

/** A ZIP that keeps the photos as they are: JPEGs gain nothing from compressing. */
async function zip(files: { name: string; url: string }[]): Promise<Blob> {
  const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const block = (size: number, fill: (v: DataView) => void) => { const b = new Uint8Array(size); fill(new DataView(b.buffer)); return b; };
  const body: Uint8Array[] = [], index: Uint8Array[] = [];
  let at = 0;
  for (const f of files) {
    const res = await fetch(f.url);
    if (!res.ok) throw new Error(`Could not read ${f.name}`);
    const data = new Uint8Array(await res.arrayBuffer());
    const name = new TextEncoder().encode(f.name);
    const crc = crc32(data);
    // Both headers share these fields: version 2.0, UTF-8 name, stored, 1 January 1980, sizes and name length.
    const shared = (v: DataView, o: number) => {
      v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 8, 0x21, true);
      v.setUint32(o + 10, crc, true); v.setUint32(o + 14, data.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, name.length, true);
    };
    body.push(block(30, (v) => { v.setUint32(0, 0x04034b50, true); shared(v, 4); }), name, data);
    index.push(block(46, (v) => { v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); shared(v, 6); v.setUint32(42, at, true); }), name);
    at += 30 + name.length + data.length;
  }
  const size = index.reduce((n, b) => n + b.length, 0);
  const end = block(22, (v) => { v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); });
  return new Blob([...body, ...index, end] as BlobPart[], { type: "application/zip" });
}
