import type { Point } from '../charts';
import type { Category, DB, Invoice } from '../data/types';
import { downloadCsv } from './csv';
import { monthLabel, todayISO } from './format';

export const RANGES = { '3': '3 months', '6': '6 months', '12': '12 months' } as const;
export type Range = keyof typeof RANGES;

/** Colour belongs to the thing, not its rank. Checked for colour-blind separation on the card surface, in this order. */
export const INK = { paid: 'var(--c-gold)', billed: 'var(--c-blue)', inquiries: 'var(--c-green)', visits: 'var(--c-green)' };
export const SERVICE_INK: Record<Category, string> = {
  'Indian & Punjabi Weddings': 'var(--c-gold)',
  'Newborn & Baby Shower': 'var(--c-blue)',
  'Events & Birthdays': 'var(--c-orange)',
  'Wildlife & Birds': 'var(--c-green)',
  'Landscape & Nature': 'var(--c-violet)',
  'Macro Photography': 'var(--c-rest)',
};

export const total = (rows: { value: number }[]) => rows.reduce((n, r) => n + r.value, 0);

/** Percentage change, or null when there is nothing earlier to compare with. */
export const change = (now: number, before: number) => (before ? Math.round(((now - before) / before) * 100) : null);

/** The last n months as 'YYYY-MM', oldest first, optionally shifted back. */
export function lastMonths(n: number, back = 0): string[] {
  const [y, m] = todayISO().split('-').map(Number);
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1 - back - (n - 1 - i), 1)).toISOString().slice(0, 7));
}

export const monthPoint = (ym: string, value: number): Point => {
  const label = monthLabel(`${ym}-01`);
  return { label, full: `${label} ${ym.slice(0, 4)}`, value };
};

const invoiced = (invoices: Invoice[], n: number, back: number, keep: (i: Invoice) => boolean): Point[] =>
  lastMonths(n, back).map((ym) => monthPoint(ym, invoices.filter((i) => keep(i) && i.issueDate.startsWith(ym)).reduce((t, i) => t + i.amount, 0)));

/** Paid invoices by issue month. Invoices carry no payment date. */
export const monthlyPaid = (invoices: Invoice[], n: number, back = 0) => invoiced(invoices, n, back, (i) => i.status === 'Paid');
/** Everything sent to clients by issue month. Drafts are not billed yet. */
export const monthlyBilled = (invoices: Invoice[], n: number, back = 0) => invoiced(invoices, n, back, (i) => i.status !== 'Draft');

/** Shoots that have happened in the n months ending `back` months ago. */
export const shootsDone = (db: DB, n: number, back = 0) => {
  const months = lastMonths(n, back);
  return db.bookings.filter((b) => b.status !== 'Cancelled' && b.date <= todayISO() && months.includes(b.date.slice(0, 7)));
};
export const monthlyInquiries = (db: DB, n: number, back = 0) =>
  lastMonths(n, back).map((ym) => monthPoint(ym, db.inquiries.filter((q) => q.date.startsWith(ym)).length));

export const shootsByType = (db: DB, n: number) => {
  const done = shootsDone(db, n);
  return (Object.keys(SERVICE_INK) as Category[]).map((label) => ({ label, color: SERVICE_INK[label], value: done.filter((b) => b.service === label).length }));
};

export function exportMonths(db: DB, n: number) {
  const billed = monthlyBilled(db.invoices, n), paid = monthlyPaid(db.invoices, n), asked = monthlyInquiries(db, n);
  const done = shootsDone(db, n);
  downloadCsv(`hk-studio-${n}-months.csv`, [
    ['Month', 'Billed', 'Paid', 'Shoots done', 'Inquiries'],
    ...lastMonths(n).map((ym, i) => [ym, billed[i].value, paid[i].value, done.filter((b) => b.date.startsWith(ym)).length, asked[i].value]),
  ]);
}
