import { useState } from 'react';
import { SESSION_TYPES } from '../data/site';
import type { Booking, Category, Client, Gallery, Inquiry, Invoice } from './data/types';
import { I } from './icons';
import { addDays, fmtMoney, id, invoiceNo, to12, to24, todayISO } from './lib/format';
import { go } from './lib/router';
import { useAdmin, type FormRequest } from './store';
import { Button, checkEmail, checkPhone, Field, FormActions, Modal, useForm } from './ui';

const CATEGORIES: readonly Category[] = SESSION_TYPES;
const money = (v: string) => (v.trim() !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 ? undefined : 'Enter an amount of 0 or more.');
const wholeQty = (v: string) => /^[1-9]\d*$/.test(v);

/** Renders whichever create or edit form is open. Any page can open one through the store. */
export function FormHost() {
  const { form, openForm } = useAdmin();
  if (!form) return null;
  const close = () => openForm(null);
  switch (form.type) {
    case 'client': return <ClientForm req={form} close={close} />;
    case 'gallery': return <GalleryForm req={form} close={close} />;
    case 'booking': return <BookingForm req={form} close={close} />;
    case 'invoice': return <InvoiceForm req={form} close={close} />;
    case 'inquiry': return <InquiryForm req={form} close={close} />;
  }
}

type Req<T extends FormRequest['type']> = { req: Extract<FormRequest, { type: T }>; close: () => void };

function ClientField({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const { db } = useAdmin();
  return (
    <Field label="Client" error={error}>
      {(p) => (
        <select {...p} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">Choose a client</option>
          {[...db.clients].sort((a, b) => a.name.localeCompare(b.name)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      )}
    </Field>
  );
}

function ClientForm({ req: { item, preset, onSaved }, close }: Req<'client'>) {
  const { db, add, patch, log, toast } = useAdmin();
  const f = useForm(
    { name: '', email: '', phone: '', address: '', status: 'Active' as Client['status'], notes: '', ...preset, ...item },
    (v) => ({
      name: v.name.trim() ? undefined : 'Enter a name.',
      email: checkEmail(v.email) ?? (db.clients.some((c) => c.id !== item?.id && c.email.toLowerCase() === v.email.trim().toLowerCase()) ? 'Another client already uses this email.' : undefined),
      phone: checkPhone(v.phone),
    }),
  );
  return (
    <Modal title={item ? 'Edit client' : 'New client'} onClose={close}>
      <form noValidate onSubmit={f.submit((v) => {
        const fields = { name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), address: v.address.trim(), status: v.status, notes: v.notes.trim() };
        if (item) {
          patch('clients', item.id, fields);
          toast('Client saved.');
        } else {
          const c: Client = { ...fields, id: id('c'), avatar: '', registered: todayISO(), lastLogin: '', galleryIds: [], bookingIds: [], invoiceIds: [] };
          add('clients', c);
          log('client', `New client: ${c.name}`, c.status);
          toast(`${c.name} added.`);
          if (onSaved) onSaved(c);
          else go(`clients/${c.id}`);
        }
        close();
      })}>
        <div className="adm-form">
          <Field label="Name" error={f.errors.name}>{(p) => <input {...p} value={f.values.name} onChange={(e) => f.set('name', e.target.value)} />}</Field>
          <div className="field-row">
            <Field label="Email" error={f.errors.email}>{(p) => <input {...p} type="email" value={f.values.email} onChange={(e) => f.set('email', e.target.value)} />}</Field>
            <Field label="Phone" error={f.errors.phone}>{(p) => <input {...p} type="tel" value={f.values.phone} onChange={(e) => f.set('phone', e.target.value)} />}</Field>
          </div>
          <Field label="Address">{(p) => <input {...p} value={f.values.address} onChange={(e) => f.set('address', e.target.value)} />}</Field>
          <Field label="Status">{(p) => <select {...p} value={f.values.status} onChange={(e) => f.set('status', e.target.value as Client['status'])}>{['Active', 'Pending', 'Inactive'].map((s) => <option key={s}>{s}</option>)}</select>}</Field>
          <Field label="Private notes">{(p) => <textarea {...p} value={f.values.notes} onChange={(e) => f.set('notes', e.target.value)} />}</Field>
        </div>
        <FormActions onCancel={close} save={item ? 'Save client' : 'Add client'} />
      </form>
    </Modal>
  );
}

function GalleryForm({ req: { item, preset }, close }: Req<'gallery'>) {
  const { db, add, patch, log, toast } = useAdmin();
  const s = db.settings;
  const f = useForm(
    {
      title: '', clientId: '', category: CATEGORIES[0], description: '', shootDate: todayISO(), status: 'Draft' as Gallery['status'],
      visibility: 'Private' as Gallery['visibility'], downloadPermission: s.galleryDownload, expirationDate: addDays(todayISO(), s.galleryExpiryDays),
      ...preset, ...item,
      selectionLimit: String(item?.selectionLimit ?? s.gallerySelectionLimit),
    },
    (v) => ({
      title: v.title.trim() ? undefined : 'Enter a title.',
      clientId: v.clientId ? undefined : 'Choose a client.',
      shootDate: v.shootDate ? undefined : 'Choose a date.',
      selectionLimit: /^\d+$/.test(v.selectionLimit) ? undefined : 'Enter a whole number. 0 means no limit.',
      expirationDate: !v.expirationDate || v.expirationDate >= v.shootDate ? undefined : 'Must be after the shoot date.',
    }),
  );
  const statuses: Gallery['status'][] = item?.status === 'Expired' ? ['Expired', 'Published', 'Draft', 'Private'] : ['Draft', 'Published', 'Private'];
  return (
    <Modal title={item ? 'Edit gallery' : 'New gallery'} onClose={close}>
      <form noValidate onSubmit={f.submit((v) => {
        const fields = {
          title: v.title.trim(), clientId: v.clientId, category: v.category, description: v.description.trim(), shootDate: v.shootDate, status: v.status,
          visibility: v.visibility, downloadPermission: v.downloadPermission, selectionLimit: Number(v.selectionLimit), expirationDate: v.expirationDate,
        };
        if (item) {
          patch('galleries', item.id, fields);
          const sel = db.selections.find((x) => x.galleryId === item.id);
          if (sel && sel.clientId !== v.clientId) patch('selections', sel.id, { clientId: v.clientId });
          const past = v.status === 'Published' && v.expirationDate && v.expirationDate < todayISO();
          toast(past ? 'Saved. The expiry date has passed, so it stays expired.' : 'Gallery saved.');
        } else {
          const g: Gallery = { ...fields, id: id('g'), cover: '', photos: [], createdAt: todayISO(), views: 0, downloads: 0 };
          add('galleries', g);
          log('gallery', `Gallery created: ${g.title}`, g.category);
          toast('Gallery created. Add photos next.');
          go(`galleries/${g.id}`);
        }
        close();
      })}>
        <div className="adm-form">
          <Field label="Title" error={f.errors.title}>{(p) => <input {...p} value={f.values.title} onChange={(e) => f.set('title', e.target.value)} />}</Field>
          <div className="field-row">
            <ClientField value={f.values.clientId} onChange={(v) => f.set('clientId', v)} error={f.errors.clientId} />
            <Field label="Category">{(p) => <select {...p} value={f.values.category} onChange={(e) => f.set('category', e.target.value as Category)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>}</Field>
          </div>
          <Field label="Description">{(p) => <textarea {...p} value={f.values.description} onChange={(e) => f.set('description', e.target.value)} />}</Field>
          <div className="field-row">
            <Field label="Shoot date" error={f.errors.shootDate}>{(p) => <input {...p} type="date" value={f.values.shootDate} onChange={(e) => f.set('shootDate', e.target.value)} />}</Field>
            <Field label="Expires" error={f.errors.expirationDate} hint="Leave empty to keep it open.">{(p) => <input {...p} type="date" value={f.values.expirationDate} onChange={(e) => f.set('expirationDate', e.target.value)} />}</Field>
          </div>
          <div className="field-row">
            <Field label="Status">{(p) => <select {...p} value={f.values.status} onChange={(e) => f.set('status', e.target.value as Gallery['status'])}>{statuses.map((x) => <option key={x}>{x}</option>)}</select>}</Field>
            <Field label="Who can open it">{(p) => <select {...p} value={f.values.visibility} onChange={(e) => f.set('visibility', e.target.value as Gallery['visibility'])}>{['Private', 'Password Protected', 'Public'].map((x) => <option key={x}>{x}</option>)}</select>}</Field>
          </div>
          <div className="field-row">
            <Field label="Downloads">{(p) => <select {...p} value={f.values.downloadPermission} onChange={(e) => f.set('downloadPermission', e.target.value as Gallery['downloadPermission'])}>{['None', 'Web Size', 'Full Resolution'].map((x) => <option key={x}>{x}</option>)}</select>}</Field>
            <Field label="Selection limit" error={f.errors.selectionLimit} hint="0 means no limit.">{(p) => <input {...p} inputMode="numeric" value={f.values.selectionLimit} onChange={(e) => f.set('selectionLimit', e.target.value)} />}</Field>
          </div>
        </div>
        <FormActions onCancel={close} save={item ? 'Save gallery' : 'Create gallery'} />
      </form>
    </Modal>
  );
}

function BookingForm({ req: { item, preset, onSaved }, close }: Req<'booking'>) {
  const { db, add, patch, log, toast } = useAdmin();
  const pct = db.settings.depositPercent;
  const f = useForm(
    {
      clientId: '', service: CATEGORIES[0], date: todayISO(), location: '', status: 'Pending' as Booking['status'], notes: '', ...preset, ...item,
      time: to24(item?.time ?? '10:00 AM'), price: item ? String(item.price) : '', deposit: item ? String(item.deposit) : '',
    },
    (v) => {
      const clash = v.status !== 'Cancelled' && db.bookings.find((b) => b.id !== item?.id && b.status !== 'Cancelled' && b.date === v.date && to24(b.time) === v.time);
      return {
        clientId: v.clientId ? undefined : 'Choose a client.',
        date: v.date ? undefined : 'Choose a date.',
        time: !v.time ? 'Choose a time.' : clash ? `${clash.clientName} is already booked then.` : undefined,
        location: v.location.trim() ? undefined : 'Enter a location.',
        price: money(v.price),
        deposit: money(v.deposit) ?? (Number(v.deposit) > Number(v.price) ? 'The deposit is more than the price.' : undefined),
      };
    },
  );
  return (
    <Modal title={item ? 'Edit booking' : 'New booking'} onClose={close}>
      <form noValidate onSubmit={f.submit((v) => {
        const fields = { clientId: v.clientId, service: v.service, date: v.date, time: to12(v.time), location: v.location.trim(), price: Number(v.price), deposit: Number(v.deposit), status: v.status, notes: v.notes.trim() };
        if (item) {
          patch('bookings', item.id, fields);
          toast('Booking saved.');
        } else {
          const b: Booking = { ...fields, id: id('b'), clientName: db.clients.find((c) => c.id === v.clientId)?.name ?? '' };
          add('bookings', b);
          log('booking', `Booking added for ${b.clientName}`, b.service);
          toast('Booking added.');
          onSaved?.(b);
        }
        close();
      })}>
        <div className="adm-form">
          <ClientField value={f.values.clientId} onChange={(v) => f.set('clientId', v)} error={f.errors.clientId} />
          <div className="field-row">
            <Field label="Service">{(p) => <select {...p} value={f.values.service} onChange={(e) => f.set('service', e.target.value as Category)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>}</Field>
            <Field label="Status">{(p) => <select {...p} value={f.values.status} onChange={(e) => f.set('status', e.target.value as Booking['status'])}>{['Pending', 'Confirmed', 'Completed', 'Cancelled'].map((x) => <option key={x}>{x}</option>)}</select>}</Field>
          </div>
          <div className="field-row">
            <Field label="Date" error={f.errors.date}>{(p) => <input {...p} type="date" value={f.values.date} onChange={(e) => f.set('date', e.target.value)} />}</Field>
            <Field label="Time" error={f.errors.time}>{(p) => <input {...p} type="time" value={f.values.time} onChange={(e) => f.set('time', e.target.value)} />}</Field>
          </div>
          <Field label="Location" error={f.errors.location}>{(p) => <input {...p} value={f.values.location} onChange={(e) => f.set('location', e.target.value)} />}</Field>
          <div className="field-row">
            <Field label="Price ($)" error={f.errors.price}>
              {(p) => (
                <input
                  {...p}
                  inputMode="decimal"
                  value={f.values.price}
                  onChange={(e) => f.set('price', e.target.value)}
                  onBlur={() => { if (!f.values.deposit && !money(f.values.price)) f.set('deposit', String(Math.round((Number(f.values.price) * pct) / 100))); }}
                />
              )}
            </Field>
            <Field label="Deposit ($)" error={f.errors.deposit} hint={`Fills in at ${pct}% of the price.`}>{(p) => <input {...p} inputMode="decimal" value={f.values.deposit} onChange={(e) => f.set('deposit', e.target.value)} />}</Field>
          </div>
          <Field label="Notes">{(p) => <textarea {...p} value={f.values.notes} onChange={(e) => f.set('notes', e.target.value)} />}</Field>
        </div>
        <FormActions onCancel={close} save={item ? 'Save booking' : 'Add booking'} />
      </form>
    </Modal>
  );
}

function InvoiceForm({ req: { item, preset }, close }: Req<'invoice'>) {
  const { db, add, patch, log, toast } = useAdmin();
  const base = { ...preset, ...item };
  const [lines, setLines] = useState(() =>
    base.items
      ? base.items.map((l) => ({ key: id('l'), label: l.label, qty: String(l.qty), price: String(l.price) }))
      : [{ key: id('l'), label: '', qty: '1', price: '' }],
  );
  const total = lines.reduce((n, l) => n + (Number(l.qty) || 0) * (Number(l.price) || 0), 0);
  const f = useForm(
    { clientId: '', description: '', issueDate: todayISO(), dueDate: addDays(todayISO(), db.settings.paymentTermsDays), status: 'Pending' as Invoice['status'], ...base },
    (v) => ({
      clientId: v.clientId ? undefined : 'Choose a client.',
      description: v.description.trim() ? undefined : 'Enter a description.',
      issueDate: v.issueDate ? undefined : 'Choose a date.',
      dueDate: !v.dueDate ? 'Choose a date.' : v.dueDate < v.issueDate ? 'Must be on or after the issue date.' : undefined,
      lines: lines.every((l) => l.label.trim() && wholeQty(l.qty) && !money(l.price)) ? undefined : 'Each line needs a description, a whole quantity and a price.',
    }),
  );
  const edit = (key: string, changes: Partial<(typeof lines)[number]>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...changes } : l)));
  const bad = !!f.errors.lines;
  return (
    <Modal title={item ? `Edit ${invoiceNo(item.orderId)}` : 'New invoice'} onClose={close}>
      <form noValidate onSubmit={f.submit((v) => {
        const items = lines.map((l) => ({ label: l.label.trim(), qty: Number(l.qty), price: Number(l.price) }));
        const fields = { clientId: v.clientId, description: v.description.trim(), issueDate: v.issueDate, dueDate: v.dueDate, status: v.status, items, amount: items.reduce((n, l) => n + l.qty * l.price, 0) };
        if (item) {
          patch('invoices', item.id, fields);
          toast('Invoice saved.');
        } else {
          const next = Math.max(1000, ...db.invoices.map((i) => Number(i.orderId.replace(/\D/g, '')) || 0)) + 1;
          const inv: Invoice = { ...fields, id: id('inv'), orderId: `ORD-${next}` };
          add('invoices', inv);
          log('payment', `Invoice ${invoiceNo(inv.orderId)} created`, `${inv.description}, ${fmtMoney(inv.amount)}`);
          toast(`${invoiceNo(inv.orderId)} created.`);
          go(`orders/${inv.id}`);
        }
        close();
      })}>
        <div className="adm-form">
          <ClientField value={f.values.clientId} onChange={(v) => f.set('clientId', v)} error={f.errors.clientId} />
          <Field label="Description" error={f.errors.description}>{(p) => <input {...p} value={f.values.description} onChange={(e) => f.set('description', e.target.value)} />}</Field>
          <div className="field-row">
            <Field label="Issued" error={f.errors.issueDate}>{(p) => <input {...p} type="date" value={f.values.issueDate} onChange={(e) => f.set('issueDate', e.target.value)} />}</Field>
            <Field label="Due" error={f.errors.dueDate}>{(p) => <input {...p} type="date" value={f.values.dueDate} onChange={(e) => f.set('dueDate', e.target.value)} />}</Field>
          </div>
          <fieldset className="adm-lines">
            <legend>Line items (description, quantity, unit price)</legend>
            {lines.map((l, i) => (
              <div key={l.key} className="adm-line field">
                <input aria-label={`Line ${i + 1} description`} placeholder="Description" value={l.label} aria-invalid={bad && !l.label.trim()} onChange={(e) => edit(l.key, { label: e.target.value })} />
                <input aria-label={`Line ${i + 1} quantity`} inputMode="numeric" value={l.qty} aria-invalid={bad && !wholeQty(l.qty)} onChange={(e) => edit(l.key, { qty: e.target.value })} />
                <input aria-label={`Line ${i + 1} unit price`} inputMode="decimal" placeholder="0" value={l.price} aria-invalid={bad && !!money(l.price)} onChange={(e) => edit(l.key, { price: e.target.value })} />
                <button type="button" className="adm-icon" aria-label={`Remove line ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}><I.trash size={16} /></button>
              </div>
            ))}
            {bad && <p className="field__error" role="alert">{f.errors.lines}</p>}
            <div className="adm-lines__foot">
              <Button icon="plus" kind="text" onClick={() => setLines((ls) => [...ls, { key: id('l'), label: '', qty: '1', price: '' }])}>Add line</Button>
              <span>Total <strong>{fmtMoney(total)}</strong></span>
            </div>
          </fieldset>
          <Field label="Status" hint="Unpaid invoices turn overdue on their own once the due date passes.">
            {(p) => <select {...p} value={f.values.status === 'Overdue' ? 'Pending' : f.values.status} onChange={(e) => f.set('status', e.target.value as Invoice['status'])}>{['Draft', 'Pending', 'Paid'].map((x) => <option key={x}>{x}</option>)}</select>}
          </Field>
        </div>
        <FormActions onCancel={close} save={item ? 'Save invoice' : 'Create invoice'} />
      </form>
    </Modal>
  );
}

function InquiryForm({ req: { item }, close }: Req<'inquiry'>) {
  const { add, patch, log, toast } = useAdmin();
  const f = useForm(
    { name: '', email: '', phone: '', service: CATEGORIES[0] as Inquiry['service'], message: '', ...item },
    (v) => ({ name: v.name.trim() ? undefined : 'Enter a name.', email: checkEmail(v.email), phone: checkPhone(v.phone), message: v.message.trim() ? undefined : 'Write down what they asked for.' }),
  );
  return (
    <Modal title={item ? 'Edit inquiry' : 'Log an inquiry'} onClose={close}>
      <form noValidate onSubmit={f.submit((v) => {
        const fields = { name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), service: v.service, message: v.message.trim() };
        if (item) patch('inquiries', item.id, fields);
        else {
          add('inquiries', { ...fields, id: id('q'), date: todayISO(), status: 'New', notes: '' });
          log('inquiry', `New inquiry from ${fields.name}`, fields.service);
        }
        toast(item ? 'Inquiry saved.' : 'Inquiry logged.');
        close();
      })}>
        <div className="adm-form">
          <Field label="Name" error={f.errors.name}>{(p) => <input {...p} value={f.values.name} onChange={(e) => f.set('name', e.target.value)} />}</Field>
          <div className="field-row">
            <Field label="Email" error={f.errors.email}>{(p) => <input {...p} type="email" value={f.values.email} onChange={(e) => f.set('email', e.target.value)} />}</Field>
            <Field label="Phone" error={f.errors.phone}>{(p) => <input {...p} type="tel" value={f.values.phone} onChange={(e) => f.set('phone', e.target.value)} />}</Field>
          </div>
          <Field label="Type of session">{(p) => <select {...p} value={f.values.service} onChange={(e) => f.set('service', e.target.value as Inquiry['service'])}>{[...CATEGORIES, 'Other'].map((c) => <option key={c}>{c}</option>)}</select>}</Field>
          <Field label="Message" error={f.errors.message}>{(p) => <textarea {...p} value={f.values.message} onChange={(e) => f.set('message', e.target.value)} />}</Field>
        </div>
        <FormActions onCancel={close} save={item ? 'Save inquiry' : 'Log inquiry'} />
      </form>
    </Modal>
  );
}
