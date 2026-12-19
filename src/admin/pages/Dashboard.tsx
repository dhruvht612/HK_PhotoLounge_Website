import { useState } from 'react';
import { TimeChart } from '../charts';
import type { Activity } from '../data/types';
import { I, type IconName } from '../icons';
import { fmtDate, fmtDateLong, fmtMoney, invoiceNo, plural, relativeDate, thumb, todayISO } from '../lib/format';
import { href } from '../lib/router';
import { monthlyPaid } from '../lib/stats';
import { useAdmin } from '../store';
import { Badge, Button, Empty, Img, PageHead, Section, Select, Stat } from '../ui';

const ACTIVITY_ICON: Record<Activity['type'], IconName> = {
  client: 'clients', gallery: 'gallery', booking: 'bookings', selection: 'selections', download: 'download', inquiry: 'inquiries', payment: 'dollar',
};
const ACTIVITY_FILTERS = [
  { value: 'all', label: 'All activity' }, { value: 'inquiry', label: 'Inquiries' }, { value: 'booking', label: 'Bookings' }, { value: 'selection', label: 'Selections' },
  { value: 'gallery', label: 'Galleries' }, { value: 'payment', label: 'Payments' }, { value: 'client', label: 'Clients' }, { value: 'download', label: 'Downloads' },
] as const;

export function Dashboard() {
  const { db, openForm } = useAdmin();
  const [kind, setKind] = useState<(typeof ACTIVITY_FILTERS)[number]['value']>('all');
  const today = todayISO();

  const upcoming = db.bookings
    .filter((b) => b.date >= today && (b.status === 'Confirmed' || b.status === 'Pending'))
    .sort((a, b) => a.date.localeCompare(b.date));
  const next = upcoming.find((b) => b.status === 'Confirmed');
  // A photo from this client's own galleries if there is one, otherwise the same kind of work.
  const nextPhoto = next && (db.galleries.find((g) => g.clientId === next.clientId && g.cover) ?? db.galleries.find((g) => g.category === next.service && g.cover));

  const months = monthlyPaid(db.invoices, 12);
  const [prev, current] = months.slice(-2);
  const unpaid = db.invoices.filter((i) => i.status === 'Pending' || i.status === 'Overdue');
  const overdue = unpaid.filter((i) => i.status === 'Overdue');
  const submitted = db.selections.filter((s) => s.status === 'Submitted');
  const fresh = db.inquiries.filter((q) => q.status === 'New');
  const pending = upcoming.filter((b) => b.status === 'Pending');
  const nameOf = (cid: string) => db.clients.find((c) => c.id === cid)?.name ?? 'Unknown client';

  const todo: { key: string; icon: IconName; text: string; meta: string; path: string }[] = [
    ...overdue.map((i) => ({ key: i.id, icon: 'dollar' as const, text: `${invoiceNo(i.orderId)} is overdue`, meta: `${nameOf(i.clientId)}, ${fmtMoney(i.amount)} due ${fmtDate(i.dueDate)}`, path: `orders/${i.id}` })),
    ...submitted.map((s) => ({ key: s.id, icon: 'selections' as const, text: `Review selections from ${nameOf(s.clientId)}`, meta: db.galleries.find((g) => g.id === s.galleryId)?.title ?? '', path: `selections/${s.id}` })),
    ...fresh.map((q) => ({ key: q.id, icon: 'inquiries' as const, text: `Reply to ${q.name}`, meta: `${q.service}, ${relativeDate(q.date)}`, path: `inquiries/${q.id}` })),
    ...pending.map((b) => ({ key: b.id, icon: 'bookings' as const, text: `Confirm ${b.clientName}`, meta: `${b.service}, ${fmtDate(b.date)}`, path: `bookings/${b.id}` })),
  ];
  const activity = db.activities.filter((a) => kind === 'all' || a.type === kind).slice(0, 7);

  return (
    <>
      <PageHead title="Dashboard" lede={fmtDateLong(today)}>
        <Button icon="clients" onClick={() => openForm({ type: 'client' })}>Add client</Button>
        <Button icon="gallery" onClick={() => openForm({ type: 'gallery' })}>New gallery</Button>
        <Button icon="orders" onClick={() => openForm({ type: 'invoice' })}>New invoice</Button>
        <Button icon="plus" kind="solid" onClick={() => openForm({ type: 'booking' })}>Add booking</Button>
      </PageHead>

      {next ? (
        <section className="adm-next" aria-label="Next shoot">
          <Img src={nextPhoto ? thumb(nextPhoto.cover, 900, 600) : ''} alt="" eager />
          <div className="adm-next__body">
            <p className="caption">Next shoot</p>
            <h2 className="adm-next__title">{next.clientName}</h2>
            <dl className="adm-facts">
              <div><dt>When</dt><dd>{fmtDateLong(next.date)}, {next.time}</dd></div>
              <div><dt>Where</dt><dd>{next.location}</dd></div>
              <div><dt>Session</dt><dd>{next.service}</dd></div>
              {next.notes && <div><dt>Remember</dt><dd>{next.notes}</dd></div>}
            </dl>
            <a className="link-line" href={href(`bookings/${next.id}`)}>Open booking</a>
          </div>
        </section>
      ) : (
        <Empty icon="calendarDays" title="No confirmed shoots ahead" action={<Button kind="solid" onClick={() => openForm({ type: 'booking' })}>Add booking</Button>}>Confirm a pending booking or add a new one.</Empty>
      )}

      <div className="adm-stats">
        <Stat label="Paid this month" value={fmtMoney(current.value)} note={`${fmtMoney(prev.value)} in ${prev.full}`} href={href('analytics')} />
        <Stat label="Waiting on payment" value={fmtMoney(unpaid.reduce((n, i) => n + i.amount, 0))} note={overdue.length ? `${overdue.length} overdue` : 'Nothing overdue'} href={href('orders')} />
        <Stat label="Upcoming bookings" value={upcoming.length} note={`${pending.length} to confirm`} href={href('bookings')} />
        <Stat label="New inquiries" value={fresh.length} note={plural(db.inquiries.filter((q) => q.status === 'Follow-up').length, 'follow-up')} href={href('inquiries')} />
      </div>

      <div className="adm-split">
        <Section title="Paid by month" action={<a className="adm-more" href={href('analytics')}>Analytics</a>}>
          <TimeChart data={months} format={fmtMoney} unit="Paid" />
        </Section>
        <Section title="To do" action={todo.length > 0 && <span className="caption">{plural(todo.length, 'item')}</span>}>
          {todo.length ? (
            <ul className="adm-list is-scroll">
              {todo.map((t) => {
                const Icon = I[t.icon];
                return <li key={t.key}><a href={href(t.path)}><Icon /><span><strong>{t.text}</strong><small>{t.meta}</small></span></a></li>;
              })}
            </ul>
          ) : <Empty icon="check" title="All caught up">New inquiries, selections and overdue invoices show up here.</Empty>}
        </Section>
      </div>

      <div className="adm-split">
        <Section title="Upcoming bookings" action={<a className="adm-more" href={href('bookings')}>Calendar</a>}>
          {upcoming.length ? (
            <ul className="adm-agenda">
              {upcoming.slice(0, 5).map((b) => (
                <li key={b.id}>
                  <a href={href(`bookings/${b.id}`)}>
                    <span className="adm-agenda__date"><b>{Number(b.date.slice(8))}</b>{fmtDate(b.date).slice(0, 3)}</span>
                    <span className="adm-agenda__what"><strong>{b.clientName}</strong><small>{b.time}, {b.location}</small></span>
                    <Badge status={b.status} />
                  </a>
                </li>
              ))}
            </ul>
          ) : <Empty icon="calendarDays" title="Nothing booked ahead" />}
        </Section>
        <Section title="Activity" action={<Select label="Filter activity" value={kind} options={ACTIVITY_FILTERS} onChange={setKind} />}>
          {activity.length ? (
            <ul className="adm-list">
              {activity.map((a) => {
                const Icon = I[ACTIVITY_ICON[a.type]];
                return <li key={a.id}><div><Icon /><span><strong>{a.text}</strong><small>{a.meta}</small></span><time dateTime={a.date}>{relativeDate(a.date)}</time></div></li>;
              })}
            </ul>
          ) : <Empty icon="clock" title="Nothing here yet">Try a different filter.</Empty>}
        </Section>
      </div>

      <Section title="Recent galleries" action={<a className="adm-more" href={href('galleries')}>All galleries</a>}>
        <ul className="adm-strip">
          {[...db.galleries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4).map((g) => (
            <li key={g.id}>
              <a href={href(`galleries/${g.id}`)}>
                <Img src={thumb(g.cover, 480, 320)} alt="" />
                <strong>{g.title}</strong>
                <small>{plural(g.photos.length, 'photo')}, {g.status.toLowerCase()}</small>
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
