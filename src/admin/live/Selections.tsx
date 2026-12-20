import { useState } from 'react';
import { plural } from '../lib/format';
import { go, href } from '../lib/router';
import { useAdmin } from '../store';
import { Badge, Button, DataTable, Empty, Img, Modal, PageHead, Tabs } from '../ui';
import { shortDay, timeOf } from '../../lib/studioTime';
import { ask, sign, supabase, useLoad, type Row } from '../../lib/supabase';
import { nameOf, SELECTION, Show, useDo, useLive, type Person } from './shared';

type Selection = Row<'photo_selections'> & { galleries: { title: string; selection_limit: number | null }; profiles: Person; selection_items: { count: number }[] };
interface Submission { at: string; note: string; photos: { photo_id: string; name: string; comment: string }[] }
type Status = keyof typeof SELECTION;
const NEXT: Partial<Record<Status, [Status, string]>> = { submitted: ['in_review', 'Start review'], in_review: ['approved', 'Approve selection'], approved: ['completed', 'Mark completed'] };

export function Selections({ openId }: { openId?: string }) {
  const { news } = useLive();
  const [tab, setTab] = useState<'open' | 'all'>('open');
  const load = useLoad(() => ask(supabase.from('photo_selections').select('*, galleries(title, selection_limit), profiles(full_name, email), selection_items(count)').order('updated_at', { ascending: false }).limit(1000)) as unknown as Promise<Selection[]>, [news]);
  return (
    <>
      <PageHead title="Selections" lede="The photos each client wants edited." />
      <Show from={load}>
        {(all) => {
          const waiting = all.filter((s) => ['submitted', 'in_review', 'approved'].includes(s.status));
          const open = all.find((s) => s.id === openId);
          return (
            <>
              <div className="adm-tools"><Tabs label="Show" value={tab} onChange={setTab} options={[{ value: 'open', label: 'To do', count: waiting.length }, { value: 'all', label: 'All', count: all.length }]} /></div>
              <div className="adm-card">
                <DataTable rows={tab === 'open' ? waiting : all} caption="Selections" resetKey={tab} pageSize={12} empty={<Empty icon="selections" title={tab === 'open' ? 'Nothing to do' : 'No selections yet'}>Clients choose photos in their gallery, then submit them to you.</Empty>}
                  columns={[
                    { label: 'Gallery', render: (s) => <a className="adm-link" href={href(`selections/${s.id}`)}>{s.galleries.title}</a>, sort: (s) => s.galleries.title },
                    { label: 'Client', render: (s) => nameOf(s.profiles), sort: (s) => nameOf(s.profiles) },
                    { label: 'Photos', render: (s) => `${s.selection_items[0].count}${s.galleries.selection_limit ? ` of ${s.galleries.selection_limit}` : ''}`, sort: (s) => s.selection_items[0].count },
                    { label: 'Submitted', render: (s) => (s.submitted_at ? shortDay(s.submitted_at) : 'Not yet'), sort: (s) => s.submitted_at ?? '' },
                    { label: 'Status', render: (s) => <Badge status={SELECTION[s.status as Status]} />, sort: (s) => s.status },
                  ]} />
              </div>
              {open && <Detail key={open.id} s={open} reload={load.reload} />}
            </>
          );
        }}
      </Show>
    </>
  );
}

function Detail({ s, reload }: { s: Selection; reload: () => void }) {
  const { confirm } = useAdmin();
  const run = useDo();
  const status = s.status as Status;
  const history = s.submissions as unknown as Submission[];
  const load = useLoad(async () => {
    const items = await ask(supabase.from('selection_items').select('comment, photos(id, file_name, position, thumb_path)').eq('selection_id', s.id));
    const rows = items.map((i) => ({ comment: i.comment, ...(i.photos as { id: string; file_name: string; position: number; thumb_path: string }) })).sort((a, b) => a.position - b.position);
    return { rows, urls: await sign('previews', rows.map((r) => r.thumb_path)) };
  }, [s.id, s.updated_at]);
  const move = async (to: Status, done: string) => { if (await run(() => ask(supabase.from('photo_selections').update({ status: to }).eq('id', s.id)), done)) reload(); };
  const next = NEXT[status];
  return (
    <Modal title={s.galleries.title} size="wide" onClose={() => go('selections')}>
      <div className="adm-form">
        <p className="live-row"><span>{nameOf(s.profiles)}, {plural(s.selection_items[0].count, 'photo')}</span><Badge status={SELECTION[status]} /></p>
        {s.note && <p className="live-quote">{s.note}</p>}
        <Show from={load}>
          {({ rows, urls }) => (
            <ul className="adm-sheet">
              {rows.map((r) => <li key={r.id}><Img src={urls[r.thumb_path]} alt="" /><div className="adm-sheet__cap"><span>{r.file_name}</span></div>{r.comment && <p className="live-quote">{r.comment}</p>}</li>)}
            </ul>
          )}
        </Show>
        {history.length > 0 && (
          <details>
            <summary>Record of what was submitted</summary>
            {history.map((h) => (
              <div key={h.at}>
                <p><strong>{shortDay(h.at)}, {timeOf(h.at)}</strong></p>
                {h.note && <p className="live-quote">{h.note}</p>}
                <ul>{h.photos.map((p) => <li key={p.photo_id}>{p.name}{p.comment && `: ${p.comment}`}</li>)}</ul>
              </div>
            ))}
          </details>
        )}
      </div>
      <div className="adm-modal__foot">
        <a className="adm-btn adm-btn--ghost" href={href(`galleries/${s.gallery_id}`)}>Open gallery</a>
        {status !== 'draft' && <Button onClick={() => confirm({ title: 'Let the client choose again?', body: <p>The selection opens again. What they submitted before stays on record.</p>, action: 'Open again', onConfirm: () => move('draft', 'The client can choose again.') })}>Open again for changes</Button>}
        {next && <Button kind="solid" onClick={() => move(next[0], `Marked as ${SELECTION[next[0]].toLowerCase()}. The client has been told.`)}>{next[1]}</Button>}
      </div>
    </Modal>
  );
}
