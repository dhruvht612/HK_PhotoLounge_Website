import type { Settings } from '../data/types';
import { href } from '../lib/router';
import { seed, useAdmin } from '../store';
import { Button, checkEmail, checkPhone, Field, IconTile, PageHead, Section, useForm } from '../ui';

const TABS = [
  { value: 'studio', label: 'Studio', icon: 'camera', about: 'Your name and contact details.' },
  { value: 'defaults', label: 'Galleries and billing', icon: 'orders', about: 'Starting values for new work.' },
  { value: 'notifications', label: 'Notifications', icon: 'bell', about: 'What you want to hear about.' },
  { value: 'data', label: 'Demo data', icon: 'clock', about: 'Put the sample records back.' },
] as const;
type Tab = (typeof TABS)[number]['value'];

export function SettingsPage({ tab }: { tab?: string }) {
  const current: Tab = TABS.find((t) => t.value === tab)?.value ?? 'studio';
  return (
    <>
      <PageHead title="Settings" lede="How the studio is set up." />
      <div className="adm-split is-settings">
        <nav className="adm-card adm-setnav" aria-label="Settings section">
          {TABS.map((t) => <a key={t.value} href={href(`settings/${t.value}`)} aria-current={t.value === current ? 'page' : undefined}><IconTile icon={t.icon} /><span><strong>{t.label}</strong><small>{t.about}</small></span></a>)}
        </nav>
        <Section title={TABS.find((t) => t.value === current)!.label}>
          {current === 'studio' && <Studio />}
          {current === 'defaults' && <Defaults />}
          {current === 'notifications' && <Notifications />}
          {current === 'data' && <DemoData />}
        </Section>
      </div>
    </>
  );
}

function useSave() {
  const { update, toast } = useAdmin();
  return (changes: Partial<Settings>, message = 'Settings saved.') => {
    update((d) => ({ ...d, settings: { ...d.settings, ...changes } }));
    toast(message);
  };
}

function Studio() {
  const { db } = useAdmin();
  const save = useSave();
  const { studioName, ownerName, email, phone, location, tagline } = db.settings;
  const f = useForm({ studioName, ownerName, email, phone, location, tagline }, (v) => ({
    studioName: v.studioName.trim() ? undefined : 'Enter the studio name.',
    ownerName: v.ownerName.trim() ? undefined : 'Enter your name.',
    email: checkEmail(v.email),
    phone: checkPhone(v.phone),
  }));
  const input = (key: keyof typeof f.values, label: string, type = 'text') => (
    <Field label={label} error={f.errors[key]}>{(p) => <input {...p} type={type} value={f.values[key]} onChange={(e) => f.set(key, e.target.value)} />}</Field>
  );
  return (
    <form className="adm-stack" noValidate onSubmit={f.submit((v) => save(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()]))))}>
      <div className="field-row">{input('studioName', 'Studio name')}{input('ownerName', 'Photographer')}</div>
      <div className="field-row">{input('email', 'Email', 'email')}{input('phone', 'Phone', 'tel')}</div>
      {input('location', 'Location')}
      {input('tagline', 'Tagline')}
      <p className="adm-hint">These details appear on invoices.</p>
      <div><Button kind="solid" type="submit">Save studio details</Button></div>
    </form>
  );
}

function Defaults() {
  const { db } = useAdmin();
  const save = useSave();
  const s = db.settings;
  const whole = (v: string, min: number, max: number) => (/^\d+$/.test(v) && Number(v) >= min && Number(v) <= max ? undefined : `Enter a whole number from ${min} to ${max}.`);
  const f = useForm(
    { galleryDownload: s.galleryDownload, limit: String(s.gallerySelectionLimit), expiry: String(s.galleryExpiryDays), deposit: String(s.depositPercent), terms: String(s.paymentTermsDays) },
    (v) => ({ limit: whole(v.limit, 0, 1000), expiry: whole(v.expiry, 1, 730), deposit: whole(v.deposit, 0, 100), terms: whole(v.terms, 0, 120) }),
  );
  const num = (key: 'limit' | 'expiry' | 'deposit' | 'terms', label: string, hint?: string) => (
    <Field label={label} hint={hint} error={f.errors[key]}>{(p) => <input {...p} inputMode="numeric" value={f.values[key]} onChange={(e) => f.set(key, e.target.value)} />}</Field>
  );
  return (
    <form className="adm-stack" noValidate onSubmit={f.submit((v) => save({ galleryDownload: v.galleryDownload, gallerySelectionLimit: Number(v.limit), galleryExpiryDays: Number(v.expiry), depositPercent: Number(v.deposit), paymentTermsDays: Number(v.terms) }))}>
      <p className="adm-hint">New galleries, bookings and invoices start with these. Existing ones keep their own.</p>
      <div className="field-row">
        <Field label="Gallery downloads">{(p) => <select {...p} value={f.values.galleryDownload} onChange={(e) => f.set('galleryDownload', e.target.value as Settings['galleryDownload'])}>{['None', 'Web Size', 'Full Resolution'].map((x) => <option key={x}>{x}</option>)}</select>}</Field>
        {num('limit', 'Selection limit', '0 means no limit.')}
      </div>
      <div className="field-row">{num('expiry', 'Galleries expire after (days)')}{num('terms', 'Invoices due after (days)')}</div>
      <div className="field-row">{num('deposit', 'Booking deposit (% of price)')}<span /></div>
      <div><Button kind="solid" type="submit">Save defaults</Button></div>
    </form>
  );
}

const NOTIFY: { key: keyof Settings['notify']; label: string; hint: string }[] = [
  { key: 'inquiries', label: 'New inquiries', hint: 'Someone sends the website contact form.' },
  { key: 'bookings', label: 'Bookings', hint: 'A booking is requested, confirmed or cancelled.' },
  { key: 'selections', label: 'Photo selections', hint: 'A client submits their picks.' },
  { key: 'payments', label: 'Payments', hint: 'An invoice is paid or goes overdue.' },
  { key: 'weeklySummary', label: 'Weekly summary', hint: 'One email each Monday.' },
];

function Notifications() {
  const { db } = useAdmin();
  const save = useSave();
  return (
    <div className="adm-stack">
      <p className="adm-hint">Email is not connected yet. Your choices are kept for this session.</p>
      <ul className="adm-switches">
        {NOTIFY.map((n) => (
          <li key={n.key}>
            <label>
              <span><strong>{n.label}</strong><small>{n.hint}</small></span>
              <input type="checkbox" role="switch" checked={db.settings.notify[n.key]} onChange={(e) => save({ notify: { ...db.settings.notify, [n.key]: e.target.checked } }, `${n.label} turned ${e.target.checked ? 'on' : 'off'}.`)} />
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DemoData() {
  const { confirm, update, toast } = useAdmin();
  return (
      <div className="adm-stack">
        <p className="adm-hint">Clients, bookings and amounts here are invented, and the photographs are stock stand-ins. Changes live in this browser tab only and reset when you refresh.</p>
        <div>
          <Button kind="danger" onClick={() => confirm({ title: 'Restore the sample data?', body: <p>Everything you added or changed in this session will be lost.</p>, action: 'Restore sample data', onConfirm: () => { update(seed); toast('Sample data restored.'); } })}>Restore sample data</Button>
        </div>
      </div>
  );
}
