import { useState } from 'react';
import { I } from '../icons';
import { fmtBytes, plural } from '../lib/format';
import { go, href } from '../lib/router';
import { useAdmin } from '../store';
import { Badge, Button, Empty, Field, Img, Menu, Modal, PageHead, Section, Select, Stat, Tabs } from '../ui';
import { dayOf, plainDay } from '../../lib/studioTime';
import { ask, askAll, sign, supabase, useLoad, type Row } from '../../lib/supabase';
import { GalleryForm } from './Galleries';
import { GALLERY, nameOf, SELECTION, Show, useDo, useLive, type Person } from './shared';
import { filesOf, ReplaceButton, Uploader } from './Uploader';

type Photo = Row<'photos'> & { thumb: string };
interface Data {
  g: (Row<'galleries'> & { profiles: Person; photo_selections: { id: string; status: string; selection_items: { photo_id: string }[] } | null }) | null;
  albums: Row<'albums'>[];
  photos: Photo[];
}

/** Deletes the rows first: a file without a row cannot be reached by anyone but the photographer. */
async function dropFiles(photos: Row<'photos'>[]) {
  for (const bucket of ['previews', 'originals'] as const) {
    const paths = photos.flatMap((p) => filesOf(p)[bucket]);
    for (let i = 0; i < paths.length; i += 500) await ask(supabase.storage.from(bucket).remove(paths.slice(i, i + 500)));
  }
}

export function GalleryPage({ id }: { id: string }) {
  const { news } = useLive();
  const load = useLoad(async (): Promise<Data> => {
    const [g, albums, photos] = await Promise.all([
      ask(supabase.from('galleries').select('*, profiles(full_name, email), photo_selections(id, status, selection_items(photo_id))').eq('id', id).maybeSingle()) as unknown as Promise<Data['g']>,
      ask(supabase.from('albums').select('*').eq('gallery_id', id).order('position')),
      askAll((a, b) => supabase.from('photos').select('*').eq('gallery_id', id).order('position').order('file_name').order('id').range(a, b)),
    ]);
    const urls = await sign('previews', photos.map((p) => p.thumb_path));
    return { g, albums, photos: photos.map((p) => ({ ...p, thumb: urls[p.thumb_path] })) };
  }, [id, news]);
  return <Show from={load}>{(d) => d.g ? <Open {...d} g={d.g} reload={load.reload} /> : <Empty icon="gallery" title="Gallery not found" action={<a className="adm-link" href={href('galleries')}>All galleries</a>}>It may have been deleted.</Empty>}</Show>;
}

function Open({ g, albums, photos, reload }: { g: NonNullable<Data['g']>; albums: Data['albums']; photos: Photo[]; reload: () => void }) {
  const { confirm, toast } = useAdmin();
  const run = useDo();
  const [view, setView] = useState('all');
  const [picked, setPicked] = useState<string[]>([]);
  const [open, setOpen] = useState('');
  const [form, setForm] = useState<'edit' | 'upload' | 'album' | Row<'albums'> | null>(null);
  const selection = g.photo_selections;
  const chosen = new Set(selection?.selection_items.map((i) => i.photo_id));
  const album = albums.find((a) => a.id === view);
  const shown = photos.filter((p) => (view === 'chosen' ? chosen.has(p.id) : view === 'waiting' ? !p.approved_at : album ? p.album_id === album.id : true));
  const marked = shown.filter((p) => picked.includes(p.id));
  const approved = photos.filter((p) => p.approved_at).length;
  const at = shown.findIndex((p) => p.id === open);

  const change = async (work: () => Promise<unknown>, done: string) => { if (await run(work, done)) { setPicked([]); reload(); } };
  const edit = (rows: Photo[], values: Partial<Row<'photos'>>, done: string) =>
    change(() => ask(supabase.from('photos').update(values).in('id', rows.map((p) => p.id))), done);
  const approve = (rows: Photo[], on: boolean) => edit(rows, { approved_at: on ? new Date().toISOString() : null }, on ? `${plural(rows.length, 'photo')} ready for the client to download.` : 'Downloads closed for these photos.');
  const remove = (rows: Photo[]) => confirm({
    title: `Delete ${plural(rows.length, 'photo')}?`, body: <p>The files are deleted for good, for you and the client.</p>, action: 'Delete',
    onConfirm: () => change(async () => { await ask(supabase.from('photos').delete().in('id', rows.map((p) => p.id))); setOpen(''); await dropFiles(rows); }, `${plural(rows.length, 'photo')} deleted.`),
  });
  const setStatus = (status: keyof typeof GALLERY, done: string) => change(() => ask(supabase.from('galleries').update({ status }).eq('id', g.id)), done);
  const publish = () => (photos.length ? setStatus('published', `Published. ${nameOf(g.profiles)} has been told.`) : toast('Add at least one photo first.', 'error'));
  const published = g.status === 'published';
  const expired = !!g.expires_on && g.expires_on < dayOf(new Date());

  return (
    <>
      <PageHead title={g.title} back={{ href: href('galleries'), label: 'Galleries' }} lede={g.description}>
        <Button icon="upload" kind={photos.length ? 'ghost' : 'solid'} onClick={() => setForm('upload')}>Upload photos</Button>
        {!published && <Button kind={photos.length ? 'solid' : 'ghost'} onClick={publish}>Publish</Button>}
        <Menu label="More actions" items={[
          { label: 'Edit details', icon: 'edit', onSelect: () => setForm('edit') },
          { label: 'New album', icon: 'plus', onSelect: () => setForm('album') },
          published && { label: 'Unpublish', icon: 'eye', onSelect: () => setStatus('draft', 'The client can no longer open it.') },
          g.status !== 'archived' && { label: 'Archive', icon: 'gallery', onSelect: () => setStatus('archived', 'Archived. The client can no longer open it.') },
          { label: 'Delete gallery', icon: 'trash', danger: true, onSelect: () => confirm({
            title: 'Delete this gallery?', body: <p>“{g.title}”, its {plural(photos.length, 'photo')} and the client’s selection are deleted for good.</p>, action: 'Delete gallery',
            onConfirm: async () => { if (await run(async () => { await ask(supabase.from('galleries').delete().eq('id', g.id)); await dropFiles(photos); }, 'Gallery deleted.')) go('galleries'); },
          }) },
        ]} />
      </PageHead>
      <div className="adm-stats">
        <Stat icon="camera" label="Photos" value={photos.length} note={fmtBytes(photos.reduce((n, p) => n + p.bytes, 0))} />
        <Stat icon="selections" label="Client picks" value={chosen.size} note={g.selection_limit ? `of ${g.selection_limit} allowed` : 'no limit'} />
        <Stat icon="download" label="Ready to download" value={approved} note={approved ? `of ${photos.length}` : 'none approved yet'} />
        <Stat icon="gallery" label="Albums" value={albums.length} />
      </div>
      <div className="adm-split is-aside">
        <div className="adm-card">
          <div className="adm-tools">
            <Tabs label="Photos to show" value={view} onChange={(v) => { setView(v); setPicked([]); }} options={[
              { value: 'all', label: 'All', count: photos.length }, { value: 'chosen', label: 'Client picks', count: chosen.size }, { value: 'waiting', label: 'Not approved', count: photos.length - approved },
              ...albums.map((a) => ({ value: a.id, label: a.title, count: photos.filter((p) => p.album_id === a.id).length })),
            ]} />
            {album && <Button kind="text" icon="edit" onClick={() => setForm(album)}>Edit album</Button>}
          </div>
          {shown.length > 0 && (
            <div className="adm-bulk" role="region" aria-label="Chosen photos">
              <strong>{marked.length} chosen</strong>
              <Button kind="text" onClick={() => setPicked(marked.length === shown.length ? [] : shown.map((p) => p.id))}>{marked.length === shown.length ? 'Clear' : 'Choose all'}</Button>
              {marked.length > 0 && (
                <>
                  <Button kind="text" icon="check" onClick={() => approve(marked, !marked.every((p) => p.approved_at))}>{marked.every((p) => p.approved_at) ? 'Close downloads' : 'Approve for download'}</Button>
                  {albums.length > 0 && <Select label="Move to album" value="" options={[{ value: '', label: 'Move to album' }, ...albums.map((a) => ({ value: a.id, label: a.title })), { value: 'none', label: 'No album' }]} onChange={(a) => { if (a) edit(marked, { album_id: a === 'none' ? null : a }, 'Photos moved.'); }} />}
                  <Button kind="text" icon="trash" onClick={() => remove(marked)}>Delete</Button>
                </>
              )}
            </div>
          )}
          {shown.length ? (
            <ul className="adm-sheet">
              {shown.map((p) => (
                <li key={p.id} className={picked.includes(p.id) ? 'is-picked' : ''}>
                  <button type="button" className="adm-sheet__open" aria-label={`Open ${p.file_name}`} onClick={() => setOpen(p.id)}><Img src={p.thumb} alt="" /></button>
                  <input type="checkbox" aria-label={`Choose ${p.file_name}`} checked={picked.includes(p.id)} onChange={() => setPicked((ids) => (ids.includes(p.id) ? ids.filter((x) => x !== p.id) : [...ids, p.id]))} />
                  <div className="adm-sheet__cap"><span>{p.file_name}</span><small>{[p.id === g.cover_photo_id && 'Cover', chosen.has(p.id) && 'Client pick', p.approved_at && 'Approved'].filter(Boolean).join(', ') || fmtBytes(p.bytes)}</small></div>
                </li>
              ))}
            </ul>
          ) : <Empty icon="image" title={photos.length ? 'No photos in this view' : 'No photos yet'} action={!photos.length && <Button kind="solid" icon="upload" onClick={() => setForm('upload')}>Upload photos</Button>} />}
        </div>
        <Section title="Details" action={<Button kind="text" icon="edit" onClick={() => setForm('edit')}>Edit</Button>}>
          <dl className="adm-facts">
            <div><dt>Status</dt><dd><Badge status={expired ? 'Expired' : GALLERY[g.status as keyof typeof GALLERY]} /></dd></div>
            <div><dt>Client</dt><dd><a href={href(`clients/${g.client_id}`)}>{nameOf(g.profiles)}</a></dd></div>
            {g.booking_id && <div><dt>Booking</dt><dd><a href={href(`bookings/${g.booking_id}`)}>Open booking</a></dd></div>}
            <div><dt>Shot on</dt><dd>{g.shoot_date ? plainDay(g.shoot_date) : 'Not set'}</dd></div>
            <div><dt>Choose by</dt><dd>{g.select_by ? plainDay(g.select_by) : 'No deadline'}</dd></div>
            <div><dt>Open until</dt><dd>{g.expires_on ? plainDay(g.expires_on) : 'No end date'}</dd></div>
            <div><dt>Selection</dt><dd>{selection ? <a href={href(`selections/${selection.id}`)}>{SELECTION[selection.status as keyof typeof SELECTION]}</a> : 'Not started'}</dd></div>
          </dl>
        </Section>
      </div>

      {at >= 0 && (
        <Look key={shown[at].id} p={shown[at]} place={`${at + 1} of ${shown.length}`} isCover={shown[at].id === g.cover_photo_id} album={album} step={(n) => setOpen(shown[(at + n + shown.length) % shown.length].id)} onClose={() => setOpen('')}
          onApprove={() => approve([shown[at]], !shown[at].approved_at)} onDelete={() => remove([shown[at]])} reload={reload}
          onCover={() => change(() => ask(supabase.from('galleries').update({ cover_photo_id: shown[at].id }).eq('id', g.id)), 'Cover changed.')}
          onAlbumCover={() => change(() => ask(supabase.from('albums').update({ cover_photo_id: shown[at].id }).eq('id', album!.id)), 'Album cover changed.')} />
      )}
      {form === 'edit' && <GalleryForm item={g} onClose={() => setForm(null)} onSaved={() => { toast('Gallery saved.'); reload(); }} />}
      {form === 'upload' && <Uploader gallery={g.id} album={album} from={photos.length ? Math.max(...photos.map((p) => p.position)) + 1 : 0} onClose={() => { setForm(null); reload(); }} />}
      {form === 'album' && <AlbumForm gallery={g.id} position={albums.length ? Math.max(...albums.map((a) => a.position)) + 1 : 0} onClose={() => setForm(null)} saved={reload} />}
      {form && typeof form === 'object' && <AlbumForm gallery={g.id} item={form} position={form.position} onClose={() => setForm(null)} saved={reload} onDeleted={() => setView('all')} />}
    </>
  );
}

function Look({ p, place, isCover, album, step, onClose, onApprove, onCover, onAlbumCover, onDelete, reload }: {
  p: Photo; place: string; isCover: boolean; album?: Row<'albums'>; step: (n: 1 | -1) => void; onClose: () => void; onApprove: () => void; onCover: () => void; onAlbumCover: () => void; onDelete: () => void; reload: () => void;
}) {
  const large = useLoad(async () => (await sign('previews', [p.preview_path]))[p.preview_path], [p.preview_path]);
  return (
    <Modal title={p.file_name} size="wide" onClose={onClose} onKey={(k) => { if (k === 'ArrowRight') step(1); if (k === 'ArrowLeft') step(-1); }}>
      <div className="adm-viewer">
        <button type="button" className="round" aria-label="Previous photo" onClick={() => step(-1)}><I.chevronLeft /></button>
        <Img src={large.data ?? p.thumb} alt={p.file_name} eager />
        <button type="button" className="round" aria-label="Next photo" onClick={() => step(1)}><I.chevronRight /></button>
      </div>
      <div className="adm-modal__foot">
        <span className="caption adm-viewer__meta">{place}, {p.width} × {p.height}, {fmtBytes(p.bytes)}</span>
        <ReplaceButton photo={p} done={reload} />
        <Button disabled={isCover} onClick={onCover}>{isCover ? 'Current cover' : 'Use as cover'}</Button>
        {album && album.cover_photo_id !== p.id && <Button onClick={onAlbumCover}>Use as album cover</Button>}
        <Button kind="danger" onClick={onDelete}>Delete</Button>
        <Button kind={p.approved_at ? 'ghost' : 'solid'} onClick={onApprove}>{p.approved_at ? 'Close download' : 'Approve for download'}</Button>
      </div>
    </Modal>
  );
}

function AlbumForm({ gallery, item, position, onClose, saved, onDeleted }: { gallery: string; item?: Row<'albums'>; position: number; onClose: () => void; saved: () => void; onDeleted?: () => void }) {
  const run = useDo();
  const [title, setTitle] = useState(item?.title ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const finish = async (work: () => Promise<unknown>, done: string) => { const ok = await run(work, done); if (ok) { saved(); onClose(); } return ok; };
  return (
    <Modal title={item ? 'Edit album' : 'New album'} size="small" onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        const row = { title: title.trim(), description: description.trim() };
        finish(() => ask(item ? supabase.from('albums').update(row).eq('id', item.id) : supabase.from('albums').insert({ ...row, gallery_id: gallery, position })), 'Album saved.');
      }}>
        <div className="adm-form">
          <Field label="Title">{(p) => <input {...p} required pattern=".*\S.*" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
          <Field label="Description (optional)">{(p) => <textarea {...p} rows={3} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
          {item && <p className="adm-hint">Deleting an album keeps its photos in the gallery.</p>}
        </div>
        <div className="adm-modal__foot">
          {item && <Button kind="danger" onClick={async () => { if (await finish(() => ask(supabase.from('albums').delete().eq('id', item.id)), 'Album deleted.')) onDeleted?.(); }}>Delete album</Button>}
          <Button onClick={onClose}>Cancel</Button>
          <Button kind="solid" type="submit">Save album</Button>
        </div>
      </form>
    </Modal>
  );
}
