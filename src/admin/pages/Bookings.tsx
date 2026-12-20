import { useState } from 'react';
import type { Booking } from '../data/types';
import { I } from '../icons';
import { addDays, fmtDate, fmtDateLong, fmtMoney, plural, to24, todayISO } from '../lib/format';
import { go, href } from '../lib/router';
import { useAdmin } from '../store';
import { Badge, Button, DataTable, Empty, matches, Menu, Modal, PageHead, SearchInput, Select, Stat, StatusSelect, statusTabs, Tabs } from '../ui';

const STATUSES = ['Confirmed', 'Pending', 'Completed', 'Cancelled'] as const;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const byTime = (a: Booking, b: Booking) => to24(a.time).localeCompare(to24(b.time));

function useBookingActions() {
  const { confirm, remove, patch, log, toast } = useAdmin();
  return {
    setStatus: (b: Booking, status: Booking['status']) => {
      patch('bookings', b.id, { status });
      log('booking', `Booking ${status.toLowerCase()}: ${b.clientName}`, `${b.service}, ${fmtDate(b.date)}`);
      toast(`Booking marked ${status.toLowerCase()}.`);
    },
    del: (b: Booking, after?: () => void) =>
      confirm({
        title: 'Delete this booking?',
        body: <p>{b.clientName}, {fmtDate(b.date)} at {b.time}. To keep a record, change its status to Cancelled instead.</p>,
        action: 'Delete booking',
        onConfirm: () => { remove('bookings', b.id); toast('Booking deleted.'); after?.(); },
      }),
  };
}

export function Bookings({ openId }: { openId?: string }) {
  const { db, openForm } = useAdmin();
  const [view, setView] = useState<'Calendar' | 'List'>('Calendar');
  const open = db.bookings.find((b) => b.id === openId);
  const ahead = db.bookings.filter((b) => b.date >= todayISO() && (b.status === 'Confirmed' || b.status === 'Pending')).sort((a, b) => a.date.localeCompare(b.date));
  const pending = ahead.filter((b) => b.status === 'Pending');
  const worth = ahead.reduce((n, b) => n + b.price, 0);
  const deposits = ahead.reduce((n, b) => n + b.deposit, 0);
  return (
    <>
      <PageHead title="Bookings" lede="Every shoot on the calendar, past and ahead.">
        <Tabs label="View" value={view} onChange={setView} options={[{ value: 'Calendar' }, { value: 'List' }]} />
        <Button kind="solid" icon="plus" onClick={() => openForm({ type: 'booking' })}>Add booking</Button>
      </PageHead>
      <div className="adm-stats">
        <Stat icon="camera" label="Shoots ahead" value={ahead.length} note={ahead[0] ? `next on ${fmtDate(ahead[0].date)}` : 'nothing booked'} />
        <Stat icon="clock" label="To confirm" value={pending.length} note={pending[0] ? `first is ${fmtDate(pending[0].date)}` : 'all confirmed'} />
        <Stat icon="dollar" label="Booked ahead" value={fmtMoney(worth)} note={`${fmtMoney(deposits)} in deposits`} />
        <Stat icon="orders" label="Still to collect" value={fmtMoney(worth - deposits)} note="after deposits" />
      </div>
      {view === 'Calendar' ? <Calendar /> : <BookingList />}
      {open && <BookingDetail booking={open} />}
    </>
  );
}

function Calendar() {
  const { db, openForm } = useAdmin();
  const today = todayISO();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [day, setDay] = useState(today);
  const firstDay = `${month}-01`;
  const start = addDays(firstDay, -new Date(`${firstDay}T00:00:00`).getDay());
  const step = (n: number) => {
    const next = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + n, 1)).toISOString().slice(0, 7);
    setMonth(next);
    setDay(next === today.slice(0, 7) ? today : `${next}-01`);
  };
  const weeks = Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d))).filter((w) => w.some((d) => d.startsWith(month)));
  const on = (d: string) => db.bookings.filter((b) => b.date === d).sort(byTime);
  const agenda = on(day);
  const title = new Date(`${firstDay}T00:00:00`).toLocaleDateString('en-CA', { month: 'long', year: 'numeric' });

  return (
    <div className="adm-split is-calendar">
      <div className="adm-card">
        <div className="adm-cal__bar">
          <h2 className="adm-h2" aria-live="polite">{title}</h2>
          <span>
            <Button onClick={() => { setMonth(today.slice(0, 7)); setDay(today); }}>Today</Button>
            <button type="button" className="adm-icon" aria-label="Previous month" onClick={() => step(-1)}><I.chevronLeft /></button>
            <button type="button" className="adm-icon" aria-label="Next month" onClick={() => step(1)}><I.chevronRight /></button>
          </span>
        </div>
        <table className="adm-cal">
          <caption className="sr-only">Bookings in {title}. Choose a day to see its schedule.</caption>
          <thead><tr>{WEEKDAYS.map((d) => <th key={d} scope="col" abbr={d}>{d.slice(0, 3)}</th>)}</tr></thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w[0]}>
                {w.map((d) => {
                  const items = on(d);
                  return (
                    <td key={d} className={d.startsWith(month) ? '' : 'is-out'}>
                      <button
                        type="button"
                        className={`${d === today ? 'is-today' : ''} ${d === day ? 'is-on' : ''}`}
                        aria-pressed={d === day}
                        aria-label={`${fmtDateLong(d)}, ${items.length ? plural(items.length, 'booking') : 'no bookings'}`}
                        onClick={() => setDay(d)}
                      >
                        <b>{Number(d.slice(8))}</b>
                        {items.slice(0, 2).map((b) => <span key={b.id} className={`adm-cal__item is-${b.status.toLowerCase()}`}>{b.clientName}</span>)}
                        {items.length > 2 && <span className="adm-cal__more">{items.length - 2} more</span>}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="adm-cal__key">{STATUSES.map((s) => <span key={s}><i className={`adm-cal__item is-${s.toLowerCase()}`} />{s}</span>)}</p>
      </div>
      <section className="adm-card adm-day" aria-label="Schedule for the chosen day">
        <h2 className="title-s">{fmtDateLong(day)}</h2>
        {agenda.length ? (
          <ul className="adm-list">
            {agenda.map((b) => (
              <li key={b.id}><a href={href(`bookings/${b.id}`)}><span><strong>{b.time}, {b.clientName}</strong><small>{b.service}, {b.location}</small></span><Badge status={b.status} /></a></li>
            ))}
          </ul>
        ) : <p className="adm-day__none">Nothing booked.</p>}
        <Button icon="plus" onClick={() => openForm({ type: 'booking', preset: { date: day } })}>Book this day</Button>
      </section>
    </div>
  );
}

function BookingList() {
  const { db, openForm } = useAdmin();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'All' | Booking['status']>('All');
  const [when, setWhen] = useState<'all' | 'upcoming' | 'past'>('all');
  const actions = useBookingActions();
  const today = todayISO();
  const rows = db.bookings.filter(
    (b) => (status === 'All' || b.status === status) && (when === 'all' || (when === 'upcoming') === b.date >= today) && matches(q, b.clientName, b.service, b.location),
  );
  return (
    <div className="adm-card">
      <div className="adm-tools">
        <Tabs label="Filter by status" value={status} onChange={setStatus} options={statusTabs(db.bookings, STATUSES)} />
        <div className="adm-tools__right">
          <Select label="Dates" value={when} options={[{ value: 'all', label: 'All dates' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past' }]} onChange={setWhen} />
          <SearchInput label="Search bookings" value={q} onChange={setQ} />
        </div>
      </div>
      <DataTable
        caption="Bookings"
        rows={rows}
        resetKey={status + when + q}
        initialSort={['Date', -1]}
        empty={<Empty icon="calendarDays" title="No bookings match" action={<Button onClick={() => { setQ(''); setStatus('All'); setWhen('all'); }}>Clear filters</Button>} />}
        columns={[
          { label: 'Date', sort: (b) => `${b.date} ${to24(b.time)}`, render: (b) => <a className="adm-cell" href={href(`bookings/${b.id}`)}><span><strong>{fmtDate(b.date)}</strong><small>{b.time}</small></span></a> },
          { label: 'Client', sort: (b) => b.clientName, render: (b) => b.clientName },
          { label: 'Session', sort: (b) => b.service, render: (b) => b.service },
          { label: 'Price', align: 'right', sort: (b) => b.price, render: (b) => fmtMoney(b.price) },
          { label: 'Status', sort: (b) => b.status, render: (b) => <StatusSelect label={`Status for ${b.clientName}, ${fmtDate(b.date)}`} value={b.status} options={STATUSES} onChange={(s) => actions.setStatus(b, s)} /> },
          {
            label: 'Actions', hideLabel: true, align: 'right', render: (b) => (
              <Menu label={`Actions for ${b.clientName}, ${fmtDate(b.date)}`} items={[
                { label: 'Open', icon: 'eye', href: href(`bookings/${b.id}`) },
                { label: 'Edit', icon: 'edit', onSelect: () => openForm({ type: 'booking', item: b }) },
                { label: 'Delete', icon: 'trash', danger: true, onSelect: () => actions.del(b) },
              ]} />
            ),
          },
        ]}
      />
    </div>
  );
}

function BookingDetail({ booking: b }: { booking: Booking }) {
  const { openForm } = useAdmin();
  const actions = useBookingActions();
  const close = () => go('bookings');
  return (
    <Modal title={b.clientName} onClose={close}>
      <div className="adm-form">
        <dl className="adm-facts">
          <div><dt>Status</dt><dd><StatusSelect label="Booking status" value={b.status} options={STATUSES} onChange={(s) => actions.setStatus(b, s)} /></dd></div>
          <div><dt>When</dt><dd>{fmtDateLong(b.date)}, {b.time}</dd></div>
          <div><dt>Where</dt><dd>{b.location}</dd></div>
          <div><dt>Session</dt><dd>{b.service}</dd></div>
          <div><dt>Price</dt><dd>{fmtMoney(b.price)}</dd></div>
          <div><dt>Deposit</dt><dd>{fmtMoney(b.deposit)}, {fmtMoney(b.price - b.deposit)} left to pay</dd></div>
          {b.notes && <div><dt>Notes</dt><dd>{b.notes}</dd></div>}
        </dl>
      </div>
      <div className="adm-modal__foot">
        <Menu label="More actions" items={[
          { label: 'Open client', icon: 'clients', href: href(`clients/${b.clientId}`) },
          { label: 'Create invoice', icon: 'orders', onSelect: () => openForm({ type: 'invoice', preset: { clientId: b.clientId, description: b.service, items: [{ label: `${b.service}, ${fmtDate(b.date)}`, qty: 1, price: b.price }] } }) },
          { label: 'Delete booking', icon: 'trash', danger: true, onSelect: () => actions.del(b, close) },
        ]} />
        <Button icon="edit" onClick={() => openForm({ type: 'booking', item: b })}>Edit</Button>
        <Button kind="solid" onClick={close}>Done</Button>
      </div>
    </Modal>
  );
}
