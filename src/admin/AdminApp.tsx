import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './admin.css';
import { FormHost } from './forms';
import { I, type IconName } from './icons';
import { fmtDate, invoiceNo } from './lib/format';
import { go, href, parseRoute, type Route } from './lib/router';
import { Analytics } from './pages/Analytics';
import { Bookings } from './pages/Bookings';
import { ClientProfile, Clients } from './pages/Clients';
import { Content } from './pages/Content';
import { Dashboard } from './pages/Dashboard';
import { Galleries, GalleryDetail } from './pages/Galleries';
import { Inquiries } from './pages/Inquiries';
import { InvoiceDetail, Orders } from './pages/Orders';
import { Selections } from './pages/Selections';
import { SettingsPage } from './pages/Settings';
import { AdminProvider, useAdmin } from './store';
import { Avatar, Button, matches, Menu, Modal, Popover } from './ui';

interface NavItem { page: Route['page']; label: string; icon: IconName; also?: Route['page'] }
const OVERVIEW: NavItem[] = [
  { page: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { page: 'analytics', label: 'Analytics', icon: 'analytics' },
];
const STUDIO: NavItem[] = [
  { page: 'bookings', label: 'Bookings', icon: 'bookings' },
  { page: 'inquiries', label: 'Inquiries', icon: 'inquiries' },
  { page: 'clients', label: 'Clients', icon: 'clients', also: 'client' },
  { page: 'galleries', label: 'Galleries', icon: 'gallery', also: 'gallery' },
  { page: 'selections', label: 'Selections', icon: 'selections' },
  { page: 'orders', label: 'Orders', icon: 'orders', also: 'invoice' },
];
const SITE_NAV: NavItem[] = [
  { page: 'content', label: 'Website', icon: 'content' },
  { page: 'settings', label: 'Settings', icon: 'settings' },
];
const NAV = [...OVERVIEW, ...STUDIO, ...SITE_NAV];

function useRoute(): Route {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return parseRoute(hash);
}

export default function AdminApp() {
  return (
    <AdminProvider>
      <Shell />
    </AdminProvider>
  );
}

function Shell() {
  const route = useRoute();
  const [nav, setNav] = useState(false);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  // A record opened inside a list page (a booking, an inquiry, a settings tab) is not a page change.
  const place = route.page === 'client' || route.page === 'gallery' || route.page === 'invoice' ? `${route.page}/${route.id}` : route.page;
  const label = NAV.find((n) => n.page === route.page || n.also === route.page)!.label;

  // Must run before the layout effect below, which replaces the title.
  useLayoutEffect(() => {
    const before = document.title;
    return () => { document.title = before; };
  }, []);

  useLayoutEffect(() => {
    document.title = `${label} | HK Photo Lounge studio`;
    if (first.current) {
      first.current = false;
      return;
    }
    // Start each page at the top with focus on it, as a full page load would.
    window.scrollTo({ top: 0, behavior: 'instant' });
    main.current?.focus({ preventScroll: true });
  }, [place, label]);

  return (
    <div className="adm">
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Skip to content</a>
      <aside className="adm-side"><SideNav route={route} /></aside>
      {nav && (
        <Modal title="Menu" onClose={() => setNav(false)} size="small">
          <div className="adm-side is-drawer"><SideNav route={route} onGo={() => setNav(false)} /></div>
        </Modal>
      )}
      <div className="adm-main">
        <TopBar onMenu={() => setNav(true)} />
        <main ref={main} tabIndex={-1} className="adm-page"><Page route={route} /></main>
      </div>
      <FormHost />
      <ConfirmDialog />
      <Toasts />
    </div>
  );
}

function Page({ route }: { route: Route }) {
  switch (route.page) {
    case 'dashboard': return <Dashboard />;
    case 'clients': return <Clients />;
    case 'client': return <ClientProfile key={route.id} id={route.id} />;
    case 'galleries': return <Galleries />;
    case 'gallery': return <GalleryDetail key={route.id} id={route.id} />;
    case 'bookings': return <Bookings openId={route.id} />;
    case 'selections': return <Selections openId={route.id} />;
    case 'orders': return <Orders />;
    case 'invoice': return <InvoiceDetail key={route.id} id={route.id} />;
    case 'inquiries': return <Inquiries openId={route.id} />;
    case 'content': return <Content />;
    case 'analytics': return <Analytics />;
    case 'settings': return <SettingsPage tab={route.tab} />;
  }
}

function SideNav({ route, onGo }: { route: Route; onGo?: () => void }) {
  const { db } = useAdmin();
  const counts: Partial<Record<Route['page'], [n: number, what: string]>> = {
    inquiries: [db.inquiries.filter((q) => q.status === 'New').length, 'new'],
    selections: [db.selections.filter((s) => s.status === 'Submitted').length, 'to review'],
    orders: [db.invoices.filter((i) => i.status === 'Overdue').length, 'overdue'],
  };
  const link = (n: NavItem) => {
    const Icon = I[n.icon];
    const on = route.page === n.page || route.page === n.also;
    const [count, what] = counts[n.page] ?? [0, ''];
    return (
      <a key={n.page} href={href(n.page)} className={on ? 'is-active' : ''} aria-current={on ? 'page' : undefined} onClick={onGo}>
        <Icon />
        {n.label}
        {count > 0 && <span className="adm-side__n">{count}<span className="sr-only"> {what}</span></span>}
      </a>
    );
  };
  return (
    <>
      <a className="adm-brand" href={href('dashboard')} onClick={onGo}><span className="adm-brand__mark"><I.camera size={20} /></span>HK Photo Lounge</a>
      <nav aria-label="Studio">
        <p className="adm-side__label">Overview</p>
        {OVERVIEW.map(link)}
        <details open>
          <summary className="adm-side__label">Studio<I.chevronDown size={14} /></summary>
          {STUDIO.map(link)}
        </details>
        <div className="adm-side__end">{SITE_NAV.map(link)}</div>
      </nav>
      <div className="adm-side__foot">
        <Avatar name={db.settings.ownerName} />
        <p><strong>{db.settings.ownerName}</strong><span className="adm-pill" title="Changes reset when you refresh">Demo, resets on refresh</span></p>
        <a className="adm-icon" href="/" aria-label="View website" title="View website"><I.external size={16} /></a>
      </div>
    </>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { db, update, patch, openForm } = useAdmin();
  const unread = db.notifications.filter((n) => !n.read).length;
  return (
    <header className="adm-top">
      <button type="button" className="adm-icon adm-top__menu" aria-label="Open menu" onClick={onMenu}><I.menu /></button>
      <GlobalSearch />
      <div className="adm-top__right">
        <Menu
          label="Create new"
          className="adm-btn adm-btn--solid adm-top__new"
          trigger={<><I.plus size={16} /><span>New</span></>}
          items={[
            { label: 'Booking', icon: 'bookings', onSelect: () => openForm({ type: 'booking' }) },
            { label: 'Client', icon: 'clients', onSelect: () => openForm({ type: 'client' }) },
            { label: 'Gallery', icon: 'gallery', onSelect: () => openForm({ type: 'gallery' }) },
            { label: 'Invoice', icon: 'orders', onSelect: () => openForm({ type: 'invoice' }) },
            { label: 'Inquiry', icon: 'inquiries', onSelect: () => openForm({ type: 'inquiry' }) },
          ]}
        />
        <Popover
          label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          className="adm-icon"
          panelClass="adm-notes"
          trigger={<><I.bell />{unread > 0 && <span className="adm-dot" />}</>}
        >
          {(close) => (
            <>
              <div className="adm-notes__head">
                <h2 className="title-s">Notifications</h2>
                {unread > 0 && <Button kind="text" onClick={() => update((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) }))}>Mark all read</Button>}
              </div>
              <ul>
                {db.notifications.map((n) => (
                  <li key={n.id}>
                    <a href={href(n.path)} className={n.read ? '' : 'is-unread'} onClick={() => { patch('notifications', n.id, { read: true }); close(); }}>
                      <strong>{n.title}{!n.read && <span className="sr-only"> (unread)</span>}</strong>
                      <span>{n.text}</span>
                      <small>{n.time}</small>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Popover>
      </div>
    </header>
  );
}

interface Hit { key: string; icon: IconName; title: string; meta: string; path: string }

function GlobalSearch() {
  const { db } = useAdmin();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const query = q.trim();
  const clientName = (cid: string) => db.clients.find((c) => c.id === cid)?.name ?? '';
  const hits: Hit[] = !query ? [] : [
    ...db.clients.filter((c) => matches(query, c.name, c.email, c.phone)).map((c): Hit => ({ key: c.id, icon: 'clients', title: c.name, meta: 'Client', path: `clients/${c.id}` })),
    ...db.galleries.filter((g) => matches(query, g.title, clientName(g.clientId), g.category)).map((g): Hit => ({ key: g.id, icon: 'gallery', title: g.title, meta: 'Gallery', path: `galleries/${g.id}` })),
    ...db.bookings.filter((b) => matches(query, b.clientName, b.service, b.location)).map((b): Hit => ({ key: b.id, icon: 'bookings', title: `${b.clientName}, ${fmtDate(b.date)}`, meta: 'Booking', path: `bookings/${b.id}` })),
    ...db.invoices.filter((i) => matches(query, i.orderId, invoiceNo(i.orderId), i.description, clientName(i.clientId))).map((i): Hit => ({ key: i.id, icon: 'orders', title: `${invoiceNo(i.orderId)}, ${i.description}`, meta: 'Invoice', path: `orders/${i.id}` })),
    ...db.inquiries.filter((x) => matches(query, x.name, x.email, x.service)).map((x): Hit => ({ key: x.id, icon: 'inquiries', title: x.name, meta: 'Inquiry', path: `inquiries/${x.id}` })),
  ];
  const shown = hits.slice(0, 8);
  const reset = () => { setQ(''); setOpen(false); };
  return (
    <div
      ref={box}
      className="adm-find"
      onBlur={(e) => { if (!box.current?.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => { if (e.key === 'Escape') reset(); }}
    >
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (shown[0]) { go(shown[0].path); reset(); } }}>
        <span className="adm-search">
          <I.search size={16} />
          <input type="search" aria-label="Search the studio" placeholder="Search clients, galleries, invoices" value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} />
        </span>
      </form>
      {open && query && (
        <div className="adm-find__panel">
          {shown.length ? (
            <ul>
              {shown.map((h) => {
                const Icon = I[h.icon];
                return <li key={h.key}><a href={href(h.path)} onClick={reset}><Icon size={16} /><span>{h.title}</span><small>{h.meta}</small></a></li>;
              })}
            </ul>
          ) : <p>No matches for “{query}”.</p>}
          <p className="sr-only" role="status">{hits.length} results</p>
        </div>
      )}
    </div>
  );
}

export function ConfirmDialog() {
  const { confirming, confirm } = useAdmin();
  if (!confirming) return null;
  return (
    <Modal title={confirming.title} onClose={() => confirm(null)} size="small">
      <div className="adm-confirm">{confirming.body}</div>
      <div className="adm-modal__foot">
        <Button onClick={() => confirm(null)}>Cancel</Button>
        <Button kind="danger" onClick={() => { confirm(null); confirming.onConfirm(); }}>{confirming.action}</Button>
      </div>
    </Modal>
  );
}

export function Toasts() {
  const { toasts, dismiss } = useAdmin();
  const ref = useRef<HTMLDivElement>(null);
  // Re-showing the popover lifts it above any dialog opened since, so errors raised inside a dialog stay visible.
  useEffect(() => {
    const el = ref.current!;
    if (el.matches(':popover-open')) el.hidePopover();
    if (toasts.length) el.showPopover();
  }, [toasts]);
  return (
    <div ref={ref} className="adm-toasts" role="status" aria-live="polite" {...{ popover: 'manual' }}>
      {toasts.map((t) => (
        <div key={t.id} className={`adm-toast is-${t.tone}`}>
          {t.tone === 'ok' ? <I.check size={16} /> : <I.info size={16} />}
          <span>{t.text}</span>
          <button type="button" className="adm-icon" aria-label="Dismiss" onClick={() => dismiss(t.id)}><I.close size={16} /></button>
        </div>
      ))}
    </div>
  );
}
