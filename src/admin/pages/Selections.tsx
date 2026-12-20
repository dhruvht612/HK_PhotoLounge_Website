import { useState } from 'react';
import type { Gallery, PhotoSelection, SelectionStatus } from '../data/types';
import { I } from '../icons';
import { fmtDate, plural, thumb, todayISO } from '../lib/format';
import { go, href } from '../lib/router';
import { useAdmin } from '../store';
import { Badge, Button, DataTable, Empty, Field, Img, matches, Meter, Modal, PageHead, SearchInput, Stat, statusTabs, Tabs } from '../ui';

const STATUSES = ['Submitted', 'Awaiting Selection', 'Changes Requested', 'Approved', 'Delivered'] as const;

export function Selections({ openId }: { openId?: string }) {
  const { db } = useAdmin();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'All' | SelectionStatus>('All');
  const galleryOf = (s: PhotoSelection) => db.galleries.find((g) => g.id === s.galleryId);
  const nameOf = (s: PhotoSelection) => db.clients.find((c) => c.id === s.clientId)?.name ?? '';
  const picks = (s: PhotoSelection) => galleryOf(s)?.photos.filter((p) => p.selected).length ?? 0;
  const rows = db.selections.filter((s) => (status === 'All' || s.status === status) && matches(q, nameOf(s), galleryOf(s)?.title ?? ''));
  const count = (s: SelectionStatus) => db.selections.filter((x) => x.status === s).length;
  const open = db.selections.find((s) => s.id === openId);
  const gallery = open && galleryOf(open);

  return (
    <>
      <PageHead title="Photo selections" lede="What clients have picked, and where each set is in editing." />
      <div className="adm-stats">
        <Stat icon="eye" label="To review" value={count('Submitted')} note="submitted by clients" />
        <Stat icon="clock" label="Waiting on clients" value={count('Awaiting Selection') + count('Changes Requested')} note={`${count('Changes Requested')} asked to change`} />
        <Stat icon="edit" label="In editing" value={count('Approved')} note="approved, not sent yet" />
        <Stat icon="check" label="Delivered" value={count('Delivered')} note="finished" />
      </div>
      <div className="adm-card">
        <div className="adm-tools">
          <Tabs label="Filter by status" value={status} onChange={setStatus} options={statusTabs(db.selections, STATUSES)} />
          <SearchInput label="Search selections" value={q} onChange={setQ} />
        </div>
        <DataTable
          caption="Photo selections"
          rows={rows}
          resetKey={status + q}
          initialSort={['Submitted', -1]}
          empty={<Empty icon="selections" title="No selections here" action={status !== 'All' || q ? <Button onClick={() => { setStatus('All'); setQ(''); }}>Clear filters</Button> : undefined}>Request one from a gallery’s More actions menu.</Empty>}
          columns={[
            {
              label: 'Gallery', sort: (s) => galleryOf(s)?.title ?? '', render: (s) => (
                <a className="adm-cell" href={href(`selections/${s.id}`)}><Img src={thumb(galleryOf(s)?.cover ?? '', 120, 90)} alt="" /><span><strong>{galleryOf(s)?.title}</strong><small>{nameOf(s)}</small></span></a>
              ),
            },
            { label: 'Picked', align: 'right', sort: picks, render: (s) => { const limit = galleryOf(s)?.selectionLimit; return limit ? <span className="adm-share">{picks(s)} of {limit}<Meter value={picks(s)} max={limit} /></span> : picks(s); } },
            { label: 'Submitted', sort: (s) => s.submittedDate ?? '', render: (s) => (s.submittedDate ? fmtDate(s.submittedDate) : 'Not yet') },
            { label: 'Status', sort: (s) => STATUSES.indexOf(s.status), render: (s) => <Badge status={s.status} /> },
            { label: 'Open', hideLabel: true, align: 'right', render: (s) => <a className="adm-btn adm-btn--soft" href={href(`selections/${s.id}`)} aria-label={`Review ${galleryOf(s)?.title}`}>{s.status === 'Submitted' ? 'Review' : 'Open'}</a> },
          ]}
        />
      </div>
      {open && gallery && <Review key={open.id} selection={open} gallery={gallery} client={nameOf(open)} />}
    </>
  );
}

function Review({ selection: s, gallery: g, client }: { selection: PhotoSelection; gallery: Gallery; client: string }) {
  const { patch, log, toast } = useAdmin();
  const [note, setNote] = useState(s.editorNote);
  const [error, setError] = useState('');
  const [onlyPicks, setOnlyPicks] = useState(s.status !== 'Awaiting Selection');
  const picks = g.photos.filter((p) => p.selected);
  const shown = onlyPicks ? picks : g.photos;
  const over = g.selectionLimit > 0 && picks.length > g.selectionLimit;
  const close = () => go('selections');

  const move = (status: SelectionStatus, message: string, changes: Partial<PhotoSelection> = {}) => {
    patch('selections', s.id, { status, editorNote: note.trim(), ...changes });
    log('selection', `${client}: ${status.toLowerCase()}`, g.title);
    toast(message);
    close();
  };
  const toggle = (pid: string) => patch('galleries', g.id, { photos: g.photos.map((p) => (p.id === pid ? { ...p, selected: !p.selected } : p)) });
  const submit = () => (picks.length ? move('Submitted', 'Marked as submitted.', { submittedDate: todayISO() }) : toast('Pick at least one photo first.', 'error'));
  const requestChanges = () => {
    if (!note.trim()) return setError('Say what should change so the client knows.');
    move('Changes Requested', 'Changes requested.');
  };

  return (
    <Modal title={g.title} size="wide" onClose={close}>
      <div className="adm-form">
        <div className="adm-review__head">
          <p><Badge status={s.status} /> <span>{client}. {plural(picks.length, 'photo')} picked{g.selectionLimit ? `, limit ${g.selectionLimit}` : ''}.</span></p>
          <Tabs label="Photos to show" value={onlyPicks ? 'Picks' : 'All'} onChange={(v) => setOnlyPicks(v === 'Picks')} options={[{ value: 'Picks', label: 'Client picks', count: picks.length }, { value: 'All', label: 'All photos', count: g.photos.length }]} />
        </div>
        {over && <p className="field__error" role="alert">{picks.length - g.selectionLimit} over the limit.</p>}
        {shown.length ? (
          <ul className="adm-sheet">
            {shown.map((p) => (
              <li key={p.id} className={p.selected ? 'is-picked' : ''}>
                <button type="button" className="adm-sheet__open" aria-pressed={p.selected} aria-label={`${p.name}, client pick`} onClick={() => toggle(p.id)}>
                  <Img src={thumb(p.src, 480, 360)} alt="" />
                  {p.selected && <span className="adm-sheet__tick"><I.check size={16} /></span>}
                </button>
                <div className="adm-sheet__cap"><span>{p.name}</span><small>{p.favourite ? 'Favourite' : ''}</small></div>
              </li>
            ))}
          </ul>
        ) : <Empty title="Nothing picked yet" action={<Button onClick={() => setOnlyPicks(false)}>Show all photos</Button>}>Pick on the client’s behalf, or wait for them to submit.</Empty>}
        <Field label="Note" error={error} hint="Kept with this selection.">{(p) => <textarea {...p} value={note} onChange={(e) => { setNote(e.target.value); setError(''); }} />}</Field>
      </div>
      <div className="adm-modal__foot">
        <Button disabled={note.trim() === s.editorNote} onClick={() => { patch('selections', s.id, { editorNote: note.trim() }); toast('Note saved.'); }}>Save note</Button>
        {s.status === 'Awaiting Selection' && (
          <>
            <Button icon="mail" onClick={() => { log('selection', `Reminder logged for ${client}`, g.title); toast('Reminder logged. Email sending is not connected yet.'); }}>Log reminder</Button>
            <Button kind="solid" onClick={submit}>Mark submitted</Button>
          </>
        )}
        {s.status === 'Submitted' && (
          <>
            <Button onClick={requestChanges}>Request changes</Button>
            <Button kind="solid" icon="check" disabled={over || !picks.length} onClick={() => move('Approved', 'Selection approved.')}>Approve</Button>
          </>
        )}
        {s.status === 'Changes Requested' && <Button kind="solid" onClick={submit}>Mark resubmitted</Button>}
        {s.status === 'Approved' && (
          <>
            <Button onClick={() => move('Submitted', 'Moved back to review.')}>Back to review</Button>
            <Button kind="solid" onClick={() => move('Delivered', 'Marked as delivered.')}>Mark delivered</Button>
          </>
        )}
        {s.status === 'Delivered' && <Button onClick={() => move('Approved', 'Selection reopened.')}>Reopen</Button>}
      </div>
    </Modal>
  );
}
