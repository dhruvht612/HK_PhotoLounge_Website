import { useState } from 'react';
import { plural } from '../lib/format';
import { go, href } from '../lib/router';
import { Avatar, Badge, Button, DataTable, Empty, matches, PageHead, SearchInput, Section } from '../ui';
import { shortDay, timeOf } from '../../lib/studioTime';
import { ask, sign, supabase, useLoad } from '../../lib/supabase';
import { GalleryForm } from './Galleries';
import { BOOKING, GALLERY, nameOf, Show, useLive } from './shared';


export function Clients() {
  const { news } = useLive();
  const [q, setQ] = useState('');
  const load = useLoad(async () => {
    const rows = await ask(supabase.from('profiles').select('*, bookings(count), galleries(count)').order('created_at', { ascending: false }).limit(1000));
    const admins = new Set((await ask(supabase.from('user_roles').select('user_id').eq('role', 'admin'))).map((r) => r.user_id));
    return rows.filter((r) => !admins.has(r.id));
  }, [news]);
  return (
    <>
      <PageHead title="Clients" lede="Everyone with a portal account. Clients edit their own details." />
      <Show from={load}>
        {(all) => (
          <>
            <div className="adm-tools"><SearchInput label="Search clients" value={q} onChange={setQ} /></div>
            <div className="adm-card">
              <DataTable rows={all.filter((c) => matches(q, c.full_name, c.email, c.phone))} caption="Clients" resetKey={q} pageSize={12}
                empty={<Empty icon="clients" title={q ? 'No clients match' : 'No clients yet'}>{!q && 'They appear here when they create an account.'}</Empty>}
                columns={[
                  { label: 'Name', render: (c) => <a className="adm-link" href={href(`clients/${c.id}`)}>{nameOf(c)}</a>, sort: (c) => nameOf(c) },
                  { label: 'Email', render: (c) => c.email, sort: (c) => c.email },
                  { label: 'Phone', render: (c) => c.phone || 'None' },
                  { label: 'Bookings', render: (c) => c.bookings[0].count, sort: (c) => c.bookings[0].count },
                  { label: 'Galleries', render: (c) => c.galleries[0].count, sort: (c) => c.galleries[0].count },
                  { label: 'Joined', render: (c) => shortDay(c.created_at), sort: (c) => Date.parse(c.created_at) },
                ]} />
            </div>
          </>
        )}
      </Show>
    </>
  );
}

export function ClientPage({ id }: { id: string }) {
  const { news } = useLive();
  const [adding, setAdding] = useState(false);
  const load = useLoad(async () => {
    const c = await ask(supabase.from('profiles').select('*, bookings(*, services(title)), galleries(*)').eq('id', id).maybeSingle());
    const avatar = c?.avatar_path ? (await sign('avatars', [c.avatar_path]))[c.avatar_path] : '';
    return { c: c as typeof c | null, avatar };
  }, [id, news]);
  return (
    <Show from={load}>
      {({ c, avatar }) => !c ? <Empty icon="clients" title="Client not found" action={<a className="adm-link" href={href('clients')}>All clients</a>} /> : (
        <>
          <PageHead title={nameOf(c)} back={{ href: href('clients'), label: 'Clients' }}>
            <a className="adm-btn adm-btn--ghost" href={href(`messages/new-${c.id}`)}>Send message</a>
            <Button kind="solid" icon="plus" onClick={() => setAdding(true)}>New gallery</Button>
          </PageHead>
          <div className="adm-split is-aside">
            <div className="adm-stack">
              <Section title="Bookings">
                {c.bookings.length ? (
                  <ul className="adm-list">{[...c.bookings].sort((a, b) => b.starts_at.localeCompare(a.starts_at)).map((b) => <li key={b.id}><a href={href(`bookings/${b.id}`)}><span><strong>{(b.services as { title: string }).title}</strong><small>{shortDay(b.starts_at)}, {timeOf(b.starts_at)}</small></span><Badge status={BOOKING[b.status as keyof typeof BOOKING]} /></a></li>)}</ul>
                ) : <p className="adm-lede">No bookings yet.</p>}
              </Section>
              <Section title="Galleries">
                {c.galleries.length ? (
                  <ul className="adm-list">{c.galleries.map((g) => <li key={g.id}><a href={href(`galleries/${g.id}`)}><span><strong>{g.title}</strong><small>Made {shortDay(g.created_at)}</small></span><Badge status={GALLERY[g.status as keyof typeof GALLERY]} /></a></li>)}</ul>
                ) : <p className="adm-lede">No galleries yet.</p>}
              </Section>
            </div>
            <Section title="Details">
              <Avatar name={nameOf(c)} src={avatar} large />
              <dl className="adm-facts">
                <div><dt>Email</dt><dd><a href={`mailto:${c.email}`}>{c.email}</a></dd></div>
                <div><dt>Phone</dt><dd>{c.phone ? <a href={`tel:${c.phone.replace(/[^+\d]/g, '')}`}>{c.phone}</a> : 'None'}</dd></div>
                <div><dt>Joined</dt><dd>{shortDay(c.created_at)}</dd></div>
                <div><dt>Sessions</dt><dd>{plural(c.bookings.filter((b) => b.status === 'completed').length, 'completed session')}</dd></div>
              </dl>
            </Section>
          </div>
          {adding && <GalleryForm clientId={c.id} onClose={() => setAdding(false)} onSaved={(g) => go(`galleries/${g}`)} />}
        </>
      )}
    </Show>
  );
}
