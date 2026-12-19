import { useState } from 'react';
import { BarList, TimeChart } from '../charts';
import { mockVisits } from '../data/mock';
import { fmtMoney, todayISO } from '../lib/format';
import { href } from '../lib/router';
import { lastMonths, monthlyPaid, monthPoint } from '../lib/stats';
import { useAdmin } from '../store';
import { Empty, PageHead, Section, Stat, Tabs } from '../ui';

const RANGES = { '3': '3 months', '6': '6 months', '12': '12 months' } as const;
type Range = keyof typeof RANGES;

const total = (rows: { value: number }[]) => rows.reduce((n, r) => n + r.value, 0);

export function Analytics() {
  const { db } = useAdmin();
  const [range, setRange] = useState<Range>('12');
  const n = Number(range);
  const months = lastMonths(n);
  const earlier = lastMonths(n, n);
  const within = (date: string, ms = months) => ms.includes(date.slice(0, 7));

  const paid = monthlyPaid(db.invoices, n);
  const visits = months.map((ym, i) => monthPoint(ym, mockVisits[mockVisits.length - n + i]));
  const bookings = db.bookings.filter((b) => b.status !== 'Cancelled' && within(b.date) && b.date <= todayISO());
  const inquiries = db.inquiries.filter((q) => within(q.date));
  const converted = inquiries.filter((q) => q.status === 'Converted').length;

  // The sample data only covers a year, so the 12-month view has nothing to compare against.
  const versus = (now: number, before: number) => {
    if (n === 12 || !before) return `Last ${RANGES[range]}`;
    const pct = Math.round(((now - before) / before) * 100);
    return pct === 0 ? `Same as the ${RANGES[range]} before` : `${Math.abs(pct)}% ${pct > 0 ? 'up' : 'down'} on the ${RANGES[range]} before`;
  };
  const visitsBefore = n === 12 ? 0 : mockVisits.slice(-2 * n, -n).reduce((a, b) => a + b, 0);

  const count = <T,>(rows: T[], key: (r: T) => string) => {
    const m = new Map<string, number>();
    rows.forEach((r) => m.set(key(r), (m.get(key(r)) ?? 0) + 1));
    return [...m].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  };
  const byService = count(bookings, (b) => b.service);
  const stages = (['New', 'Contacted', 'Follow-up', 'Converted', 'Closed'] as const).map((s) => ({ label: s, value: inquiries.filter((q) => q.status === s).length }));
  const topGalleries = [...db.galleries].sort((a, b) => b.views - a.views).slice(0, 6).map((g) => ({ label: g.title, value: g.views, href: href(`galleries/${g.id}`) }));
  const spend = db.clients
    .map((c) => ({ label: c.name, href: href(`clients/${c.id}`), value: db.invoices.filter((i) => i.clientId === c.id && i.status === 'Paid' && within(i.issueDate)).reduce((t, i) => t + i.amount, 0) }))
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  return (
    <>
      <PageHead title="Analytics" lede="Income, bookings and inquiries come from your records. Website visits are sample figures.">
        <Tabs label="Date range" value={range} onChange={setRange} options={(Object.keys(RANGES) as Range[]).map((r) => ({ value: r, label: RANGES[r] }))} />
      </PageHead>
      <div className="adm-stats">
        <Stat label="Paid" value={fmtMoney(total(paid))} note={versus(total(paid), total(monthlyPaid(db.invoices, n, n)))} />
        <Stat label="Shoots done" value={bookings.length} note={versus(bookings.length, db.bookings.filter((b) => b.status !== 'Cancelled' && within(b.date, earlier)).length)} />
        <Stat label="Inquiries won" value={inquiries.length ? `${Math.round((converted / inquiries.length) * 100)}%` : 'None'} note={`${converted} of ${inquiries.length} became clients`} />
        <Stat label="Website visits" value={total(visits).toLocaleString('en-CA')} note={versus(total(visits), visitsBefore)} />
      </div>
      <div className="adm-split is-even">
        <Section title="Paid by month"><TimeChart data={paid} format={fmtMoney} unit="Paid" /></Section>
        <Section title="Website visits"><TimeChart data={visits} format={(v) => v.toLocaleString('en-CA')} unit="Visits" kind="line" /></Section>
      </div>
      <div className="adm-split is-even">
        <Section title="Shoots by type">{byService.length ? <BarList data={byService} /> : <Empty icon="calendarDays" title="No shoots in this period" />}</Section>
        <Section title="Inquiries by stage">{inquiries.length ? <BarList data={stages} /> : <Empty icon="inquiries" title="No inquiries in this period" />}</Section>
      </div>
      <div className="adm-split is-even">
        <Section title="Top clients">{spend.length ? <BarList data={spend} format={fmtMoney} /> : <Empty icon="dollar" title="Nothing paid in this period" />}</Section>
        <Section title="Most viewed galleries, all time">{topGalleries.length ? <BarList data={topGalleries} format={(v) => v.toLocaleString('en-CA')} /> : <Empty title="No galleries yet" />}</Section>
      </div>
    </>
  );
}
