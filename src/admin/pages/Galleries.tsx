import { useEffect, useRef, useState, type DragEvent } from 'react';
import type { Gallery, PhotoItem } from '../data/types';
import { I } from '../icons';
import { fmtBytes, fmtDate, id as newId, plural, thumb, todayISO } from '../lib/format';
import { go, href } from '../lib/router';
import { useAdmin, withoutGallery } from '../store';
import { Badge, Button, Empty, Img, matches, Menu, Meter, Modal, PageHead, Pager, SearchInput, Section, Select, Stat, statusTabs, Tabs, usePage } from '../ui';

const STATUSES = ['Published', 'Draft', 'Private', 'Expired'] as const;
const SORTS = {
  newest: { label: 'Newest first', by: (a: Gallery, b: Gallery) => b.shootDate.localeCompare(a.shootDate) },
  oldest: { label: 'Oldest first', by: (a: Gallery, b: Gallery) => a.shootDate.localeCompare(b.shootDate) },
  title: { label: 'Title', by: (a: Gallery, b: Gallery) => a.title.localeCompare(b.title) },
  views: { label: 'Most viewed', by: (a: Gallery, b: Gallery) => b.views - a.views },
};
type SortKey = keyof typeof SORTS;

function useDeleteGallery() {
  const { confirm, update, toast } = useAdmin();
  return (g: Gallery, after?: () => void) =>
    confirm({
      title: 'Delete this gallery?',
      body: <p>“{g.title}” and its {plural(g.photos.length, 'photo')} will be removed, along with any client selections. It cannot be undone.</p>,
      action: 'Delete gallery',
      onConfirm: () => { update((d) => withoutGallery(d, g.id)); toast('Gallery deleted.'); after?.(); },
    });
}

/** Publishing needs at least one photo. Returns whether it went through. */
function usePublish() {
  const { patch, log, toast } = useAdmin();
  return (g: Gallery) => {
    if (g.status === 'Published') {
      patch('galleries', g.id, { status: 'Draft' });
      toast('Gallery moved back to draft.');
    } else if (!g.photos.length) {
      toast('Add at least one photo before publishing.', 'error');
    } else if (g.expirationDate && g.expirationDate < todayISO()) {
      toast('This gallery has expired. Edit the expiry date first.', 'error');
    } else {
      patch('galleries', g.id, { status: 'Published' });
      log('gallery', `Gallery published: ${g.title}`, plural(g.photos.length, 'photo'));
      toast('Gallery published.');
    }
  };
}

export function Galleries() {
  const { db, openForm } = useAdmin();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'All' | Gallery['status']>('All');
  const [category, setCategory] = useState('All categories');
  const [sort, setSort] = useState<SortKey>('newest');
  const del = useDeleteGallery();
  const publish = usePublish();
  const nameOf = (cid: string) => db.clients.find((c) => c.id === cid)?.name ?? '';
  const rows = db.galleries
    .filter((g) => (status === 'All' || g.status === status) && (category === 'All categories' || g.category === category) && matches(q, g.title, nameOf(g.clientId), g.description))
    .sort(SORTS[sort].by);
  const paged = usePage(rows, 9, status + category + sort + q);
  const sum = (of: (g: Gallery) => number) => db.galleries.reduce((n, g) => n + of(g), 0);
  const top = [...db.galleries].sort(SORTS.views.by)[0];
  const categories = ['All categories', ...new Set(db.galleries.map((g) => g.category))];

  return (
    <>
      <PageHead title="Galleries" lede="Finished sets, ready to share with clients.">
        <Button kind="solid" icon="plus" onClick={() => openForm({ type: 'gallery' })}>New gallery</Button>
      </PageHead>
      <div className="adm-stats">
        <Stat icon="gallery" label="Galleries" value={db.galleries.length} note={`${db.galleries.filter((g) => g.status === 'Published').length} published`} />
        <Stat icon="camera" label="Photos" value={sum((g) => g.photos.length)} note={fmtBytes(sum((g) => g.photos.reduce((n, p) => n + p.size, 0)))} />
        <Stat icon="eye" label="Views" value={sum((g) => g.views).toLocaleString('en-CA')} note={top ? `most on ${top.title}` : undefined} />
        <Stat icon="download" label="Downloads" value={sum((g) => g.downloads)} note="by clients" />
      </div>
      <div className="adm-tools">
        <Tabs label="Filter by status" value={status} onChange={setStatus} options={statusTabs(db.galleries, STATUSES)} />
        <div className="adm-tools__right">
          <Select label="Category" value={category} options={categories} onChange={setCategory} />
          <Select label="Sort galleries" value={sort} options={(Object.keys(SORTS) as SortKey[]).map((k) => ({ value: k, label: SORTS[k].label }))} onChange={setSort} />
          <SearchInput label="Search galleries" value={q} onChange={setQ} />
        </div>
      </div>
      {rows.length ? (
        <>
          <ul className="adm-galleries">
            {paged.slice.map((g) => (
              <li key={g.id}>
                <a href={href(`galleries/${g.id}`)}>
                  <Img src={thumb(g.cover, 720, 480)} alt="" />
                  <h2 className="title-s">{g.title}</h2>
                </a>
                <p>{nameOf(g.clientId)}</p>
                <div className="adm-galleries__foot">
                  <Badge status={g.status} />
                  <span>{plural(g.photos.length, 'photo')}, {fmtDate(g.shootDate)}</span>
                  <span className="adm-eye"><I.eye size={14} />{g.views.toLocaleString('en-CA')}<span className="sr-only"> views</span></span>
                  <Menu label={`Actions for ${g.title}`} items={[
                    { label: 'Open', icon: 'eye', href: href(`galleries/${g.id}`) },
                    { label: 'Edit details', icon: 'edit', onSelect: () => openForm({ type: 'gallery', item: g }) },
                    { label: g.status === 'Published' ? 'Unpublish' : 'Publish', icon: 'send', onSelect: () => publish(g) },
                    { label: 'Delete', icon: 'trash', danger: true, onSelect: () => del(g) },
                  ]} />
                </div>
              </li>
            ))}
          </ul>
          <Pager {...paged} />
        </>
      ) : (
        <Empty title="No galleries match" action={<Button onClick={() => { setQ(''); setStatus('All'); setCategory('All categories'); }}>Clear filters</Button>}>Try another status, category or name.</Empty>
      )}
    </>
  );
}

type PhotoFilter = 'All' | 'Favourites' | 'Selected';

export function GalleryDetail({ id }: { id: string }) {
  const { db, openForm, patch, add, confirm, log, toast } = useAdmin();
  const [filter, setFilter] = useState<PhotoFilter>('All');
  const [sort, setSort] = useState<'added' | 'name' | 'size'>('added');
  const [picked, setPicked] = useState<string[]>([]);
  const [viewing, setViewing] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const del = useDeleteGallery();
  const publish = usePublish();

  const g = db.galleries.find((x) => x.id === id);
  if (!g) return <Empty title="Gallery not found" action={<a className="link-line" href={href('galleries')}>Back to galleries</a>}>It may have been deleted.</Empty>;

  const client = db.clients.find((c) => c.id === g.clientId);
  const selection = db.selections.find((s) => s.galleryId === id);
  const favourites = g.photos.filter((p) => p.favourite);
  const selected = g.photos.filter((p) => p.selected);
  const shown = [...(filter === 'Favourites' ? favourites : filter === 'Selected' ? selected : g.photos)];
  if (sort === 'name') shown.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'size') shown.sort((a, b) => b.size - a.size);

  const setPhotos = (photos: PhotoItem[], cover = g.cover) => patch('galleries', id, { photos, cover: photos.some((p) => p.src === cover) ? cover : (photos[0]?.src ?? '') });
  const editPhotos = (ids: string[], changes: Partial<PhotoItem>) => setPhotos(g.photos.map((p) => (ids.includes(p.id) ? { ...p, ...changes } : p)));
  const removePhotos = (ids: string[]) =>
    confirm({
      title: `Delete ${plural(ids.length, 'photo')}?`,
      body: <p>They will be removed from this gallery. It cannot be undone.</p>,
      action: 'Delete',
      onConfirm: () => { setPhotos(g.photos.filter((p) => !ids.includes(p.id))); setPicked([]); setViewing(null); toast(`${plural(ids.length, 'photo')} deleted.`); },
    });
  const toggle = (pid: string) => setPicked((ps) => (ps.includes(pid) ? ps.filter((x) => x !== pid) : [...ps, pid]));
  const allFav = picked.length > 0 && picked.every((pid) => g.photos.find((p) => p.id === pid)?.favourite);
  const viewIndex = shown.findIndex((p) => p.id === viewing);

  return (
    <>
      <PageHead title={g.title} back={{ href: href('galleries'), label: 'Galleries' }} lede={g.description}>
        <Button icon="upload" kind={g.photos.length ? 'ghost' : 'solid'} onClick={() => setUploading(true)}>Upload photos</Button>
        <Button kind={g.photos.length && g.status !== 'Published' ? 'solid' : 'ghost'} onClick={() => publish(g)}>{g.status === 'Published' ? 'Unpublish' : 'Publish'}</Button>
        <Menu label="More actions" items={[
          { label: 'Edit details', icon: 'edit', onSelect: () => openForm({ type: 'gallery', item: g }) },
          selection
            ? { label: 'Open selection', icon: 'selections', href: href(`selections/${selection.id}`) }
            : { label: 'Request selection', icon: 'selections', onSelect: () => {
                if (!g.photos.length) return toast('Add photos before asking for a selection.', 'error');
                add('selections', { id: newId('s'), galleryId: id, clientId: g.clientId, submittedDate: null, status: 'Awaiting Selection', editorNote: '' });
                log('selection', `Selection requested from ${client?.name ?? 'client'}`, g.title);
                toast('Selection request added.');
              } },
          { label: 'Delete gallery', icon: 'trash', danger: true, onSelect: () => del(g, () => go('galleries')) },
        ]} />
      </PageHead>

      <div className="adm-stats">
        <Stat icon="camera" label="Photos" value={g.photos.length} note={fmtBytes(g.photos.reduce((n, p) => n + p.size, 0))} />
        <Stat icon="selections" label="Client picks" value={selected.length} note={g.selectionLimit ? `of ${g.selectionLimit} allowed` : 'No limit'} />
        <Stat icon="eye" label="Views" value={g.views.toLocaleString('en-CA')} note="since it was shared" />
        <Stat icon="download" label="Downloads" value={g.downloads} note={g.downloadPermission === 'None' ? 'downloads are off' : g.downloadPermission.toLowerCase()} />
      </div>

      <div className="adm-split is-aside">
        <div className="adm-card">
          <div className="adm-tools">
            <Tabs<PhotoFilter> label="Filter photos" value={filter} onChange={(v) => { setFilter(v); setPicked([]); }} options={[{ value: 'All', count: g.photos.length }, { value: 'Favourites', count: favourites.length }, { value: 'Selected', label: 'Client picks', count: selected.length }]} />
            <Select label="Sort photos" value={sort} options={[{ value: 'added', label: 'Order added' }, { value: 'name', label: 'File name' }, { value: 'size', label: 'Largest first' }]} onChange={setSort} />
          </div>

          {picked.length > 0 && (
            <div className="adm-bulk" role="region" aria-label="Selected photos">
              <strong>{picked.length} selected</strong>
              <Button kind="text" icon="heart" onClick={() => { editPhotos(picked, { favourite: !allFav }); toast(allFav ? 'Removed from favourites.' : 'Added to favourites.'); }}>{allFav ? 'Unfavourite' : 'Favourite'}</Button>
              <Button kind="text" icon="trash" onClick={() => removePhotos(picked)}>Delete</Button>
              <Button kind="text" onClick={() => setPicked(picked.length === shown.length ? [] : shown.map((p) => p.id))}>{picked.length === shown.length ? 'Clear' : 'Select all'}</Button>
            </div>
          )}

          {shown.length ? (
            <ul className="adm-sheet">
              {shown.map((p) => (
                <li key={p.id} className={picked.includes(p.id) ? 'is-picked' : ''}>
                  <button type="button" className="adm-sheet__open" aria-label={`View ${p.name}`} onClick={() => setViewing(p.id)}><Img src={thumb(p.src, 480, 360)} alt="" /></button>
                  <input type="checkbox" aria-label={`Select ${p.name}`} checked={picked.includes(p.id)} onChange={() => toggle(p.id)} />
                  <button type="button" className={`adm-sheet__fav ${p.favourite ? 'is-on' : ''}`} aria-pressed={p.favourite} aria-label={`Favourite ${p.name}`} onClick={() => editPhotos([p.id], { favourite: !p.favourite })}><I.heart size={16} /></button>
                  <div className="adm-sheet__cap"><span>{p.name}</span><small>{[g.cover === p.src && 'Cover', p.selected && 'Client pick'].filter(Boolean).join(', ') || fmtBytes(p.size)}</small></div>
                </li>
              ))}
            </ul>
          ) : g.photos.length ? (
            <Empty icon="heart" title="No photos in this view" action={<Button onClick={() => setFilter('All')}>Show all photos</Button>} />
          ) : (
            <Empty icon="upload" title="No photos yet" action={<Button kind="solid" icon="upload" onClick={() => setUploading(true)}>Upload photos</Button>}>Add JPEG, PNG or WebP files to get started.</Empty>
          )}
        </div>

        <Section title="Details" action={<Button kind="text" icon="edit" onClick={() => openForm({ type: 'gallery', item: g })}>Edit</Button>}>
          {g.selectionLimit > 0 && <div className="adm-picks"><p className="adm-meter__ends"><strong>{selected.length} picked</strong><span>{g.selectionLimit} allowed</span></p><Meter value={selected.length} max={g.selectionLimit} /></div>}
          <dl className="adm-facts">
            <div><dt>Status</dt><dd><Badge status={g.status} /></dd></div>
            <div><dt>Client</dt><dd>{client ? <a href={href(`clients/${client.id}`)}>{client.name}</a> : 'None'}</dd></div>
            <div><dt>Category</dt><dd>{g.category}</dd></div>
            <div><dt>Shot on</dt><dd>{fmtDate(g.shootDate)}</dd></div>
            <div><dt>Expires</dt><dd>{g.expirationDate ? fmtDate(g.expirationDate) : 'Never'}</dd></div>
            <div><dt>Access</dt><dd>{g.visibility}</dd></div>
            <div><dt>Downloads</dt><dd>{g.downloadPermission}</dd></div>
            <div><dt>Selection</dt><dd>{selection ? <a href={href(`selections/${selection.id}`)}>{selection.status}</a> : 'Not requested'}</dd></div>
          </dl>
        </Section>
      </div>

      {viewing && viewIndex >= 0 && (
        <Viewer
          photo={shown[viewIndex]}
          position={`${viewIndex + 1} of ${shown.length}`}
          isCover={shown[viewIndex].src === g.cover}
          onStep={(n) => setViewing(shown[(viewIndex + n + shown.length) % shown.length].id)}
          onClose={() => setViewing(null)}
          onCover={() => { setPhotos(g.photos, shown[viewIndex].src); toast('Cover photo updated.'); }}
          onFavourite={() => editPhotos([viewing], { favourite: !shown[viewIndex].favourite })}
          onDelete={() => removePhotos([viewing])}
        />
      )}
      {uploading && (
        <Uploader
          onClose={() => setUploading(false)}
          onDone={(photos) => {
            setPhotos([...g.photos, ...photos], g.cover || photos[0].src);
            log('gallery', `${plural(photos.length, 'photo')} uploaded`, g.title);
            toast(`${plural(photos.length, 'photo')} added to ${g.title}.`);
            setUploading(false);
          }}
        />
      )}
    </>
  );
}

function Viewer({ photo, position, isCover, onStep, onClose, onCover, onFavourite, onDelete }: {
  photo: PhotoItem; position: string; isCover: boolean; onStep: (n: 1 | -1) => void; onClose: () => void; onCover: () => void; onFavourite: () => void; onDelete: () => void;
}) {
  return (
    <Modal title={photo.name} size="wide" onClose={onClose} onKey={(k) => { if (k === 'ArrowRight') onStep(1); if (k === 'ArrowLeft') onStep(-1); }}>
      <div className="adm-viewer">
        <button type="button" className="round" aria-label="Previous photo" onClick={() => onStep(-1)}><I.chevronLeft /></button>
        <Img src={photo.src} alt={photo.name} eager />
        <button type="button" className="round" aria-label="Next photo" onClick={() => onStep(1)}><I.chevronRight /></button>
      </div>
      <div className="adm-modal__foot">
        <span className="caption adm-viewer__meta">{position}, {fmtBytes(photo.size)}, added {fmtDate(photo.uploadedAt)}</span>
        <Button icon="heart" aria-pressed={photo.favourite} onClick={onFavourite}>{photo.favourite ? 'Unfavourite' : 'Favourite'}</Button>
        <Button icon="image" disabled={isCover} onClick={onCover}>{isCover ? 'Current cover' : 'Use as cover'}</Button>
        <Button icon="trash" kind="danger" onClick={onDelete}>Delete</Button>
      </div>
    </Modal>
  );
}

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 25_000_000;
interface QueueItem { id: string; file: File; url: string; progress: number; error?: string }

/** Simulated upload: files stay in this browser tab as object URLs and nothing is sent anywhere. */
function Uploader({ onClose, onDone }: { onClose: () => void; onDone: (photos: PhotoItem[]) => void }) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [running, setRunning] = useState(false);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const good = queue.filter((x) => !x.error);
  const done = good.filter((x) => x.progress >= 100).length;
  const complete = running && good.length > 0 && done === good.length;

  const addFiles = (files: FileList) =>
    setQueue((q) => [
      ...q,
      ...Array.from(files)
        .filter((f) => !q.some((x) => x.file.name === f.name && x.file.size === f.size))
        .map((file) => {
          const error = !ACCEPT.includes(file.type) ? 'Not a JPEG, PNG or WebP file.' : file.size > MAX_BYTES ? 'Larger than 25 MB.' : undefined;
          return { id: newId('p'), file, url: error ? '' : URL.createObjectURL(file), progress: 0, error };
        }),
    ]);

  useEffect(() => {
    if (!running || complete) return;
    const t = window.setInterval(() => {
      // Three files at a time, like a real upload queue.
      setQueue((q) => {
        let slots = 3;
        return q.map((x) => (x.error || x.progress >= 100 || slots-- <= 0 ? x : { ...x, progress: Math.min(100, x.progress + 12 + Math.random() * 18) }));
      });
    }, 140);
    return () => window.clearInterval(t);
  }, [running, complete]);

  const finish = useRef(onDone);
  finish.current = onDone;
  const finished = useRef(false);
  useEffect(() => {
    if (!complete || finished.current) return;
    finished.current = true;
    finish.current(good.map((x) => ({ id: x.id, name: x.file.name, src: x.url, size: x.file.size, favourite: false, selected: false, uploadedAt: todayISO() })));
  });

  const discard = (items: QueueItem[]) => items.forEach((x) => x.url && URL.revokeObjectURL(x.url));
  const cancel = () => { discard(queue); onClose(); };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); if (!running) addFiles(e.dataTransfer.files); };

  return (
    <Modal title="Upload photos" onClose={cancel}>
      <div className="adm-form">
        {!running && (
          <div className={`adm-drop ${over ? 'is-over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
            <I.upload size={28} />
            <p>Drop photos here, or</p>
            <Button onClick={() => input.current?.click()}>Choose files</Button>
            <small>JPEG, PNG or WebP, up to 25 MB each</small>
            <input ref={input} type="file" multiple accept={ACCEPT.join(',')} hidden onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }} />
          </div>
        )}
        {queue.length > 0 && (
          <ul className="adm-queue">
            {queue.map((x) => (
              <li key={x.id}>
                <Img src={x.url} alt="" />
                <div>
                  <strong>{x.file.name}</strong>
                  {x.error ? <p className="field__error">{x.error}</p> : running ? <progress max={100} value={x.progress} aria-label={`Uploading ${x.file.name}`} /> : <small>{fmtBytes(x.file.size)}</small>}
                </div>
                {!running && <button type="button" className="adm-icon" aria-label={`Remove ${x.file.name}`} onClick={() => { discard([x]); setQueue((q) => q.filter((y) => y.id !== x.id)); }}><I.close size={16} /></button>}
              </li>
            ))}
          </ul>
        )}
        <p className="adm-hint" role="status">{running ? `${done} of ${good.length} uploaded` : 'Demo upload: photos stay in this browser tab until you refresh.'}</p>
      </div>
      <div className="adm-modal__foot">
        <Button onClick={cancel}>Cancel</Button>
        <Button kind="solid" disabled={!good.length || running} onClick={() => setRunning(true)}>{running ? 'Uploading…' : good.length ? `Upload ${plural(good.length, 'photo')}` : 'Upload'}</Button>
      </div>
    </Modal>
  );
}
