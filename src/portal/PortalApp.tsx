import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import "./portal.css";
import type { IconName } from "../admin/icons";
import { Avatar } from "../admin/ui";
import { navigate, pathOf, useUrl } from "../lib/router";
import { ask, BASE, DEMO, explain, sign, supabase, useLoad, type Row } from "../lib/supabase";
import { ago } from "../lib/studioTime";
import { safeNext, useSession } from "../lib/useSession";
import { AuthPage } from "./Auth";
import { Book } from "./pages/Book";
import { Bookings } from "./pages/Bookings";
import { Downloads } from "./pages/Downloads";
import { Favourites } from "./pages/Favourites";
import { Galleries } from "./pages/Galleries";
import { Gallery } from "./pages/Gallery";
import { Messages } from "./pages/Messages";
import { Overview } from "./pages/Overview";
import { Profile } from "./pages/Profile";
import { Empty, I, IconButton, PortalContext, usePortal } from "./ui";

interface Item { href: string; label: string; icon: IconName; /** Also on the phone's bottom bar. */ bar?: boolean }
const NAV: Item[] = [
  { href: BASE, label: "Overview", icon: "dashboard", bar: true },
  { href: `${BASE}/bookings`, label: "My bookings", icon: "bookings", bar: true },
  { href: `${BASE}/galleries`, label: "My galleries", icon: "gallery", bar: true },
  { href: `${BASE}/favourites`, label: "Favourites", icon: "heart" },
  { href: `${BASE}/downloads`, label: "Downloads", icon: "download" },
  { href: `${BASE}/messages`, label: "Messages", icon: "inquiries", bar: true },
  { href: `${BASE}/profile`, label: "My profile", icon: "clients" },
];
const AUTH: Record<string, "login" | "register" | "forgot"> = { [`${BASE}/login`]: "login", [`${BASE}/register`]: "register", [`${BASE}/forgot`]: "forgot" };
const isOn = (path: string, href: string) => path === href || (href !== BASE && path.startsWith(`${href}/`));

export default function PortalApp() {
  const session = useSession();
  const url = useUrl();
  const path = pathOf(url);
  const auth = AUTH[path];
  const inside = session.ready && session.role === "client";
  const away = !session.ready ? null : !session.user && !auth ? `${BASE}/login?next=${encodeURIComponent(path + url.search)}` : inside && auth ? safeNext(url.searchParams.get("next")) : null;

  useEffect(() => { if (away) navigate(away, true); }, [away]);
  useEffect(() => {
    const before = document.title;
    const label = auth ? { login: "Sign in", register: "Create an account", forgot: "Reset your password" }[auth] : NAV.filter((n) => isOn(path, n.href)).at(-1)?.label;
    document.title = `${label ?? "Client portal"} | HK Photo Lounge`;
    return () => { document.title = before; };
  }, [path, auth]);

  if (!session.ready || away) return <div className="ptl ptl-splash" role="status"><span className="sr-only">Loading</span></div>;
  if (!session.user) return <div className="ptl"><AuthPage mode={auth} /></div>;
  if (path === `${BASE}/reset`) return <div className="ptl"><AuthPage mode="reset" /></div>;
  if (session.role === "admin") {
    return (
      <div className="ptl ptl-stop">
        <Empty title="This is a photographer account" action={<a className="btn btn--solid" href="/#/admin">Open the studio</a>}>The portal is for clients. Your work is in the studio.</Empty>
      </div>
    );
  }
  if (session.error || !session.role) {
    return (
      <div className="ptl ptl-stop">
        <Empty title="Your account did not load" action={<button type="button" className="btn btn--solid" onClick={() => window.location.reload()}>Try again</button>}>{session.error}</Empty>
      </div>
    );
  }
  return <div className="ptl"><Shell key={session.user.id} user={session.user} path={path} query={url.searchParams} /></div>;
}

function view(path: string, query: URLSearchParams) {
  const gallery = /^\/(?:portal|demo)\/galleries\/([0-9a-f-]{36})$/.exec(path)?.[1];
  if (gallery) return <Gallery key={gallery} id={gallery} />;
  switch (path) {
    case BASE: return <Overview />;
    case `${BASE}/bookings`: return <Bookings openId={query.get("open")} />;
    case `${BASE}/bookings/new`: return <Book asked={query.get("service")} />;
    case `${BASE}/galleries`: return <Galleries />;
    case `${BASE}/favourites`: return <Favourites />;
    case `${BASE}/downloads`: return <Downloads />;
    case `${BASE}/messages`: return <Messages openId={query.get("open")} about={query.get("booking")} />;
    case `${BASE}/profile`: return <Profile />;
    default: return <Empty title="This page does not exist" action={<a className="btn btn--solid" href={BASE}>Go to your overview</a>}>The address may be mistyped, or the page may have moved.</Empty>;
  }
}

function Shell({ user, path, query }: { user: NonNullable<ReturnType<typeof useSession>["user"]>; path: string; query: URLSearchParams }) {
  const [news, setNews] = useState(0);
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "error"; n: number }>();
  const [folded, setFolded] = useState(() => window.matchMedia("(max-width: 1099px)").matches);
  const { data: me, error, reload } = useLoad(async () => {
    const profile = await ask(supabase.from("profiles").select("*").eq("id", user.id).single());
    return { profile, avatar: profile.avatar_path ? (await sign("avatars", [profile.avatar_path]))[profile.avatar_path] : "" };
  }, []);
  const notes = useLoad(() => ask(supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(30)), [news]);

  // Every change the studio makes leaves a notification, so one subscription keeps all pages fresh.
  useEffect(() => {
    const bump = () => setNews((n) => n + 1);
    const channel = supabase.channel("notices")
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, bump).subscribe();
    // Phones drop the connection in the background. Catch up on return.
    const onShow = () => { if (document.visibilityState === "visible") bump(); };
    document.addEventListener("visibilitychange", onShow);
    return () => { supabase.removeChannel(channel); document.removeEventListener("visibilitychange", onShow); };
  }, [user.id]);

  // Opening what a notice is about counts as reading it.
  const here = window.location.pathname + window.location.search;
  const seen = (notes.data ?? []).filter((n) => !n.read_at && n.link === here).map((n) => n.id).join();
  useEffect(() => { if (seen) markRead(seen.split(",")); }, [seen]);

  const tray = useRef<HTMLDivElement>(null);
  // Shown as a popover, and shown again for each notice, so it sits above any open dialog.
  useEffect(() => {
    const el = tray.current;
    if (!el) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (toast) el.showPopover();
  }, [toast]);
  const say = useCallback((text: string, tone: "ok" | "error" = "ok") => setToast({ text, tone, n: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(undefined), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  if (!me) return error ? <div className="ptl-stop"><Empty title="Your account did not load" action={<button type="button" className="btn btn--solid" onClick={reload}>Try again</button>}>{error}</Empty></div> : <div className="ptl-splash" role="status"><span className="sr-only">Loading</span></div>;

  const list = notes.data ?? [];
  const unreadMail = list.some((n) => n.kind === "message" && !n.read_at);
  const link = (n: Item) => {
    const Icon = I[n.icon];
    return (
      <a key={n.href} href={n.href} aria-current={isOn(path, n.href) ? "page" : undefined} title={folded ? n.label : undefined}>
        <Icon size={20} /><span>{n.label}</span>
        {n.href === `${BASE}/messages` && unreadMail && <b className="ptl-dot"><span className="sr-only">, unread</span></b>}
      </a>
    );
  };
  return (
    <PortalContext.Provider value={{ user, profile: me.profile, avatar: me.avatar, notes: list, news, refreshProfile: reload, say }}>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Skip to content</a>
      <div className={`ptl-shell ${folded ? "is-folded" : ""}`}>
        <aside className="ptl-side">
          <a className="ptl-brand" href="/" title="Back to the website">{folded ? "HK" : "HK Photo Lounge"}</a>
          <nav aria-label="Portal">{NAV.map(link)}</nav>
          <button type="button" className="ptl-side__fold" aria-expanded={!folded} onClick={() => setFolded(!folded)}>
            {folded ? <I.chevronRight size={20} /> : <I.chevronLeft size={20} />}<span>{folded ? "Open menu" : "Fold menu"}</span>
          </button>
        </aside>
        <div className="ptl-body">
          {DEMO && (
            <p className="ptl-demo">
              <strong>Demo</strong>
              <span>You are looking around as a sample client. Try anything: nothing is saved or sent.</span>
              <a href={BASE} target="_self">Start over</a>
              <a href="/" target="_self">Leave the demo</a>
            </p>
          )}
          <header className="ptl-top">
            <a className="ptl-brand" href={BASE}>HK Photo Lounge</a>
            {DEMO && <span className="ptl-demo-tag">Demo</span>}
            <Notes />
            <Account />
          </header>
          <main id="main" tabIndex={-1} key={path}>{view(path, query)}</main>
        </div>
        <nav className="ptl-bar" aria-label="Portal">{NAV.filter((n) => n.bar).map((n) => link({ ...n, label: n.label.replace("My ", "").replace(/^./, (c) => c.toUpperCase()) }))}</nav>
      </div>
      <div ref={tray} className="ptl-toasts" role="status" {...{ popover: "manual" }}>
        {toast && <p key={toast.n} className={`is-${toast.tone}`}>{toast.text}<button type="button" className="ptl-icon" aria-label="Dismiss" onClick={() => setToast(undefined)}><I.close size={16} /></button></p>}
      </div>
    </PortalContext.Provider>
  );
}

/** Button and panel. Closes on Escape, on a click elsewhere, and when something inside is chosen. */
function Drop({ label, trigger, children }: { label: string; trigger: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="ptl-drop" ref={box}>
      <button ref={button} type="button" className="ptl-icon" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>{trigger}</button>
      {open && <div className="ptl-drop__panel" onClick={(e) => { if ((e.target as Element).closest("a, [data-close]")) setOpen(false); }}>{children}</div>}
    </div>
  );
}

export async function markRead(ids: string[]) {
  if (ids.length) await ask(supabase.from("notifications").update({ read_at: new Date().toISOString() }).in("id", ids)).catch(explain);
}

export function NoteList({ notes }: { notes: Row<"notifications">[] }) {
  return (
    <ul className="ptl-notes">
      {notes.map((n) => (
        <li key={n.id}>
          <a href={n.link} className={n.read_at ? "" : "is-new"} onClick={() => { if (!n.read_at) markRead([n.id]); }}>
            <strong>{n.title}{!n.read_at && <span className="sr-only"> (new)</span>}</strong>
            {n.body && <span>{n.body}</span>}
            <time dateTime={n.created_at}>{ago(n.created_at)}</time>
          </a>
        </li>
      ))}
    </ul>
  );
}

function Notes() {
  const { notes } = usePortal();
  const fresh = notes.filter((n) => !n.read_at);
  return (
    <Drop label={fresh.length ? `Notifications, ${fresh.length} new` : "Notifications"} trigger={<><I.bell />{fresh.length > 0 && <b className="ptl-dot" />}</>}>
      <div className="ptl-drop__head">
        <h2>Notifications</h2>
        {fresh.length > 0 && <button type="button" className="ptl-link" onClick={() => markRead(fresh.map((n) => n.id))}>Mark all read</button>}
      </div>
      {notes.length ? <NoteList notes={notes} /> : <p className="ptl-quiet">Nothing yet. News about your sessions and photos will show up here.</p>}
    </Drop>
  );
}

function Account() {
  const { profile, avatar } = usePortal();
  return (
    <Drop label="Account" trigger={<Avatar name={profile.full_name || profile.email} src={avatar} />}>
      <div className="ptl-drop__who"><strong>{profile.full_name || "Your account"}</strong><span>{profile.email}</span></div>
      <nav className="ptl-menu" aria-label="Account">
        {NAV.filter((n) => !n.bar).map((n) => { const Icon = I[n.icon]; return <a key={n.href} href={n.href}><Icon />{n.label}</a>; })}
        <a href="/"><I.external />Back to the website</a>
        <SignOut />
      </nav>
    </Drop>
  );
}

export function SignOut() {
  const { say } = usePortal();
  return (
    <button type="button" onClick={async () => {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) say(explain(error), "error");
    }}><I.logout />Sign out</button>
  );
}

export { IconButton };
