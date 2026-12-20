import { useState } from 'react';
import type { Client } from '../data/types';
import { fmtDate, fmtMoney, invoiceNo, plural, relativeDate, thumb, todayISO } from '../lib/format';
import { go, href } from '../lib/router';
import { useAdmin, withoutClient } from '../store';
import { Avatar, Badge, Button, DataTable, Empty, Field, Img, matches, Menu, Meter, PageHead, SearchInput, Section, Stat, StatusSelect, statusTabs, Tabs, useForm } from '../ui';

const STATUSES = ['Active', 'Pending', 'Inactive'] as const;

function useDeleteClient() {
  const { confirm, update, toast } = useAdmin();
  return (c: Client, after?: () => void) =>
    confirm({
      title: `Delete ${c.name}?`,
      body: <p>This also deletes their {c.galleryIds.length} galleries, {c.bookingIds.length} bookings and {c.invoiceIds.length} invoices. It cannot be undone.</p>,
      action: 'Delete client',
      onConfirm: () => {
        update((d) => withoutClient(d, c.id));
        toast(`${c.name} deleted.`);
        after?.();
      },
    });
}

export function Clients() {
  const { db, openForm, patch, toast } = useAdmin();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'All' | Client['status']>('All');
  const del = useDeleteClient();
  const rows = db.clients.filter((c) => (status === 'All' || c.status === status) && matches(q, c.name, c.email, c.phone, c.address));
  const billed = (c: Client) => db.invoices.filter((i) => i.clientId === c.id && i.status !== 'Draft').reduce((n, i) => n + i.amount, 0);
  const most = Math.max(...db.clients.map(billed), 0);
  const all = db.clients.reduce((n, c) => n + billed(c), 0);
  const paying = db.clients.filter((c) => billed(c) > 0).length;
  const year = todayISO().slice(0, 4);
  const repeat = db.clients.filter((c) => c.bookingIds.length > 1).length;
  return (
    <>
      <PageHead title="Clients" lede="The people and families you photograph.">
        <Button kind="solid" icon="plus" onClick={() => openForm({ type: 'client' })}>Add client</Button>
      </PageHead>
      <div className="adm-stats">
        <Stat icon="clients" label="Clients" value={db.clients.length} note={`${db.clients.filter((c) => c.status === 'Active').length} active`} />
        <Stat icon="plus" label={`New in ${year}`} value={db.clients.filter((c) => c.registered.startsWith(year)).length} note="since January" />
        <Stat icon="heart" label="Came back" value={repeat} note="with more than one booking" />
        <Stat icon="dollar" label="Average billed" value={fmtMoney(paying ? Math.round(all / paying) : 0)} note={`across ${plural(paying, 'client')}`} />
      </div>
      <div className="adm-card">
        <div className="adm-tools">
          <Tabs label="Filter by status" value={status} onChange={setStatus} options={statusTabs(db.clients, STATUSES)} />
          <SearchInput label="Search clients" value={q} onChange={setQ} />
        </div>
        <DataTable
          caption="Clients"
          rows={rows}
          resetKey={status + q}
          initialSort={['Name', 1]}
          empty={<Empty icon="clients" title="No clients match" action={<Button onClick={() => { setQ(''); setStatus('All'); }}>Clear filters</Button>}>Try another name, email or status.</Empty>}
          columns={[
            { label: 'Name', sort: (c) => c.name, render: (c) => <a className="adm-cell" href={href(`clients/${c.id}`)}><Avatar name={c.name} src={c.avatar} /><span><strong>{c.name}</strong><small>{c.email}</small></span></a> },
            { label: 'Status', sort: (c) => c.status, render: (c) => <StatusSelect label={`Status for ${c.name}`} value={c.status} options={STATUSES} onChange={(s) => { patch('clients', c.id, { status: s }); toast(`${c.name} is now ${s.toLowerCase()}.`); }} /> },
            { label: 'Galleries', align: 'right', sort: (c) => c.galleryIds.length, render: (c) => c.galleryIds.length },
            { label: 'Billed', align: 'right', sort: billed, render: (c) => <span className="adm-share">{fmtMoney(billed(c))}<Meter value={billed(c)} max={most} /></span> },
            { label: 'Last seen', sort: (c) => c.lastLogin, render: (c) => (c.lastLogin ? relativeDate(c.lastLogin) : 'Never') },
            {
              label: 'Actions', hideLabel: true, align: 'right', render: (c) => (
                <Menu label={`Actions for ${c.name}`} items={[
                  { label: 'Open profile', icon: 'eye', href: href(`clients/${c.id}`) },
                  { label: 'Edit', icon: 'edit', onSelect: () => openForm({ type: 'client', item: c }) },
                  { label: 'Email', icon: 'mail', href: `mailto:${c.email}` },
                  { label: 'Delete', icon: 'trash', danger: true, onSelect: () => del(c) },
                ]} />
              ),
            },
          ]}
        />
      </div>
    </>
  );
}

export function ClientProfile({ id }: { id: string }) {
  const { db, openForm, patch, toast } = useAdmin();
  const [tab, setTab] = useState<'Galleries' | 'Bookings' | 'Invoices' | 'Notes'>('Galleries');
  const del = useDeleteClient();
  const c = db.clients.find((x) => x.id === id);
  if (!c) return <Empty icon="clients" title="Client not found" action={<a className="link-line" href={href('clients')}>Back to clients</a>}>They may have been deleted.</Empty>;

  const galleries = db.galleries.filter((g) => g.clientId === id);
  const bookings = db.bookings.filter((b) => b.clientId === id);
  const invoices = db.invoices.filter((i) => i.clientId === id);
  const sum = (rows: typeof invoices) => rows.reduce((n, i) => n + i.amount, 0);

  return (
    <>
      <PageHead title={c.name} back={{ href: href('clients'), label: 'Clients' }} lede={`Client since ${fmtDate(c.registered)}`}>
        <StatusSelect label="Client status" value={c.status} options={STATUSES} onChange={(s) => { patch('clients', id, { status: s }); toast(`Status changed to ${s.toLowerCase()}.`); }} />
        <Button icon="edit" onClick={() => openForm({ type: 'client', item: c })}>Edit</Button>
        <Menu label="More actions" items={[
          { label: 'New booking', icon: 'bookings', onSelect: () => openForm({ type: 'booking', preset: { clientId: id } }) },
          { label: 'New gallery', icon: 'gallery', onSelect: () => openForm({ type: 'gallery', preset: { clientId: id } }) },
          { label: 'New invoice', icon: 'orders', onSelect: () => openForm({ type: 'invoice', preset: { clientId: id } }) },
          { label: 'Delete client', icon: 'trash', danger: true, onSelect: () => del(c, () => go('clients')) },
        ]} />
      </PageHead>

      <div className="adm-stats">
        <Stat icon="dollar" label="Paid" value={fmtMoney(sum(invoices.filter((i) => i.status === 'Paid')))} note={plural(invoices.filter((i) => i.status === 'Paid').length, 'invoice')} />
        <Stat icon="orders" label="Outstanding" value={fmtMoney(sum(invoices.filter((i) => i.status === 'Pending' || i.status === 'Overdue')))} note={invoices.some((i) => i.status === 'Overdue') ? 'includes overdue' : 'nothing overdue'} />
        <Stat icon="bookings" label="Bookings" value={bookings.length} note={`${bookings.filter((b) => b.date >= todayISO() && b.status !== 'Cancelled').length} ahead`} />
        <Stat icon="clock" label="Last seen" value={c.lastLogin ? relativeDate(c.lastLogin) : 'Never'} />
      </div>

      <div className="adm-split is-aside">
        <div className="adm-card">
          <Tabs label="Client records" value={tab} onChange={setTab} options={[
            { value: 'Galleries', count: galleries.length }, { value: 'Bookings', count: bookings.length }, { value: 'Invoices', count: invoices.length }, { value: 'Notes' },
          ]} />
          <div className="adm-tabpanel">
            {tab === 'Galleries' && (galleries.length ? (
              <ul className="adm-strip">
                {galleries.map((g) => (
                  <li key={g.id}><a href={href(`galleries/${g.id}`)}><Img src={thumb(g.cover, 480, 320)} alt="" /><strong>{g.title}</strong><small>{g.photos.length} photos, {g.status.toLowerCase()}</small></a></li>
                ))}
              </ul>
            ) : <Empty title="No galleries yet" action={<Button onClick={() => openForm({ type: 'gallery', preset: { clientId: id } })}>New gallery</Button>} />)}
            {tab === 'Bookings' && (
              <DataTable
                caption={`Bookings for ${c.name}`}
                rows={bookings}
                initialSort={['Date', -1]}
                empty={<Empty icon="calendarDays" title="No bookings yet" action={<Button onClick={() => openForm({ type: 'booking', preset: { clientId: id } })}>New booking</Button>} />}
                columns={[
                  { label: 'Date', sort: (b) => b.date, render: (b) => <a className="adm-link" href={href(`bookings/${b.id}`)}>{fmtDate(b.date)}</a> },
                  { label: 'Session', render: (b) => b.service },
                  { label: 'Price', align: 'right', sort: (b) => b.price, render: (b) => fmtMoney(b.price) },
                  { label: 'Status', render: (b) => <Badge status={b.status} /> },
                ]}
              />
            )}
            {tab === 'Invoices' && (
              <DataTable
                caption={`Invoices for ${c.name}`}
                rows={invoices}
                initialSort={['Issued', -1]}
                empty={<Empty icon="orders" title="No invoices yet" action={<Button onClick={() => openForm({ type: 'invoice', preset: { clientId: id } })}>New invoice</Button>} />}
                columns={[
                  { label: 'Invoice', render: (i) => <a className="adm-cell" href={href(`orders/${i.id}`)}><span><strong>{invoiceNo(i.orderId)}</strong><small>{i.description}</small></span></a> },
                  { label: 'Issued', sort: (i) => i.issueDate, render: (i) => fmtDate(i.issueDate) },
                  { label: 'Amount', align: 'right', sort: (i) => i.amount, render: (i) => fmtMoney(i.amount) },
                  { label: 'Status', render: (i) => <Badge status={i.status} /> },
                ]}
              />
            )}
            {tab === 'Notes' && <Notes client={c} />}
          </div>
        </div>
        <Section title="Contact">
          <p className="adm-who"><Avatar name={c.name} src={c.avatar} /><span><strong>{c.name}</strong><small>{c.status} client</small></span></p>
          <dl className="adm-facts">
            <div><dt>Email</dt><dd><a href={`mailto:${c.email}`}>{c.email}</a></dd></div>
            <div><dt>Phone</dt><dd>{c.phone ? <a href={`tel:${c.phone.replace(/[^+\d]/g, '')}`}>{c.phone}</a> : 'Not given'}</dd></div>
            <div><dt>Address</dt><dd>{c.address || 'Not given'}</dd></div>
            <div><dt>Registered</dt><dd>{fmtDate(c.registered)}</dd></div>
          </dl>
        </Section>
      </div>
    </>
  );
}

function Notes({ client }: { client: Client }) {
  const { patch, toast } = useAdmin();
  const f = useForm({ notes: client.notes }, () => ({}));
  return (
    <form className="adm-stack" onSubmit={f.submit((v) => { patch('clients', client.id, { notes: v.notes.trim() }); toast('Notes saved.'); })}>
      <Field label="Private notes" hint="Only you can see these.">{(p) => <textarea {...p} rows={6} value={f.values.notes} onChange={(e) => f.set('notes', e.target.value)} />}</Field>
      <div><Button kind="solid" type="submit" disabled={f.values.notes === client.notes}>Save notes</Button></div>
    </form>
  );
}
