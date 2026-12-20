import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import '../admin.css';
import './live.css';
import type { User } from '@supabase/supabase-js';
import AdminApp, { ConfirmDialog, Toasts } from '../AdminApp';
import { I, type IconName } from '../icons';
import { href } from '../lib/router';
import { AdminProvider, useAdmin } from '../store';
import { Avatar, Button, checkEmail, Empty, Field, Modal, PageHead, Popover, Section, Stat, useForm } from '../ui';
import { useUrl } from '../../lib/router';
import { ago, longDay, timeOf } from '../../lib/studioTime';
import { ask, explain, supabase, useLoad } from '../../lib/supabase';
import { useSession } from '../../lib/useSession';
import { Bookings } from './Bookings';
import { ClientPage, Clients } from './Clients';
import { Galleries } from './Galleries';
import { GalleryPage } from './Gallery';
import { Messages } from './Messages';
import { Schedule } from './Schedule';
import { Selections } from './Selections';
import { LiveContext, nameOf, Show, useLive, type Person } from './shared';

const NAV: { page: string; label: string; icon: IconName }[] = [
  { page: 'dashboard', label: 'Today', icon: 'dashboard' },
  { page: 'bookings', label: 'Bookings', icon: 'bookings' },
  { page: 'messages', label: 'Messages', icon: 'inquiries' },
  { page: 'galleries', label: 'Galleries', icon: 'gallery' },
  { page: 'selections', label: 'Selections', icon: 'selections' },
  { page: 'clients', label: 'Clients', icon: 'clients' },
  { page: 'schedule', label: 'Schedule', icon: 'clock' },
];

/** The photographer's side of the client portal, on real data. The database refuses everyone else, whatever this shows. */
export default function Studio() {
  const session = useSession();
  const [demo, setDemo] = useState(false);
  if (demo) return <AdminApp />;
  if (!session.ready) return <div className="adm adm-gate" role="status">Opening the studio…</div>;
  if (!session.user) return <Login onDemo={() => setDemo(true)} />;
  if (session.role !== 'admin') {
    return (
      <div className="adm adm-gate">
        <Empty icon="info" title={session.error ? 'Your account did not load' : 'This account cannot open the studio'} action={
          <span className="live-row">
            {!session.error && <a className="adm-btn adm-btn--solid" href="/portal">Go to your portal</a>}
            <Button onClick={() => supabase.auth.signOut({ scope: 'local' })}>Sign out</Button>
          </span>
        }>{session.error || 'It is a client account. Sign out to use the photographer account.'}</Empty>
      </div>
    );
  }
  return <AdminProvider><Shell key={session.user.id} user={session.user} /></AdminProvider>;
}

function Login({ onDemo }: { onDemo: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const f = useForm({ email: '', password: '' }, (v) => ({ email: checkEmail(v.email), password: v.password ? undefined : 'Enter your password.' }));
  return (
    <div className="adm adm-gate">
      <main id="main">
        <form className="adm-card adm-gate__form" noValidate onSubmit={f.submit(async (v) => {
          setBusy(true);
          setError('');
          const { error } = await supabase.auth.signInWithPassword({ email: v.email.trim(), password: v.password });
          if (error) setError(explain(error));
          setBusy(false);
        })}>
          <h1 className="adm-h1">Studio sign in</h1>
          <p className="adm-lede">For the photographer. Clients use the <a className="adm-link" href="/portal">client portal</a>.</p>
          {error && <p className="field__error" role="alert">{error}</p>}
          <Field label="Email" error={f.errors.email}>{(p) => <input {...p} type="email" autoComplete="email" value={f.values.email} onChange={(e) => f.set('email', e.target.value)} />}</Field>
          <Field label="Password" error={f.errors.password}>{(p) => <input {...p} type="password" autoComplete="current-password" value={f.values.password} onChange={(e) => f.set('password', e.target.value)} />}</Field>
          <Button type="submit" kind="solid" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
          <p className="live-row"><a className="adm-link" href="/portal/forgot">Forgot your password?</a><button type="button" className="adm-link" onClick={onDemo}>Look around the demo</button></p>
        </form>
      </main>
    </div>
  );
}

function Shell({ user }: { user: User }) {
  const { hash } = useUrl();
  const [page = 'dashboard', id] = hash.replace(/^#\/admin\/?/, '').split('/').filter(Boolean);
  const [menu, setMenu] = useState(false);
  const [news, setNews] = useState(0);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  const notes = useLoad(() => ask(supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(40)), [news]);
  const label = NAV.find((n) => n.page === page)?.label ?? 'Studio';
  // A booking or a message opened inside its list is not a page change.
  const place = page === 'galleries' || page === 'clients' ? `${page}/${id ?? ''}` : page;

  useEffect(() => {
    const bump = () => setNews((n) => n + 1);
    const channel = supabase.channel('studio')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, bump).subscribe();
    const onShow = () => { if (document.visibilityState === 'visible') bump(); };
    document.addEventListener('visibilitychange', onShow);
    return () => { supabase.removeChannel(channel); document.removeEventListener('visibilitychange', onShow); };
  }, [user.id]);

  useLayoutEffect(() => {
    const before = document.title;
    document.title = `${label} | HK Photo Lounge studio`;
    return () => { document.title = before; };
  }, [label]);
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    window.scrollTo({ top: 0, behavior: 'instant' });
    main.current?.focus({ preventScroll: true });
  }, [place]);

  // Opening what a notice is about counts as reading it.
  const seen = (notes.data ?? []).filter((n) => !n.read_at && n.link === hash).map((n) => n.id).join();
  useEffect(() => { if (seen) markRead(seen.split(',')); }, [seen]);

  const unread = (kind: string) => (notes.data ?? []).filter((n) => n.kind === kind && !n.read_at).length;
  const side = (onGo?: () => void) => (
    <>
      <a className="adm-brand" href={href('dashboard')} onClick={onGo}><span className="adm-brand__mark"><I.camera size={20} /></span>HK Photo Lounge</a>
      <nav aria-label="Studio">
        {NAV.map((n) => {
          const Icon = I[n.icon];
          const count = { messages: unread('message'), bookings: unread('booking'), selections: unread('selection') }[n.page] ?? 0;
          return (
            <a key={n.page} href={href(n.page)} className={page === n.page ? 'is-active' : ''} aria-current={page === n.page ? 'page' : undefined} onClick={onGo}>
              <Icon />{n.label}{count > 0 && <span className="adm-side__n">{count}<span className="sr-only"> new</span></span>}
            </a>
          );
        })}
      </nav>
      <div className="adm-side__foot">
        <Avatar name={user.email ?? ''} />
        <p><strong>Photographer</strong><span className="live-mail">{user.email}</span></p>
        <button type="button" className="adm-icon" aria-label="Sign out" title="Sign out" onClick={() => supabase.auth.signOut({ scope: 'local' })}><I.logout size={16} /></button>
      </div>
    </>
  );
  return (
    <LiveContext.Provider value={{ notes: notes.data ?? [], news }}>
      <div className="adm">
        <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Skip to content</a>
        <aside className="adm-side">{side()}</aside>
        {menu && <Modal title="Menu" size="small" onClose={() => setMenu(false)}><div className="adm-side is-drawer">{side(() => setMenu(false))}</div></Modal>}
        <div className="adm-main">
          <header className="adm-top">
            <button type="button" className="adm-icon adm-top__menu" aria-label="Open menu" onClick={() => setMenu(true)}><I.menu /></button>
            <div className="adm-top__right live-top">
              <Notes />
              <a className="adm-icon" href="/" aria-label="View website" title="View website"><I.external size={18} /></a>
            </div>
          </header>
          <main id="main" ref={main} tabIndex={-1} className="adm-page">{view(page, id)}</main>
        </div>
        <ConfirmDialog />
        <Toasts />
      </div>
    </LiveContext.Provider>
  );
}

function view(page: string, id?: string) {
  switch (page) {
    case 'dashboard': return <Today />;
    case 'bookings': return <Bookings openId={id} />;
    case 'messages': return <Messages openId={id} />;
    case 'galleries': return id ? <GalleryPage key={id} id={id} /> : <Galleries />;
    case 'selections': return <Selections openId={id} />;
    case 'clients': return id ? <ClientPage key={id} id={id} /> : <Clients />;
    case 'schedule': return <Schedule />;
    default: return <Empty title="This page does not exist" action={<a className="adm-btn adm-btn--solid" href={href('dashboard')}>Go to Today</a>} />;
  }
}

const markRead = (ids: string[]) => supabase.from('notifications').update({ read_at: new Date().toISOString() }).in('id', ids).then(({ error }) => { if (error) explain(error); });

function Notes() {
  const { notes } = useLive();
  const fresh = notes.filter((n) => !n.read_at);
  return (
    <Popover label={fresh.length ? `Notifications, ${fresh.length} unread` : 'Notifications'} className="adm-icon" panelClass="adm-notes" trigger={<><I.bell />{fresh.length > 0 && <span className="adm-dot" />}</>}>
      {(close) => (
        <>
          <div className="adm-notes__head">
            <h2 className="title-s">Notifications</h2>
            {fresh.length > 0 && <Button kind="text" onClick={() => markRead(fresh.map((n) => n.id))}>Mark all read</Button>}
          </div>
          {notes.length ? (
            <ul>
              {notes.map((n) => (
                <li key={n.id}>
                  <a href={n.link} className={n.read_at ? '' : 'is-unread'} onClick={() => { if (!n.read_at) markRead([n.id]); close(); }}>
                    <strong>{n.title}{!n.read_at && <span className="sr-only"> (unread)</span>}</strong>
                    <span>{n.body}</span>
                    <small>{ago(n.created_at)}</small>
                  </a>
                </li>
              ))}
            </ul>
          ) : <p className="adm-lede">Nothing yet.</p>}
        </>
      )}
    </Popover>
  );
}

function Today() {
  const { notes, news } = useLive();
  const { toast } = useAdmin();
  const load = useLoad(async () => {
    const [next, review, mail, drafts] = await Promise.all([
      ask(supabase.from('bookings').select('id, starts_at, location, services(title), profiles(full_name, email)').eq('status', 'confirmed').gte('ends_at', new Date().toISOString()).order('starts_at')),
      ask(supabase.from('photo_selections').select('id').in('status', ['submitted', 'in_review'])),
      ask(supabase.from('conversations').select('last_message_at, admin_read_at').eq('last_from_admin', false)),
      ask(supabase.from('galleries').select('id').eq('status', 'draft')),
    ]);
    return { next, review: review.length, mail: mail.filter((c) => c.admin_read_at < c.last_message_at).length, drafts: drafts.length };
  }, [news]);
  useEffect(() => { if (load.error && load.data) toast(load.error, 'error'); }, [load.error, load.data, toast]);
  return (
    <>
      <PageHead title="Today" lede={longDay(new Date())} />
      <Show from={load}>
        {(d) => (
          <>
            <div className="adm-stats">
              <Stat icon="bookings" label="Sessions ahead" value={d.next.length} href={href('bookings')} note={d.next[0] ? `next on ${longDay(d.next[0].starts_at)}` : 'nothing booked'} />
              <Stat icon="inquiries" label="Unread messages" value={d.mail} href={href('messages')} note="from clients" />
              <Stat icon="selections" label="Selections to finish" value={d.review} href={href('selections')} note="submitted by clients" />
              <Stat icon="gallery" label="Draft galleries" value={d.drafts} href={href('galleries')} note="not shared yet" />
            </div>
            <div className="adm-split">
              <Section title="Next sessions">
                {d.next.length ? (
                  <ul className="adm-list">
                    {d.next.slice(0, 6).map((b) => (
                      <li key={b.id}><a href={href(`bookings/${b.id}`)}><span><strong>{nameOf(b.profiles as Person)}</strong><small>{(b.services as { title: string }).title}, {b.location}</small></span><time dateTime={b.starts_at}>{longDay(b.starts_at)}, {timeOf(b.starts_at)}</time></a></li>
                    ))}
                  </ul>
                ) : <p className="adm-lede">Nothing is booked. Clients can book any free time under Schedule.</p>}
              </Section>
              <Section title="Latest from clients">
                {notes.length ? (
                  <ul className="adm-list">{notes.slice(0, 6).map((n) => <li key={n.id}><a href={n.link} onClick={() => { if (!n.read_at) markRead([n.id]); }}><span><strong>{n.title}</strong><small>{n.body}</small></span><time dateTime={n.created_at}>{ago(n.created_at)}</time></a></li>)}</ul>
                ) : <p className="adm-lede">Bookings, messages and selections show up here.</p>}
              </Section>
            </div>
          </>
        )}
      </Show>
    </>
  );
}
