import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { I, type IconName } from './icons';
import { fmtDate, todayISO } from './lib/format';
import { lastMonths, RANGES, type Range } from './lib/stats';

/* ---------- Page furniture ---------- */

export function PageHead({ title, lede, back, children }: { title: string; lede?: ReactNode; back?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <header className="adm-head">
      <div className="adm-head__text">
        {back && <a className="adm-back" href={back.href}><I.chevronLeft size={16} /> {back.label}</a>}
        <h1 className="adm-h1">{title}</h1>
        {lede && <p className="adm-lede">{lede}</p>}
      </div>
      {children && <div className="adm-head__actions">{children}</div>}
    </header>
  );
}

export function Section({ title, action, children, className = '' }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  const hid = useId();
  return (
    <section className={`adm-section ${className}`} aria-labelledby={hid}>
      <div className="adm-section__head">
        <h2 id={hid} className="adm-h2">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Button({ icon, kind = 'ghost', children, ...rest }: { icon?: IconName; kind?: 'solid' | 'ghost' | 'danger' | 'text' } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const Icon = icon && I[icon];
  return (
    <button type="button" {...rest} className={`adm-btn adm-btn--${kind} ${rest.className ?? ''}`}>
      {Icon && <Icon size={16} />}
      {children}
    </button>
  );
}

export function Empty({ icon = 'image', title, children, action }: { icon?: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  const Icon = I[icon];
  return (
    <div className="adm-empty">
      <Icon size={28} />
      <h3 className="title-s">{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/** Figure card. With an href the label is the link and covers the whole card; a chart inside stays usable. */
export function Stat({ label, value, note, href, icon, children }: { label: string; value: ReactNode; note?: ReactNode; href?: string; icon?: IconName; children?: ReactNode }) {
  return (
    <div className="adm-stat">
      <div className="adm-stat__top">
        <span className="adm-stat__label">{href ? <a href={href}>{label}</a> : label}</span>
        {icon && <IconTile icon={icon} />}
      </div>
      <p className="adm-stat__figure">
        <span className="adm-stat__value">{value}</span>
        {note && <span className="adm-stat__note">{note}</span>}
      </p>
      {children && <div className="adm-stat__viz">{children}</div>}
    </div>
  );
}

export function IconTile({ icon }: { icon: IconName }) {
  const Icon = I[icon];
  return <span className="adm-tile" aria-hidden="true"><Icon size={16} /></span>;
}

/** Part of a whole. The numbers beside it say the same thing, so it is hidden from screen readers. */
export const Meter = ({ value, max }: { value: number; max: number }) => (
  <span className="adm-meter" aria-hidden="true"><span style={{ width: `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%` }} /></span>
);

/** Change against the period before. The arrow and the words carry it, not just the colour. */
export function Delta({ pct, than }: { pct: number | null; than: string }) {
  if (pct === null) return <>{than}</>;
  if (pct === 0) return <>Same as {than}</>;
  return <><b className={`adm-delta ${pct > 0 ? 'is-up' : 'is-down'}`}>{Math.abs(pct)}%</b> {pct > 0 ? 'up' : 'down'} on {than}</>;
}

/** Dates covered, the period switch joined to them, and the export button. */
export function PeriodBar({ value, onChange, onExport }: { value: Range; onChange: (r: Range) => void; onExport: () => void }) {
  return (
    <>
      <div className="adm-period">
        <span><I.bookings size={16} />{fmtDate(`${lastMonths(Number(value))[0]}-01`)} to {fmtDate(todayISO())}</span>
        <Select label="Period" value={value} onChange={onChange} options={(Object.keys(RANGES) as Range[]).map((r) => ({ value: r, label: RANGES[r] }))} />
      </div>
      <Button kind="solid" icon="download" onClick={onExport}>Export</Button>
    </>
  );
}

const initials = (name: string) =>
  name.replace(/^The\s+/i, '').split(/[\s&]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export function Avatar({ name, src, large }: { name: string; src?: string; large?: boolean }) {
  return (
    <span className={`adm-avatar ${large ? 'is-large' : ''}`} aria-hidden="true">
      {src ? <img src={src} alt="" /> : initials(name)}
    </span>
  );
}

/** Photograph with a quiet fallback, matching the public site's placeholder behaviour. */
export function Img({ src, alt, className = '', eager }: { src: string; alt: string; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return failed || !src ? (
    <span className={`adm-img is-missing ${className}`} role="img" aria-label={alt || 'Photo unavailable'}><I.image size={20} /></span>
  ) : (
    <img className={`adm-img ${className}`} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} />
  );
}

/* ---------- Status ---------- */

type Tone = 'good' | 'active' | 'alert' | 'quiet';
const TONES: Record<string, Tone> = {
  Active: 'good', Published: 'good', Confirmed: 'good', Paid: 'good', Approved: 'good', Delivered: 'good', Converted: 'good', Completed: 'good',
  Pending: 'active', Submitted: 'active', New: 'active', Contacted: 'active', 'Follow-up': 'active', 'Awaiting Selection': 'active',
  Overdue: 'alert', Cancelled: 'alert', Expired: 'alert', 'Changes Requested': 'alert',
};
const toneOf = (status: string): Tone => TONES[status] ?? 'quiet';

export const Badge = ({ status }: { status: string }) => <span className={`adm-badge is-${toneOf(status)}`}>{status}</span>;

export function StatusSelect<T extends string>({ value, options, onChange, label }: { value: T; options: readonly T[]; onChange: (v: T) => void; label: string }) {
  const all = options.includes(value) ? options : [value, ...options];
  return (
    <span className={`adm-status is-${toneOf(value)}`}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {all.map((o) => <option key={o}>{o}</option>)}
      </select>
    </span>
  );
}

/* ---------- Filters ---------- */

export function Tabs<T extends string>({ value, options, onChange, label }: { value: T; options: readonly { value: T; label?: string; count?: number }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="adm-tabs" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} className={o.value === value ? 'is-on' : ''} onClick={() => onChange(o.value)}>
          {o.label ?? o.value}
          {o.count !== undefined && <span className="adm-tabs__n">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** 'All' plus one tab per status, each with its count. */
export const statusTabs = <S extends string>(rows: { status: S }[], statuses: readonly S[]) => [
  { value: 'All' as const, count: rows.length },
  ...statuses.map((s) => ({ value: s, count: rows.filter((r) => r.status === s).length })),
];

export function SearchInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <span className="adm-search">
      <I.search size={16} />
      <input type="search" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} />
    </span>
  );
}

export function Select<T extends string>({ value, options, onChange, label }: { value: T; options: readonly (T | { value: T; label: string })[]; onChange: (v: T) => void; label: string }) {
  return (
    <select className="adm-select" aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => (typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
    </select>
  );
}

export const matches = (query: string, ...fields: string[]) => {
  const hay = fields.join(' ').toLowerCase();
  return query.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
};

/* ---------- Pagination and table ---------- */

export function usePage<T>(rows: T[], size: number, resetKey = '') {
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [resetKey]);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages - 1); // rows can shrink under us after a delete
  return { slice: rows.slice(current * size, (current + 1) * size), page: current, pages, setPage, total: rows.length, size };
}

export function Pager({ page, pages, setPage, total, size }: { page: number; pages: number; setPage: (n: number) => void; total: number; size: number }) {
  if (pages < 2) return null;
  return (
    <nav className="adm-pager" aria-label="Pagination">
      <span>{page * size + 1} to {Math.min(total, (page + 1) * size)} of {total}</span>
      <span className="adm-pager__btns">
        <button type="button" className="adm-icon" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)}><I.chevronLeft /></button>
        <button type="button" className="adm-icon" aria-label="Next page" disabled={page === pages - 1} onClick={() => setPage(page + 1)}><I.chevronRight /></button>
      </span>
    </nav>
  );
}

export interface Column<T> {
  label: string;
  render: (row: T) => ReactNode;
  /** Makes the column sortable. */
  sort?: (row: T) => string | number;
  align?: 'right';
  /** Column header is read out but not shown (row actions). */
  hideLabel?: boolean;
}

export function DataTable<T extends { id: string }>({ rows, columns, caption, empty, initialSort, resetKey, pageSize = 8 }: {
  rows: T[]; columns: Column<T>[]; caption: string; empty: ReactNode; initialSort?: [label: string, dir: 1 | -1]; resetKey?: string; pageSize?: number;
}) {
  const [[sortBy, dir], setSort] = useState<[string, 1 | -1]>(initialSort ?? ['', 1]);
  const key = columns.find((c) => c.label === sortBy)?.sort;
  const sorted = key
    ? [...rows].sort((a, b) => {
        const x = key(a), y = key(b);
        return dir * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y)));
      })
    : rows;
  const paged = usePage(sorted, pageSize, resetKey);
  if (!rows.length) return <>{empty}</>;
  return (
    <>
      <table className="adm-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.label} scope="col" className={c.align === 'right' ? 'is-right' : ''} aria-sort={c.sort && sortBy === c.label ? (dir === 1 ? 'ascending' : 'descending') : undefined}>
                {c.sort ? (
                  <button type="button" onClick={() => setSort([c.label, sortBy === c.label && dir === 1 ? -1 : 1])}>
                    {c.label}<I.chevronDown size={14} />
                  </button>
                ) : c.hideLabel ? <span className="sr-only">{c.label}</span> : c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {paged.slice.map((r) => (
            <tr key={r.id}>
              {columns.map((c) => <td key={c.label} data-label={c.hideLabel ? undefined : c.label} className={c.align === 'right' ? 'is-right' : ''}>{c.render(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <Pager {...paged} />
    </>
  );
}

/* ---------- Overlays (native dialog and popover) ---------- */

export function Modal({ title, onClose, onKey, children, size = '' }: { title: string; onClose: () => void; onKey?: (key: string) => void; children: ReactNode; size?: '' | 'wide' | 'small' }) {
  const ref = useRef<HTMLDialogElement>(null);
  const hid = useId();
  // Layout effect: close() has to run while the dialog is still in the document so focus returns to the opener.
  useLayoutEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`adm-modal ${size && `is-${size}`}`}
      aria-labelledby={hid}
      // A file input's own cancel event bubbles through here, so check the target.
      onCancel={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={(e) => onKey?.(e.key)}
    >
      <div className="adm-modal__bar">
        <h2 id={hid} className="title-m">{title}</h2>
        <button type="button" className="adm-icon" aria-label="Close" onClick={onClose}><I.close /></button>
      </div>
      {children}
    </dialog>
  );
}

/** Button plus light-dismiss panel. The browser handles Escape, outside clicks and focus return. */
export function Popover({ label, trigger, children, className = '', panelClass = '' }: { label: string; trigger: ReactNode; children: (close: () => void) => ReactNode; className?: string; panelClass?: string }) {
  const pid = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => panel.current?.hidePopover();

  useEffect(() => {
    const el = panel.current!;
    const onToggle = (e: Event) => setOpen((e as ToggleEvent).newState === 'open');
    el.addEventListener('toggle', onToggle);
    return () => el.removeEventListener('toggle', onToggle);
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const el = panel.current!;
    const place = () => {
      const b = btn.current!.getBoundingClientRect();
      const below = b.bottom + 6;
      el.style.left = `${Math.max(8, Math.min(b.right - el.offsetWidth, window.innerWidth - el.offsetWidth - 8))}px`;
      el.style.top = `${below + el.offsetHeight > window.innerHeight - 8 ? Math.max(8, b.top - el.offsetHeight - 6) : below}px`;
      el.style.visibility = 'visible';
    };
    place();
    const onScroll = (e: Event) => { if (!el.contains(e.target as Node)) close(); };
    window.addEventListener('resize', close);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      el.style.visibility = '';
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  // React 18 has no typings for the popover attributes but passes them through.
  return (
    <>
      <button ref={btn} type="button" className={className} aria-label={label} aria-expanded={open} {...{ popovertarget: pid }}>{trigger}</button>
      <div ref={panel} id={pid} className={`adm-pop ${panelClass}`} {...{ popover: 'auto' }}>{open && children(close)}</div>
    </>
  );
}

export interface MenuItem { label: string; icon?: IconName; onSelect?: () => void; href?: string; danger?: boolean }

export function Menu({ label, items, trigger, className = 'adm-icon' }: { label: string; items: (MenuItem | false | null | undefined)[]; trigger?: ReactNode; className?: string }) {
  return (
    <Popover label={label} trigger={trigger ?? <I.more />} className={className} panelClass="adm-menu">
      {(close) =>
        items.map((m) => {
          if (!m) return null;
          const Icon = m.icon && I[m.icon];
          const body = <>{Icon && <Icon size={16} />}{m.label}</>;
          return m.href ? (
            <a key={m.label} href={m.href} onClick={close}>{body}</a>
          ) : (
            <button key={m.label} type="button" className={m.danger ? 'is-danger' : ''} onClick={() => { close(); m.onSelect?.(); }}>{body}</button>
          );
        })
      }
    </Popover>
  );
}

/* ---------- Forms ---------- */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_RE = /^[+()\-.\s\d]{7,20}$/;
export const checkEmail = (v: string) => (!v.trim() ? 'Enter an email address.' : EMAIL_RE.test(v.trim()) ? undefined : 'Use the form name@example.com.');
export const checkPhone = (v: string) => (v.trim() && !PHONE_RE.test(v.trim()) ? 'Use digits, spaces, + or ( ) - only.' : undefined);

export type Errors = Record<string, string | undefined>;

export function useForm<T extends object>(initial: T, validate: (v: T) => Errors) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof T>(key: K, value: T[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key as string] ? { ...e, [key]: undefined } : e));
  };
  const submit = (save: (v: T) => void) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const found = validate(values);
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      requestAnimationFrame(() => formEl.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    save(values);
  };
  return { values, errors, set, submit, setValues };
}

/** Uses the public site's own .field styles. */
export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: (p: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode }) {
  const fid = useId();
  const note = error ?? hint;
  return (
    <div className="field adm-field">
      <label htmlFor={fid}>{label}</label>
      {children({ id: fid, 'aria-invalid': !!error, 'aria-describedby': note ? `${fid}-n` : undefined })}
      {note && <p id={`${fid}-n`} className={error ? 'field__error' : 'adm-hint'}>{note}</p>}
    </div>
  );
}

export function FormActions({ onCancel, save }: { onCancel: () => void; save: string }) {
  return (
    <div className="adm-modal__foot">
      <Button onClick={onCancel}>Cancel</Button>
      <Button kind="solid" type="submit">{save}</Button>
    </div>
  );
}
