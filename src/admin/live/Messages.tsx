import { useState } from 'react';
import { go, href } from '../lib/router';
import { I } from '../icons';
import { useAdmin } from '../store';
import { Button, Empty, Field, PageHead } from '../ui';
import { ago } from '../../lib/studioTime';
import { ask, explain, supabase, useLoad, type Row } from '../../lib/supabase';
import { Thread } from '../../lib/Thread';
import { nameOf, Show, useLive, type Person } from './shared';

type Talk = Row<'conversations'> & { profiles: Person; bookings: { id: string } | null };

/** `openId` is a conversation, or new-<client id> to start one. */
export function Messages({ openId }: { openId?: string }) {
  const { news } = useLive();
  const { toast } = useAdmin();
  const client = openId?.startsWith('new-') ? openId.slice(4) : '';
  const load = useLoad(() => ask(supabase.from('conversations').select('*, profiles(full_name, email), bookings(id)').order('last_message_at', { ascending: false }).limit(500)) as unknown as Promise<Talk[]>, [news]);
  return (
    <>
      <PageHead title="Messages" lede="To write to someone new, open their page under Clients." />
      <Show from={load}>
        {(all) => {
          const open = all.find((c) => c.id === openId);
          return (
            <div className={`adm-inbox ${open || client ? 'has-open' : ''}`}>
              <div className="adm-card adm-inbox__list">
                {all.length ? (
                  <ul>
                    {all.map((c) => {
                      const fresh = !c.last_from_admin && c.admin_read_at < c.last_message_at;
                      return (
                        <li key={c.id}>
                          <a href={href(`messages/${c.id}`)} aria-current={c === open ? 'true' : undefined} className={fresh ? 'is-unread' : ''}>
                            <span className="adm-inbox__top"><strong>{nameOf(c.profiles)}{fresh && <span className="sr-only"> (unread)</span>}</strong><time dateTime={c.last_message_at}>{ago(c.last_message_at)}</time></span>
                            <small>{c.subject}</small>
                            <span className="adm-inbox__msg">{c.last_from_admin && 'You: '}{c.last_message}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                ) : <Empty icon="mail" title="No messages yet" />}
              </div>
              <div className="adm-card adm-inbox__open">
                {open ? (
                  <>
                    <a className="adm-back adm-inbox__back" href={href('messages')}><I.chevronLeft size={16} /> All messages</a>
                    <header className="adm-inbox__head"><div>
                      <h2 className="title-m">{open.subject}</h2>
                      <p className="caption"><a className="adm-link" href={href(`clients/${open.client_id}`)}>{nameOf(open.profiles)}</a>{open.bookings && <>, <a className="adm-link" href={href(`bookings/${open.bookings.id}`)}>Open booking</a></>}</p>
                    </div></header>
                    <Thread key={open.id} id={open.id} asAdmin other={nameOf(open.profiles)} button="adm-btn adm-btn--solid" news={news} onRead={load.reload} onError={(t) => toast(t, 'error')} />
                  </>
                ) : client ? <Start key={client} client={client} started={load.reload} /> : <Empty icon="mail" title="Choose a conversation" />}
              </div>
            </div>
          );
        }}
      </Show>
    </>
  );
}

function Start({ client, started }: { client: string; started: () => void }) {
  const who = useLoad(() => ask(supabase.from('profiles').select('full_name, email').eq('id', client).single()), [client]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <form className="adm-form" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      try {
        const id = await ask(supabase.rpc('start_conversation', { p_subject: subject, p_body: body, p_client: client }));
        started();
        go(`messages/${id}`);
      } catch (err) { setError(explain(err)); setBusy(false); }
    }}>
      <h2 className="title-m">New message{who.data && ` to ${nameOf(who.data)}`}</h2>
      {(error || who.error) && <p className="field__error" role="alert">{error || who.error}</p>}
      <Field label="Subject">{(p) => <input {...p} required maxLength={120} value={subject} onChange={(e) => setSubject(e.target.value)} />}</Field>
      <Field label="Message">{(p) => <textarea {...p} required rows={6} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
      <div><Button kind="solid" type="submit" disabled={busy || !subject.trim() || !body.trim()}>{busy ? 'Sending…' : 'Send message'}</Button></div>
    </form>
  );
}
