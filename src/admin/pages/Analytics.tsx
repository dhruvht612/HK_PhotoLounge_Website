import { useState } from 'react';
import { BarList, Donut, TimeChart } from '../charts';
import { mockVisits } from '../data/mock';
import { fmtMoney } from '../lib/format';
import { href } from '../lib/router';
import { change, exportMonths, INK, lastMonths, monthlyBilled, monthlyPaid, monthPoint, RANGES, shootsByType, shootsDone, total, type Range } from '../lib/stats';
import { useAdmin } from '../store';
import { Delta, Empty, PageHead, PeriodBar, Section, Stat } from '../ui';

export function Analytics() {
  const { db } = useAdmin();
  const [range, setRange] = useState<Range>('12');
  const n = Number(range);
  const months = lastMonths(n);
  const within = (date: string) => months.includes(date.slice(0, 7));

  const paid = monthlyPaid(db.invoices, n);
  const visits = months.map((ym, i) => monthPoint(ym, mockVisits[mockVisits.length - n + i]));
  const shoots = shootsDone(db, n).length;
  const inquiries = db.inquiries.filter((q) => within(q.date));
  const converted = inquiries.filter((q) => q.status === 'Converted').length;

  // The sample data only covers a year, so the 12-month view has nothing to compare against.
  const versus = (now: number, before: number) =>
    n === 12 || !before ? `Last ${RANGES[range]}` : <Delta pct={change(now, before)} than={`the ${RANGES[range]} before`} />;
  const visitsBefore = n === 12 ? 0 : mockVisits.slice(-2 * n, -n).reduce((a, b) => a + b, 0);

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
        <PeriodBar value={range} onChange={setRange} onExport={() => exportMonths(db, n)} />
      </PageHead>
      <Section title="Income" className="is-full">
        <TimeChart kind="line" format={fmtMoney} series={[{ name: 'Paid', data: paid, color: INK.paid }, { name: 'Billed', data: monthlyBilled(db.invoices, n), color: INK.billed }]} />
      </Section>
      <div className="adm-stats">
        <Stat icon="dollar" label="Paid" value={fmtMoney(total(paid))} note={versus(total(paid), total(monthlyPaid(db.invoices, n, n)))} />
        <Stat icon="camera" label="Shoots done" value={shoots} note={versus(shoots, shootsDone(db, n, n).length)} />
        <Stat icon="inquiries" label="Inquiries won" value={inquiries.length ? `${Math.round((converted / inquiries.length) * 100)}%` : 'None'} note={`${converted} of ${inquiries.length} became clients`} />
        <Stat icon="eye" label="Website visits" value={total(visits).toLocaleString('en-CA')} note={versus(total(visits), visitsBefore)} />
      </div>
      <div className="adm-split is-wide">
        <Section title="Website visits"><TimeChart format={(v) => v.toLocaleString('en-CA')} series={[{ name: 'Visits', data: visits, color: INK.visits }]} /></Section>
        <Section title="Shoots by type">{shoots ? <Donut data={shootsByType(db, n)} unit={(x) => (x === 1 ? 'shoot' : 'shoots')} /> : <Empty icon="camera" title="No shoots in this period" />}</Section>
      </div>
      <div className="adm-split is-thirds">
        <Section title="Inquiries by stage">{inquiries.length ? <BarList data={stages} /> : <Empty icon="inquiries" title="No inquiries in this period" />}</Section>
        <Section title="Top clients">{spend.length ? <BarList data={spend} format={fmtMoney} /> : <Empty icon="dollar" title="Nothing paid in this period" />}</Section>
        <Section title="Most viewed galleries, all time">{topGalleries.length ? <BarList data={topGalleries} format={(v) => v.toLocaleString('en-CA')} /> : <Empty title="No galleries yet" />}</Section>
      </div>
    </>
  );
}
