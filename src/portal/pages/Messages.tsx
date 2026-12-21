import { I } from "../../admin/icons";
import { useState } from "react";
import { Field } from "../../admin/ui";
import { navigate } from "../../lib/router";
import { BASE, ask, supabase, useLoad, type Row } from "../../lib/supabase";
import { Thread } from "../../lib/Thread";
import { ago, shortDay } from "../../lib/studioTime";
import { Problem, useSend } from "../Auth";
import { Empty, Head, Show, usePortal } from "../ui";

type Talk = Row<"conversations"> & { bookings: { id: string; starts_at: string; services: { title: string } } | null };

/** `about` is the booking in /portal/messages?booking=..., which opens its conversation or starts one. */
export function Messages({ openId, about }: { openId: string | null; about: string | null }) {
  const { news, say } = usePortal();
  const load = useLoad(() => ask(supabase.from("conversations").select("*, bookings(id, starts_at, services(title))").order("last_message_at", { ascending: false })) as unknown as Promise<Talk[]>, [news]);
  return (
    <>
      <Head title="Messages"><a className="btn btn--ghost" href={`${BASE}/messages?open=new`}>New message</a></Head>
      <Show from={load}>
        {(list) => {
          const open = list.find((c) => (about ? c.booking_id === about : c.id === openId));
          const writing = !open && (!!about || openId === "new" || !list.length);
          return (
            <div className={`ptl-mail ${open || writing ? "has-open" : ""}`}>
              {list.length > 0 && (
                <ul className="ptl-rows ptl-mail__list">
                  {list.map((c) => {
                    const fresh = c.last_from_admin && c.client_read_at < c.last_message_at;
                    return (
                      <li key={c.id}>
                        <a href={`${BASE}/messages?open=${c.id}`} aria-current={c === open ? "true" : undefined} className={fresh ? "is-new" : ""}>
                          <span><strong>{c.subject}{fresh && <span className="sr-only"> (new)</span>}</strong><small>{c.last_from_admin ? "" : "You: "}{c.last_message}</small></span>
                          <time dateTime={c.last_message_at}>{ago(c.last_message_at)}</time>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="ptl-mail__open">
                {open ? (
                  <>
                    <a className="ptl-back ptl-mail__back" href={`${BASE}/messages`}><I.chevronLeft size={16} /> All messages</a>
                    <header><h2>{open.subject}</h2>{open.bookings && <a className="ptl-link" href={`${BASE}/bookings?open=${open.bookings.id}`}>Open booking</a>}</header>
                    <Thread key={open.id} id={open.id} asAdmin={false} other="Harikishan" button="btn btn--solid" news={news} onRead={load.reload} onError={(t) => say(t, "error")} />
                  </>
                ) : writing ? <Start booking={about} started={load.reload} /> : <Empty title="Choose a conversation" />}
              </div>
            </div>
          );
        }}
      </Show>
    </>
  );
}

function Start({ booking, started }: { booking: string | null; started: () => void }) {
  const about = useLoad(async () => (booking ? ((await ask(supabase.from("bookings").select("starts_at, services(title)").eq("id", booking).maybeSingle())) as unknown as { starts_at: string; services: { title: string } } | null) : null), [booking]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const { busy, error, send } = useSend();
  const named = about.data ? `${about.data.services.title}, ${shortDay(about.data.starts_at)}` : "";
  return (
    <form className="ptl-form" onSubmit={(e) => { e.preventDefault(); send(async () => {
      const id = await ask(supabase.rpc("start_conversation", { p_subject: named || subject, p_body: body, ...(named && { p_booking: booking! }) }));
      started();
      navigate(`${BASE}/messages?open=${id}`, true);
    }); }}>
      <h2>Write to Harikishan</h2>
      {named ? <p className="ptl-quiet">About {named}</p> : <Field label="Subject">{(p) => <input {...p} required maxLength={120} value={subject} onChange={(e) => setSubject(e.target.value)} />}</Field>}
      <Field label="Message">{(p) => <textarea {...p} required rows={6} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
      <Problem>{error}</Problem>
      <div><button className="btn btn--solid" disabled={busy || !body.trim() || !(named || subject.trim())}>{busy ? "Sending…" : "Send message"}</button></div>
    </form>
  );
}
