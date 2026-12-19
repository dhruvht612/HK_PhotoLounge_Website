import type { Point } from '../charts';
import type { Invoice } from '../data/types';
import { monthLabel, todayISO } from './format';

/** The last n months as 'YYYY-MM', oldest first, optionally shifted back. */
export function lastMonths(n: number, back = 0): string[] {
  const [y, m] = todayISO().split('-').map(Number);
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1 - back - (n - 1 - i), 1)).toISOString().slice(0, 7));
}

export const monthPoint = (ym: string, value: number): Point => {
  const label = monthLabel(`${ym}-01`);
  return { label, full: `${label} ${ym.slice(0, 4)}`, value };
};

/** Paid invoices by issue month. Invoices carry no payment date. */
export const monthlyPaid = (invoices: Invoice[], n: number, back = 0): Point[] =>
  lastMonths(n, back).map((ym) => monthPoint(ym, invoices.filter((i) => i.status === 'Paid' && i.issueDate.startsWith(ym)).reduce((t, i) => t + i.amount, 0)));
