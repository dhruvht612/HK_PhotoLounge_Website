import { useState } from 'react';
import type { Inquiry } from '../data/types';
import { fmtDate, plural, relativeDate } from '../lib/format';
import { go, href } from '../lib/router';
import { change, monthlyInquiries } from '../lib/stats';
import { useAdmin } from '../store';
import { Badge, Button, Delta, Empty, Field, matches, Menu, PageHead, Pager, SearchInput, Select, Stat, StatusSelect, statusTabs, Tabs, usePage } from '../ui';

const STATUSES = ['New', 'Contacted', 'Follow-up', 'Converted', 'Closed'] as const;

export function Inquiries({ openId }: { openId?: string }) {
  const { db, openForm } = useAdmin();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'All' | Inquiry['status']>('All');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const rows = db.inquiries
    .filter((x) => (status === 'All' || x.status === status) && matches(q, x.name, x.email, x.service, x.message))
    .sort((a, b) => (sort === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  const paged = usePage(rows, 7, status + sort + q);
  const open = db.inquiries.find((x) => x.id === openId);
  const count = (...s: Inquiry['status'][]) => db.inquiries.filter((x) => s.includes(x.status)).length;
  const [before, now] = monthlyInquiries(db, 2);

  return (
    <>
      <PageHead title="Inquiries" lede="Messages from people asking about a session.">
        <Button kind="solid" icon="plus" onClick={() => openForm({ type: 'inquiry' })}>Log inquiry</Button>
      </PageHead>
      <div className="adm-stats">
        <Stat icon="mail" label="Waiting for a reply" value={count('New')} note={count('New') ? 'not answered yet' : 'all answered'} />
        <Stat icon="inquiries" label="In conversation" value={count('Contacted', 'Follow-up')} note={`${plural(count('Follow-up'), 'follow-up')} due`} />
        <Stat icon="check" label="Became clients" value={db.inquiries.length ? `${Math.round((count('Converted') / db.inquiries.length) * 100)}%` : 'None'} note={`${count('Converted')} of ${db.inquiries.length}`} />
        <Stat icon="trendUp" label="This month" value={now.value} note={<Delta pct={change(now.value, before.value)} than={before.value ? before.full! : `None in ${before.full}`} />} />
      </div>
      <div className="adm-tools">
        <Tabs label="Filter by status" value={status} onChange={setStatus} options={statusTabs(db.inquiries, STATUSES)} />
        <div className="adm-tools__right">
          <Select label="Sort inquiries" value={sort} options={[{ value: 'newest', label: 'Newest first' }, { value: 'oldest', label: 'Oldest first' }]} onChange={setSort} />
          <SearchInput label="Search inquiries" value={q} onChange={setQ} />
        </div>
      </div>
      <div className={`adm-inbox ${open ? 'has-open' : ''}`}>
        <div className="adm-card adm-inbox__list">
          {rows.length ? (
            <>
              <ul>
                {paged.slice.map((x) => (
                  <li key={x.id}>
                    <a href={href(`inquiries/${x.id}`)} aria-current={x.id === openId || undefined}>
                      <span className="adm-inbox__top"><strong>{x.name}</strong><time dateTime={x.date}>{relativeDate(x.date)}</time></span>
                      <small>{x.service}</small>
                      <span className="adm-inbox__msg">{x.message}</span>
                      <Badge status={x.status} />
                    </a>
                  </li>
                ))}
              </ul>
              <Pager {...paged} />
            </>
          ) : <Empty icon="inquiries" title="No inquiries match" action={<Button onClick={() => { setQ(''); setStatus('All'); }}>Clear filters</Button>} />}
        </div>
        <div className="adm-card adm-inbox__open">
          {open ? <Detail key={open.id} inquiry={open} /> : <Empty icon="mail" title={openId ? 'Inquiry not found' : 'Choose an inquiry'}>{openId ? 'It may have been deleted.' : 'The full message and your notes show up here.'}</Empty>}
        </div>
      </div>
    </>
  );
}

function Detail({ inquiry: x }: { inquiry: Inquiry }) {
  const { db, patch, remove, confirm, log, toast, openForm } = useAdmin();
  const [notes, setNotes] = useState(x.notes);
  const client = db.clients.find((c) => c.email.toLowerCase() === x.email.toLowerCase());
  const setStatus = (status: Inquiry['status']) => {
    patch('inquiries', x.id, { status });
    log('inquiry', `${x.name}: ${status.toLowerCase()}`, x.service);
    toast(`Marked ${status.toLowerCase()}.`);
  };
  const book = (clientId: string) =>
    openForm({ type: 'booking', preset: { clientId, notes: x.message, ...(x.service === 'Other' ? {} : { service: x.service }) }, onSaved: () => { patch('inquiries', x.id, { status: 'Converted' }); } });
  const convert = () =>
    openForm({ type: 'client', preset: { name: x.name, email: x.email, phone: x.phone, notes: `From inquiry: ${x.message}` }, onSaved: () => { patch('inquiries', x.id, { status: 'Converted' }); } });
  const mail = `mailto:${x.email}?subject=${encodeURIComponent(`Your inquiry: ${x.service}`)}&body=${encodeURIComponent(`Hi ${x.name.split(' ')[0]},\n\nThank you for getting in touch.\n\n${db.settings.ownerName}\n${db.settings.studioName}`)}`;

  return (
    <article className="adm-stack" aria-label={`Inquiry from ${x.name}`}>
      <a className="adm-back adm-inbox__back" href={href('inquiries')}>All inquiries</a>
      <header className="adm-inbox__head">
        <div>
          <h2 className="title-m">{x.name}</h2>
          <p className="caption">{x.service}, received {fmtDate(x.date)}</p>
        </div>
        <StatusSelect label="Inquiry status" value={x.status} options={STATUSES} onChange={setStatus} />
        <Menu label="More actions" items={[
          { label: 'Edit', icon: 'edit', onSelect: () => openForm({ type: 'inquiry', item: x }) },
          { label: 'Delete', icon: 'trash', danger: true, onSelect: () => confirm({
            title: 'Delete this inquiry?', body: <p>The message from {x.name} and your notes will be removed. It cannot be undone.</p>, action: 'Delete inquiry',
            onConfirm: () => { remove('inquiries', x.id); toast('Inquiry deleted.'); go('inquiries'); },
          }) },
        ]} />
      </header>
      <blockquote className="adm-message">{x.message}</blockquote>
      <dl className="adm-facts">
        <div><dt>Email</dt><dd><a href={`mailto:${x.email}`}>{x.email}</a></dd></div>
        <div><dt>Phone</dt><dd>{x.phone ? <a href={`tel:${x.phone.replace(/[^+\d]/g, '')}`}>{x.phone}</a> : 'Not given'}</dd></div>
        {client && <div><dt>Client</dt><dd><a href={href(`clients/${client.id}`)}>{client.name}</a></dd></div>}
      </dl>
      <div className="adm-row">
        <a className="adm-btn adm-btn--solid" href={mail} onClick={() => { if (x.status === 'New') setStatus('Contacted'); }}>Reply by email</a>
        {client ? <Button icon="bookings" onClick={() => book(client.id)}>Create booking</Button> : <Button icon="clients" onClick={convert}>Make a client</Button>}
      </div>
      <form className="adm-stack" onSubmit={(e) => { e.preventDefault(); patch('inquiries', x.id, { notes: notes.trim() }); toast('Notes saved.'); }}>
        <Field label="Private notes">{(p) => <textarea {...p} value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field>
        <div><Button type="submit" disabled={notes.trim() === x.notes}>Save notes</Button></div>
      </form>
    </article>
  );
}
