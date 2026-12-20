import { useState } from 'react';
import { plural } from '../lib/format';
import { go, href } from '../lib/router';
import { Badge, Button, Empty, Field, FormActions, Img, matches, Modal, PageHead, Pager, SearchInput, Tabs, useForm, usePage } from '../ui';
import { dayOf, plainDay, shortDay } from '../../lib/studioTime';
import { ask, explain, sign, supabase, useLoad, type Row } from '../../lib/supabase';
import { GALLERY, nameOf, SELECTION, Show, useLive, type Person } from './shared';

type Card = Row<'galleries'> & { profiles: Person; photos: { count: number }[]; cover: { thumb_path: string } | null; photo_selections: { status: string } | null };
type Tab = 'all' | keyof typeof GALLERY;

export function Galleries() {
  const { news } = useLive();
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const load = useLoad(async () => {
    const rows = (await ask(supabase.from('galleries').select('*, profiles(full_name, email), photos!photos_gallery_id_fkey(count), cover:photos!galleries_cover_photo_id_fkey(thumb_path), photo_selections(status)').order('created_at', { ascending: false }).limit(1000))) as unknown as Card[];
    return { rows, urls: await sign('previews', rows.map((g) => g.cover?.thumb_path)) };
  }, [news]);
  const rows = (load.data?.rows ?? []).filter((g) => (tab === 'all' || g.status === tab) && matches(q, g.title, nameOf(g.profiles)));
  const paged = usePage(rows, 12, tab + q);
  const count = (t: Tab) => (load.data?.rows ?? []).filter((g) => t === 'all' || g.status === t).length;
  return (
    <>
      <PageHead title="Galleries" lede="Only the client you choose can open a gallery, and only once it is published.">
        <Button kind="solid" icon="plus" onClick={() => setAdding(true)}>New gallery</Button>
      </PageHead>
      <Show from={load}>
        {({ urls }) => (
          <>
            <div className="adm-tools">
              <Tabs<Tab> label="Filter by status" value={tab} onChange={setTab} options={[{ value: 'all', label: 'All', count: count('all') }, ...(Object.keys(GALLERY) as (keyof typeof GALLERY)[]).map((k) => ({ value: k, label: GALLERY[k], count: count(k) }))]} />
              <div className="adm-tools__right"><SearchInput label="Search galleries" value={q} onChange={setQ} /></div>
            </div>
            {rows.length ? (
              <>
                <ul className="adm-galleries">
                  {paged.slice.map((g) => (
                    <li key={g.id}>
                      <a href={href(`galleries/${g.id}`)}><Img src={g.cover ? urls[g.cover.thumb_path] : ''} alt="" /><h2 className="title-s">{g.title}</h2></a>
                      <p>{nameOf(g.profiles)}</p>
                      <div className="adm-galleries__foot">
                        <Badge status={g.expires_on && g.expires_on < dayOf(new Date()) ? 'Expired' : GALLERY[g.status as keyof typeof GALLERY]} />
                        <span>{plural(g.photos[0].count, 'photo')}{g.photo_selections && g.photo_selections.status !== 'draft' && `, selection ${SELECTION[g.photo_selections.status as keyof typeof SELECTION].toLowerCase()}`}</span>
                      </div>
                    </li>
                  ))}
                </ul>
                <Pager {...paged} />
              </>
            ) : <Empty icon="gallery" title={q || tab !== 'all' ? 'No galleries match' : 'No galleries yet'}>{!q && tab === 'all' && 'Make one for a client, add photos, then publish it.'}</Empty>}
          </>
        )}
      </Show>
      {adding && <GalleryForm onClose={() => setAdding(false)} onSaved={(id) => go(`galleries/${id}`)} />}
    </>
  );
}

/** Makes a gallery, or edits `item`. */
export function GalleryForm({ item, clientId, onClose, onSaved }: { item?: Row<'galleries'>; clientId?: string; onClose: () => void; onSaved: (id: string) => void }) {
  const lists = useLoad(async () => {
    const [people, roles, services, bookings] = await Promise.all([
      ask(supabase.from('profiles').select('id, full_name, email').order('full_name').limit(1000)),
      ask(supabase.from('user_roles').select('user_id').eq('role', 'admin')),
      ask(supabase.from('services').select('*').order('position')),
      ask(supabase.from('bookings').select('id, client_id, service_id, starts_at, services(title)').or(`status.in.(confirmed,completed)${item?.booking_id ? `,id.eq.${item.booking_id}` : ''}`).order('starts_at', { ascending: false }).limit(1000)),
    ]);
    return { people: people.filter((p) => !roles.some((r) => r.user_id === p.id)), services, bookings };
  }, []);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const f = useForm({
    client_id: item?.client_id ?? clientId ?? '', booking_id: item?.booking_id ?? '', service_id: item?.service_id ?? '', title: item?.title ?? '', description: item?.description ?? '',
    shoot_date: item?.shoot_date ?? '', expires_on: item?.expires_on ?? '', select_by: item?.select_by ?? '', limit: item?.selection_limit?.toString() ?? '',
  }, (v) => ({
    client_id: v.client_id ? undefined : 'Choose a client.', title: v.title.trim() ? undefined : 'Enter a title.',
    limit: !v.limit || /^[1-9]\d{0,3}$/.test(v.limit) ? undefined : 'Enter a whole number, or leave it empty.',
    select_by: v.select_by && v.expires_on && v.select_by > v.expires_on ? 'This is after the gallery closes.' : undefined,
  }));
  const v = f.values;
  const services = lists.data?.services ?? [];
  const limitOf = (id: string) => services.find((s) => s.id === id)?.selection_limit?.toString() ?? '';
  const save = f.submit(async () => {
    setBusy(true);
    setError('');
    const row = {
      booking_id: v.booking_id || null, service_id: v.service_id || null, title: v.title.trim(), description: v.description.trim(),
      shoot_date: v.shoot_date || null, expires_on: v.expires_on || null, select_by: v.select_by || null, selection_limit: v.limit ? +v.limit : null,
    };
    try {
      const saved = item
        ? await ask(supabase.from('galleries').update(row).eq('id', item.id).select('id').single())
        : await ask(supabase.from('galleries').insert({ ...row, client_id: v.client_id }).select('id').single());
      onSaved(saved.id);
      onClose();
    } catch (e) { setError(explain(e)); setBusy(false); }
  });
  return (
    <Modal title={item ? 'Edit gallery' : 'New gallery'} onClose={onClose}>
      <form noValidate onSubmit={save}>
        <div className="adm-form">
          {(error || lists.error) && <p className="field__error" role="alert">{error || lists.error}</p>}
          <Field label="Client" error={f.errors.client_id} hint={item ? 'A gallery stays with its client.' : undefined}>
            {(p) => (
              <select {...p} disabled={!!item} value={v.client_id} onChange={(e) => { f.set('client_id', e.target.value); f.set('booking_id', ''); }}>
                <option value="">Choose a client</option>
                {lists.data?.people.map((c) => <option key={c.id} value={c.id}>{c.full_name ? `${c.full_name}, ${c.email}` : c.email}</option>)}
              </select>
            )}
          </Field>
          <Field label="Booking (optional)">
            {(p) => (
              <select {...p} value={v.booking_id} disabled={!v.client_id} onChange={(e) => {
                const b = lists.data?.bookings.find((x) => x.id === e.target.value);
                f.setValues((s) => ({ ...s, booking_id: e.target.value, ...(b && { service_id: b.service_id, shoot_date: dayOf(b.starts_at), limit: s.limit || limitOf(b.service_id) }) }));
              }}>
                <option value="">None</option>
                {lists.data?.bookings.filter((b) => b.client_id === v.client_id).map((b) => <option key={b.id} value={b.id}>{(b.services as { title: string }).title}, {shortDay(b.starts_at)}</option>)}
              </select>
            )}
          </Field>
          <Field label="Title" error={f.errors.title}>{(p) => <input {...p} maxLength={120} value={v.title} onChange={(e) => f.set('title', e.target.value)} />}</Field>
          <div className="field-row">
            <Field label="Type of session">
              {(p) => (
                <select {...p} value={v.service_id} onChange={(e) => f.setValues((s) => ({ ...s, service_id: e.target.value, limit: s.limit || limitOf(e.target.value) }))}>
                  <option value="">Not set</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                </select>
              )}
            </Field>
            <Field label="Shot on">{(p) => <input {...p} type="date" value={v.shoot_date} onChange={(e) => f.set('shoot_date', e.target.value)} />}</Field>
          </div>
          <Field label="Note to the client (optional)">{(p) => <textarea {...p} rows={3} maxLength={2000} value={v.description} onChange={(e) => f.set('description', e.target.value)} />}</Field>
          <div className="field-row">
            <Field label="Photos they can select" error={f.errors.limit} hint="Leave empty for no limit.">{(p) => <input {...p} inputMode="numeric" value={v.limit} onChange={(e) => f.set('limit', e.target.value)} />}</Field>
            <Field label="Choose by (optional)" error={f.errors.select_by}>{(p) => <input {...p} type="date" value={v.select_by} onChange={(e) => f.set('select_by', e.target.value)} />}</Field>
          </div>
          <Field label="Last day open (optional)" hint={v.expires_on ? `Photos can be opened until the end of ${plainDay(v.expires_on)}.` : 'Leave empty to keep it open.'}>{(p) => <input {...p} type="date" value={v.expires_on} onChange={(e) => f.set('expires_on', e.target.value)} />}</Field>
        </div>
        <FormActions onCancel={onClose} save={busy ? 'Saving…' : item ? 'Save changes' : 'Make gallery'} />
      </form>
    </Modal>
  );
}
