export const fmtDate = (iso: string) => {
  if (!iso) return '-';
  const d = new Date(iso.includes('T') ? iso : iso + 'T00:00:00');
  return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' });
};
export const fmtDateLong = (iso: string) => {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
};
export const fmtMoney = (n: number) => '$' + n.toLocaleString('en-CA', Number.isInteger(n) ? undefined : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtBytes = (n: number) => n > 1000000 ? (n / 1000000).toFixed(1) + ' MB' : Math.round(n / 1000) + ' KB';
export const id = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9);
/** Demo clock: the sample data is anchored to this day. Swap for the real date when real data arrives. */
const TODAY = '2026-12-18';
export const todayISO = () => TODAY;
export const nowISO = () => TODAY + 'T12:00:00';
export const addDays = (iso: string, n: number) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
export const relativeDate = (iso: string) => {
  // Whole calendar days, so last night reads as Yesterday and not Today.
  const diff = Math.round((Date.parse(TODAY) - Date.parse(iso.slice(0, 10))) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff > 0 && diff < 7) return `${diff} days ago`;
  return fmtDate(iso.slice(0, 10));
};
export const monthLabel = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-CA', { month: 'short' });
/** '02:30 PM' <-> '14:30', because bookings store 12-hour text and time inputs use 24-hour. */
export const to24 = (t: string) => {
  const m = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(t);
  return m ? String((Number(m[1]) % 12) + (m[3] === 'PM' ? 12 : 0)).padStart(2, '0') + ':' + m[2] : '';
};
export const to12 = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
/** Resize an Unsplash demo photo. Uploaded blob: URLs pass through untouched. */
export const thumb = (src: string, w: number, h = Math.round(w * 0.75)) => src.replace(/w=\d+&h=\d+/, `w=${w}&h=${h}`);
export const invoiceNo = (orderId: string) => orderId.replace('ORD', 'INV');
export const plural = (n: number, one: string, many = one + 's') => `${n.toLocaleString('en-CA')} ${n === 1 ? one : many}`;
