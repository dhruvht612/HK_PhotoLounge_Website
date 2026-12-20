import { useEffect, useRef, useState, type DragEvent } from 'react';
import exifr from 'exifr';
import { I } from '../icons';
import { fmtBytes, plural } from '../lib/format';
import { Button, Modal } from '../ui';
import { shrink } from '../../lib/images';
import { ask, explain, supabase, type Row } from '../../lib/supabase';
import { useDo } from './shared';

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX = 50 * 1024 * 1024; // the bucket's own limit
const problem = (f: File) => (!TYPES[f.type] ? 'Not a JPEG, PNG or WebP file.' : f.size > MAX ? 'Larger than 50 MB.' : '');

export const filesOf = (p: Pick<Row<'photos'>, 'thumb_path' | 'preview_path' | 'original_path'>) => ({ previews: [p.thumb_path, p.preview_path], originals: [p.original_path] });

/** Camera details worth showing. Location is never read. */
async function details(file: File): Promise<Record<string, string>> {
  const x = await exifr.parse(file, ['Make', 'Model', 'LensModel', 'FNumber', 'ExposureTime', 'ISO', 'FocalLength', 'DateTimeOriginal']).catch(() => null);
  if (!x) return {};
  const text = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 80) : '');
  const model = text(x.Model);
  const taken = x.DateTimeOriginal instanceof Date && !Number.isNaN(+x.DateTimeOriginal) ? x.DateTimeOriginal.toISOString() : '';
  const settings = [
    x.FocalLength && `${Math.round(x.FocalLength)} mm`, x.FNumber && `f/${+x.FNumber.toFixed(1)}`,
    x.ExposureTime && (x.ExposureTime < 1 ? `1/${Math.round(1 / x.ExposureTime)} s` : `${+x.ExposureTime.toFixed(1)} s`), x.ISO && `ISO ${x.ISO}`,
  ].filter(Boolean).join(', ');
  const all = { camera: model.startsWith(text(x.Make)) ? model : `${text(x.Make)} ${model}`.trim(), lens: text(x.LensModel), settings, taken };
  return Object.fromEntries(Object.entries(all).filter(([, v]) => v));
}

/** Sends the original plus two smaller copies. If the last step fails, nothing is left behind. */
async function store(gallery: string, file: File, save: (row: Omit<Row<'photos'>, 'id' | 'gallery_id' | 'album_id' | 'position' | 'approved_at' | 'created_at'>) => Promise<unknown>) {
  const name = `${gallery}/${crypto.randomUUID()}`;
  const paths = { thumb_path: `${name}-600.jpg`, preview_path: `${name}-2048.jpg`, original_path: `${name}.${TYPES[file.type]}` };
  const big = await shrink(file, 2048).catch(() => { throw new Error('bad_image'); });
  const small = await shrink(big.blob, 600, 0.8);
  const put = (bucket: string, path: string, body: Blob) => ask(supabase.storage.from(bucket).upload(path, body, { contentType: body.type, cacheControl: '31536000' }));
  try {
    await Promise.all([put('previews', paths.thumb_path, small.blob), put('previews', paths.preview_path, big.blob), put('originals', paths.original_path, file)]);
    await save({ ...paths, file_name: file.name.slice(-200), width: big.fullWidth, height: big.fullHeight, bytes: file.size, meta: await details(file) });
  } catch (e) {
    const left = filesOf(paths);
    await Promise.all([supabase.storage.from('previews').remove(left.previews), supabase.storage.from('originals').remove(left.originals)]);
    throw e;
  }
}

/** Swaps in the edited version. It keeps its place, album, favourites and selection. */
export function ReplaceButton({ photo, done }: { photo: Row<'photos'>; done: () => void }) {
  const run = useDo();
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const swap = async (file: File) => {
    setBusy(true);
    const ok = await run(async () => {
      if (problem(file)) throw new Error('bad_image');
      await store(photo.gallery_id, file, (row) => ask(supabase.from('photos').update({ ...row, meta: Object.keys(row.meta as object).length ? row.meta : photo.meta }).eq('id', photo.id)));
      const old = filesOf(photo);
      await Promise.all([supabase.storage.from('previews').remove(old.previews), supabase.storage.from('originals').remove(old.originals)]);
    }, 'Replaced with the edited photo.');
    setBusy(false);
    if (ok) done();
  };
  return (
    <>
      <Button disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Uploading…' : 'Replace with edited'}</Button>
      <input ref={input} type="file" hidden accept={Object.keys(TYPES).join(',')} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) swap(f); }} />
    </>
  );
}

interface Item { id: string; file: File; state: 'ready' | 'busy' | 'done' | 'failed'; error: string }

export function Uploader({ gallery, album, from, onClose }: { gallery: string; album?: Row<'albums'>; from: number; onClose: () => void }) {
  const [queue, setQueue] = useState<Item[]>([]);
  const [running, setRunning] = useState(false);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const gone = useRef(false);
  const next = useRef(from);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);
  // Leaving the page part-way would lose the rest of the upload.
  useEffect(() => {
    if (!running) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [running]);

  const add = (files: FileList) => setQueue((q) => [...q, ...[...files].filter((f) => !q.some((x) => x.file.name === f.name && x.file.size === f.size)).map((file): Item => { const error = problem(file); return { id: crypto.randomUUID(), file, state: error ? 'failed' : 'ready', error }; })]);
  const mark = (id: string, changes: Partial<Item>) => setQueue((q) => q.map((x) => (x.id === id ? { ...x, ...changes } : x)));
  const todo = queue.filter((x) => x.state === 'ready' || (x.state === 'failed' && !problem(x.file)));
  const done = queue.filter((x) => x.state === 'done').length;

  const start = async () => {
    setRunning(true);
    const work = todo.map((x, i) => ({ ...x, position: next.current + i }));
    next.current += work.length;
    // Two at a time: full-size photos are large, and the browser holds each one open while it makes the copies.
    const lane = async () => {
      for (let x = work.shift(); x && !gone.current; x = work.shift()) {
        const { id, file, position } = x;
        mark(id, { state: 'busy', error: '' });
        try {
          await store(gallery, file, (row) => ask(supabase.from('photos').insert({ ...row, gallery_id: gallery, album_id: album?.id ?? null, position })));
          mark(id, { state: 'done' });
        } catch (e) { mark(id, { state: 'failed', error: explain(e) }); }
      }
    };
    await Promise.all([lane(), lane()]);
    setRunning(false);
  };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); if (!running) add(e.dataTransfer.files); };

  return (
    <Modal title={album ? `Upload to ${album.title}` : 'Upload photos'} onClose={onClose}>
      <div className="adm-form">
        {!running && (
          <div className={`adm-drop ${over ? 'is-over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
            <I.upload size={28} />
            <p>Drop photos here, or</p>
            <Button onClick={() => input.current?.click()}>Choose files</Button>
            <small>JPEG, PNG or WebP, up to 50 MB each</small>
            <input ref={input} type="file" multiple hidden accept={Object.keys(TYPES).join(',')} onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ''; }} />
          </div>
        )}
        {queue.length > 0 && (
          <ul className="adm-queue">
            {queue.map((x) => (
              <li key={x.id}>
                <div><strong>{x.file.name}</strong>{x.error ? <p className="field__error">{x.error}</p> : <small>{{ ready: fmtBytes(x.file.size), busy: 'Uploading…', done: 'Uploaded', failed: '' }[x.state]}</small>}</div>
                {!running && x.state !== 'done' && <button type="button" className="adm-icon" aria-label={`Remove ${x.file.name}`} onClick={() => setQueue((q) => q.filter((y) => y.id !== x.id))}><I.close size={16} /></button>}
              </li>
            ))}
          </ul>
        )}
        <p className="adm-hint" role="status">{running ? `${done} of ${queue.length} uploaded. Keep this window open.` : done ? `${plural(done, 'photo')} uploaded.` : 'The client sees smaller copies. Originals stay locked until you approve them.'}</p>
      </div>
      <div className="adm-modal__foot">
        <Button kind={done && !todo.length ? 'solid' : 'ghost'} onClick={onClose}>{running ? 'Stop' : done ? 'Done' : 'Cancel'}</Button>
        {(todo.length > 0 || running || !done) && <Button kind="solid" disabled={!todo.length || running} onClick={start}>{running ? 'Uploading…' : todo.length ? `Upload ${plural(todo.length, 'photo')}` : 'Upload'}</Button>}
      </div>
    </Modal>
  );
}
