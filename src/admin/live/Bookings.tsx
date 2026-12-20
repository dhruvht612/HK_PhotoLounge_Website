import { useState } from 'react';
import { go, href } from '../lib/router';
import { useAdmin } from '../store';
import { Badge, Button, DataTable, Empty, Field, matches, Modal, PageHead, SearchInput, Tabs } from '../ui';
import { fromField, longDay, shortDay, timeOf, toField } from '../../lib/studioTime';
import { ask, explain, supabase, useLoad, type Row } from '../../lib/supabase';
import { BOOKING, nameOf, Show, useDo, useLive, type Person } from './shared';

type Booking = Row<'bookings'> & { services: { title: string }; profiles: Person };
const TABS = { ahead: 'Ahead', past: 'Past', all: 'All' };
const isAhead = (b: Booking) => b.status === 'confirmed' && Date.parse(b.ends_at) > Date.now();

export function Bookings({ openId }: { openId?: string }) {
  const { news } = useLive();
  const [tab, setTab] = useState<keyof typeof TABS>('ahead');
  const [q, setQ] = useState('');
  const load = useLoad(() => ask(supabase.from('bookings').select('*, services(title), profiles(full_name, email)').order('starts_at', { ascending: false }).limit(1000)) as unknown as Promise<Booking[]>, [news]);
  return (
    <>
      <PageHead title="Bookings" lede="Clients book free times themselves. Set those under Schedule." />
      <Show from={load}>
        {(all) => {
          const inTab = (b: Booking, t: keyof typeof TABS) => t === 'all' || (t === 'ahead') === isAhead(b);
          const rows = all.filter((b) => inTab(b, tab) && matches(q, nameOf(b.profiles), b.profiles.email, b.services.title, b.location));
          const open = all.find((b) => b.id === openId);
          return (
            <>
              <div className="adm-tools">
                <Tabs label="Show" value={tab} onChange={setTab} options={(Object.keys(TABS) as (keyof typeof TABS)[]).map((t) => ({ value: t, label: TABS[t], count: all.filter((b) => inTab(b, t)).length }))} />
                <div className="adm-tools__right"><SearchInput label="Search bookings" value={q} onChange={setQ} /></div>
              </div>
              <div className="adm-card">
                <DataTable key={tab} rows={rows} caption="Bookings" resetKey={tab + q} pageSize={12} initialSort={['When', tab === 'ahead' ? 1 : -1]}
                  empty={<Empty icon="bookings" title={q ? 'No bookings match' : 'No bookings here'} />}
                  columns={[
                    { label: 'Client', render: (b) => <a className="adm-link" href={href(`bookings/${b.id}`)}>{nameOf(b.profiles)}</a>, sort: (b) => nameOf(b.profiles) },
                    { label: 'Session', render: (b) => b.services.title, sort: (b) => b.services.title },
                    { label: 'When', render: (b) => `${shortDay(b.starts_at)}, ${timeOf(b.starts_at)}`, sort: (b) => Date.parse(b.starts_at) },
                    { label: 'Where', render: (b) => b.location },
                    { label: 'Status', render: (b) => <Badge status={BOOKING[b.status as keyof typeof BOOKING]} />, sort: (b) => b.status },
                  ]} />
              </div>
              {open && <Detail key={open.id} b={open} reload={load.reload} />}
            </>
          );
        }}
      </Show>
    </>
  );
}

function Detail({ b, reload }: { b: Booking; reload: () => void }) {
  const { confirm } = useAdmin();
  const run = useDo();
  const [moving, setMoving] = useState(false);
  const [at, setAt] = useState(toField(b.starts_at));
  const [error, setError] = useState('');
  const close = () => go('bookings');
  const act = async (fn: 'complete_booking' | 'cancel_booking', done: string) => { if (await run(() => ask(supabase.rpc(fn, { p_id: b.id })), done)) reload(); };

  if (moving) {
    return (
      <Modal title="Move session" size="small" onClose={close}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            const id = await ask(supabase.rpc('reschedule_booking', { p_id: b.id, p_starts_at: fromField(at) }));
            reload();
            go(`bookings/${id}`);
          } catch (err) {
            setError((err as Error).message === 'slot_taken' ? 'That time is in the past or overlaps another session.' : explain(err));
          }
        }}>
          <div className="adm-form">
            <p className="adm-lede">You can choose any future time, outside your open hours too. {nameOf(b.profiles)} is told right away.</p>
            <Field label="New start (Brampton time)" error={error}>{(p) => <input {...p} type="datetime-local" required value={at} onChange={(e) => { setAt(e.target.value); setError(''); }} />}</Field>
          </div>
          <div className="adm-modal__foot"><Button onClick={() => setMoving(false)}>Back</Button><Button type="submit" kind="solid">Move session</Button></div>
        </form>
      </Modal>
    );
  }
  return (
    <Modal title={nameOf(b.profiles)} onClose={close}>
      <dl className="adm-facts adm-form">
        <div><dt>Status</dt><dd><Badge status={BOOKING[b.status as keyof typeof BOOKING]} /></dd></div>
        <div><dt>Session</dt><dd>{b.services.title}</dd></div>
        <div><dt>When</dt><dd>{longDay(b.starts_at)}, {timeOf(b.starts_at)} to {timeOf(b.ends_at)}</dd></div>
        <div><dt>Where</dt><dd>{b.location}</dd></div>
        {b.participants && <div><dt>People</dt><dd>{b.participants}</dd></div>}
        {b.requests && <div><dt>Requests</dt><dd>{b.requests}</dd></div>}
        <div><dt>Contact</dt><dd><a href={`mailto:${b.profiles.email}`}>{b.profiles.email}</a>{b.contact_phone && <>, <a href={`tel:${b.contact_phone.replace(/[^+\d]/g, '')}`}>{b.contact_phone}</a></>}</dd></div>
        <div><dt>Client</dt><dd><a href={href(`clients/${b.client_id}`)}>Open client page</a></dd></div>
      </dl>
      {b.status === 'confirmed' && (
        <div className="adm-modal__foot">
          <Button kind="danger" onClick={() => confirm({ title: 'Cancel this session?', body: <p>{nameOf(b.profiles)} will be told, and the time opens up for others.</p>, action: 'Cancel session', onConfirm: () => act('cancel_booking', 'Session cancelled.') })}>Cancel session</Button>
          <Button onClick={() => setMoving(true)}>Move</Button>
          <Button kind="solid" onClick={() => act('complete_booking', 'Marked as completed.')}>Mark completed</Button>
        </div>
      )}
    </Modal>
  );
}
