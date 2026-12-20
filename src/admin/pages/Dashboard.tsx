import { useState } from 'react';
import { Donut, SplitBar, TimeChart } from '../charts';
import type { Activity, Booking } from '../data/types';
import { I, type IconName } from '../icons';
import { fmtDate, fmtDateLong, fmtMoney, invoiceNo, plural, relativeDate, thumb, todayISO } from '../lib/format';
import { href } from '../lib/router';
import { change, exportMonths, INK, monthlyBilled, monthlyInquiries, monthlyPaid, RANGES, shootsByType, shootsDone, total, type Range } from '../lib/stats';
import { useAdmin } from '../store';
import { Badge, Button, DataTable, Delta, Empty, IconTile, Img, Meter, PageHead, PeriodBar, Section, Select, Stat } from '../ui';

const ACTIVITY_ICON: Record<Activity['type'], IconName> = {
  client: 'clients', gallery: 'gallery', booking: 'bookings', selection: 'selections', download: 'download', inquiry: 'inquiries', payment: 'dollar',
};
const ACTIVITY_FILTERS = [
  { value: 'all', label: 'All activity' }, { value: 'inquiry', label: 'Inquiries' }, { value: 'booking', label: 'Bookings' }, { value: 'selection', label: 'Selections' },
  { value: 'gallery', label: 'Galleries' }, { value: 'payment', label: 'Payments' }, { value: 'client', label: 'Clients' }, { value: 'download', label: 'Downloads' },
] as const;

export function Dashboard() {
  const { db, openForm } = useAdmin();
  const [range, setRange] = useState<Range>('6');
  const [kind, setKind] = useState<(typeof ACTIVITY_FILTERS)[number]['value']>('all');
  const today = todayISO();

  const upcoming = db.bookings
    .filter((b) => b.date >= today && (b.status === 'Confirmed' || b.status === 'Pending'))
    .sort((a, b) => a.date.localeCompare(b.date));
  const next = upcoming.find((b) => b.status === 'Confirmed');
  // A photo from this client's own galleries if there is one, otherwise the same kind of work.
  const photoFor = (b: Booking) => (db.galleries.find((g) => g.clientId === b.clientId && g.cover) ?? db.galleries.find((g) => g.category === b.service && g.cover))?.cover ?? '';

  const n = Number(range);
  const paid = monthlyPaid(db.invoices, n);
  const billed = monthlyBilled(db.invoices, n);
  const asked = monthlyInquiries(db, n);
  const done = shootsDone(db, n).length;
  const paidShare = total(billed) ? Math.round((total(paid) / total(billed)) * 100) : 0;
  // The sample data only covers a year, so the 12-month view has nothing to compare against.
  const than = n === 12 ? 'Last 12 months' : `the ${RANGES[range]} before`;
  const versus = (now: number, before: number) => <Delta pct={n === 12 ? null : change(now, before)} than={n === 12 || before ? than : `Last ${RANGES[range]}`} />;
  const paidChange = n === 12 ? null : change(total(paid), total(monthlyPaid(db.invoices, n, n)));
  const unpaid = db.invoices.filter((i) => i.status === 'Pending' || i.status === 'Overdue');
  const overdue = unpaid.filter((i) => i.status === 'Overdue');
  const submitted = db.selections.filter((s) => s.status === 'Submitted');
  const fresh = db.inquiries.filter((q) => q.status === 'New');
  const pending = upcoming.filter((b) => b.status === 'Pending');
  const sum = (rows: { amount: number }[]) => rows.reduce((t, i) => t + i.amount, 0);
  const nameOf = (cid: string) => db.clients.find((c) => c.id === cid)?.name ?? 'Unknown client';

  const todo: { key: string; icon: IconName; text: string; meta: string; path: string; act: string }[] = [
    ...overdue.map((i) => ({ key: i.id, icon: 'dollar' as const, text: `${invoiceNo(i.orderId)} is overdue`, meta: `${nameOf(i.clientId)}, ${fmtMoney(i.amount)} due ${fmtDate(i.dueDate)}`, path: `orders/${i.id}`, act: 'Open' })),
    ...submitted.map((s) => ({ key: s.id, icon: 'selections' as const, text: `Review selections from ${nameOf(s.clientId)}`, meta: db.galleries.find((g) => g.id === s.galleryId)?.title ?? '', path: `selections/${s.id}`, act: 'Review' })),
    ...fresh.map((q) => ({ key: q.id, icon: 'inquiries' as const, text: `Reply to ${q.name}`, meta: `${q.service}, ${relativeDate(q.date)}`, path: `inquiries/${q.id}`, act: 'Reply' })),
    ...pending.map((b) => ({ key: b.id, icon: 'bookings' as const, text: `Confirm ${b.clientName}`, meta: `${b.service}, ${fmtDate(b.date)}`, path: `bookings/${b.id}`, act: 'Confirm' })),
  ];
  const activity = db.activities.filter((a) => kind === 'all' || a.type === kind).slice(0, 6);

  return (
    <>
      <PageHead title="Dashboard" lede={<>{fmtDateLong(today)}<i className="adm-sep" />All values in CAD</>}>
        <PeriodBar value={range} onChange={setRange} onExport={() => exportMonths(db, n)} />
      </PageHead>

      <div className="adm-stats">
        <Stat icon="dollar" label="Paid" value={fmtMoney(total(paid))} note={versus(total(paid), total(monthlyPaid(db.invoices, n, n)))} href={href('analytics')}>
          <TimeChart mini kind="line" format={fmtMoney} series={[{ name: 'Paid', data: paid, color: INK.paid }]} />
        </Stat>
        <Stat icon="trendUp" label="Collected" value={`${paidShare}%`} note="of what you billed">
          <Meter value={total(paid)} max={total(billed)} />
          <p className="adm-meter__ends"><strong>{fmtMoney(total(paid))} paid</strong><span>{fmtMoney(total(billed))} billed</span></p>
          <TimeChart mini format={fmtMoney} series={[{ name: 'Billed', data: billed, color: INK.billed }]} />
        </Stat>
        <Stat icon="orders" label="Waiting on payment" value={fmtMoney(sum(unpaid))} note={plural(unpaid.length, 'invoice')} href={href('orders')}>
          <SplitBar format={fmtMoney} data={[
            { label: 'Overdue', value: sum(overdue), color: 'var(--c-bad)' },
            { label: 'Not due yet', value: sum(unpaid) - sum(overdue), color: 'var(--c-rest)' },
          ]} />
        </Stat>
        <Stat icon="inquiries" label="Inquiries" value={total(asked)} note={fresh.length ? `${fresh.length} waiting for a reply` : 'All answered'} href={href('inquiries')}>
          <TimeChart mini kind="line" format={String} series={[{ name: 'Inquiries', data: asked, color: INK.inquiries }]} />
        </Stat>
      </div>

      <div className="adm-split is-wide">
        <Section title="Income" action={
          <span className="adm-row">
            {paidChange !== null && <span className="adm-tag">{paidChange > 0 ? '+' : ''}{paidChange}% paid</span>}
            <a className="adm-btn adm-btn--soft" href={href('analytics')}>Analytics<I.arrowUpRight size={14} /></a>
          </span>
        }>
          <TimeChart kind="line" format={fmtMoney} series={[{ name: 'Paid', data: paid, color: INK.paid }, { name: 'Billed', data: billed, color: INK.billed }]} />
          <dl className="adm-figures">
            <div><dt>Shoots done</dt><dd>{done}</dd><dd>{versus(done, shootsDone(db, n, n).length)}</dd></div>
            <div><dt>Booked ahead</dt><dd>{fmtMoney(upcoming.reduce((t, b) => t + b.price, 0))}</dd><dd>{plural(upcoming.length, 'shoot')}, {pending.length} to confirm</dd></div>
            <div><dt>Deposits held</dt><dd>{fmtMoney(upcoming.reduce((t, b) => t + b.deposit, 0))}</dd><dd>for shoots ahead</dd></div>
            <div><dt>Average month</dt><dd>{fmtMoney(Math.round(total(paid) / n))}</dd><dd>paid over {RANGES[range]}</dd></div>
          </dl>
        </Section>
        <Section title="Shoots by type" action={<span className="adm-tag is-plain">{RANGES[range]}</span>}>
          {done ? <Donut data={shootsByType(db, n)} unit={(x) => (x === 1 ? 'shoot' : 'shoots')} /> : <Empty icon="camera" title="No shoots in this period" />}
        </Section>
      </div>

      <div className="adm-split is-wide">
        <Section title="Upcoming bookings" action={<a className="adm-btn adm-btn--soft" href={href('bookings')}>Calendar<I.arrowUpRight size={14} /></a>}>
          <DataTable
            caption="Upcoming bookings"
            rows={upcoming}
            pageSize={6}
            empty={<Empty icon="calendarDays" title="Nothing booked ahead" action={<Button kind="solid" onClick={() => openForm({ type: 'booking' })}>Add booking</Button>} />}
            columns={[
              { label: 'Client', sort: (b) => b.clientName, render: (b) => <a className="adm-cell" href={href(`bookings/${b.id}`)}><Img src={thumb(photoFor(b), 120, 120)} alt="" /><span><strong>{b.clientName}</strong><small>{b.service}</small></span></a> },
              { label: 'Date', sort: (b) => b.date, render: (b) => <span className="adm-nowrap">{fmtDate(b.date)}</span> },
              { label: 'Price', align: 'right', sort: (b) => b.price, render: (b) => fmtMoney(b.price) },
              { label: 'Deposit', align: 'right', sort: (b) => b.deposit, render: (b) => fmtMoney(b.deposit) },
              { label: 'Status', sort: (b) => b.status, render: (b) => <Badge status={b.status} /> },
            ]}
          />
        </Section>
        <Section title="To do" action={todo.length > 0 && <span className="adm-tag">{plural(todo.length, 'item')}</span>}>
          {todo.length ? (
            <ul className="adm-todo">
              {todo.map((t) => (
                <li key={t.key}><IconTile icon={t.icon} /><span><strong>{t.text}</strong><small>{t.meta}</small></span><a className="adm-btn adm-btn--soft" href={href(t.path)} aria-label={`${t.act}: ${t.text}`}>{t.act}</a></li>
              ))}
            </ul>
          ) : <Empty icon="check" title="All caught up">New inquiries, selections and overdue invoices show up here.</Empty>}
        </Section>
      </div>

      <div className="adm-split is-thirds">
        <Section title="Next shoot" action={next && <a className="adm-btn adm-btn--soft" href={href(`bookings/${next.id}`)}>Open<I.arrowUpRight size={14} /></a>}>
          {next ? (
            <div className="adm-next">
              <Img src={thumb(photoFor(next), 720, 400)} alt="" />
              <h3>{next.clientName}</h3>
              <dl className="adm-facts">
                <div><dt>When</dt><dd>{fmtDate(next.date)}, {next.time}</dd></div>
                <div><dt>Where</dt><dd>{next.location}</dd></div>
                {next.notes && <div><dt>Remember</dt><dd>{next.notes}</dd></div>}
              </dl>
            </div>
          ) : <Empty icon="calendarDays" title="No confirmed shoots ahead">Confirm a pending booking or add a new one.</Empty>}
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
        <Section title="Recent galleries" action={<a className="adm-btn adm-btn--soft" href={href('galleries')}>All<I.arrowUpRight size={14} /></a>}>
          <ul className="adm-recent">
            {[...db.galleries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map((g) => (
              <li key={g.id}><a className="adm-cell" href={href(`galleries/${g.id}`)}><Img src={thumb(g.cover, 160, 120)} alt="" /><span><strong>{g.title}</strong><small>{plural(g.photos.length, 'photo')}, {g.status.toLowerCase()}</small></span></a></li>
            ))}
          </ul>
        </Section>
      </div>
    </>
  );
}
