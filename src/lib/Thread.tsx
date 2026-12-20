import { useEffect, useRef, useState } from "react";
import "./thread.css";
import { Field } from "../admin/ui";
import { ask, explain, supabase, useLoad } from "./supabase";
import { ago, dayOf, plainDay } from "./studioTime";

/** One conversation, used by the client in the portal and by the photographer in the studio. */
export function Thread({ id, asAdmin, other, button, news, onRead, onError }: { id: string; asAdmin: boolean; other: string; button: string; news: number; onRead: () => void; onError: (text: string) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLOListElement>(null);
  const load = useLoad(() => ask(supabase.from("messages").select("*").eq("conversation_id", id).order("created_at")), [id, news]);
  const list = load.data ?? [];
  const last = list.at(-1)?.id;

  useEffect(() => {
    const channel = supabase.channel(`thread-${id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` }, load.reload).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [id, load.reload]);

  const read = useRef(onRead);
  read.current = onRead;
  useEffect(() => {
    if (!last) return;
    box.current!.scrollTop = box.current!.scrollHeight;
    ask(supabase.rpc("read_conversation", { p_conversation: id })).then(() => read.current(), explain);
  }, [id, last]);

  const send = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      await ask(supabase.rpc("send_message", { p_conversation: id, p_body: text }));
      setText("");
      load.reload();
    } catch (e) { onError(explain(e)); } finally { setBusy(false); }
  };

  return (
    <div className="thread">
      <ol ref={box} className="thread__list" aria-label="Messages" tabIndex={0}>
        {load.error && <li role="alert">{load.error}</li>}
        {list.map((m, i) => {
          const day = dayOf(m.created_at);
          const mine = m.from_admin === asAdmin;
          return (
            <li key={m.id} className={mine ? "is-mine" : ""}>
              {(!i || dayOf(list[i - 1].created_at) !== day) && <p className="thread__day">{plainDay(day)}</p>}
              <div><span className="sr-only">{mine ? "You" : other}: </span><p>{m.body}</p><time dateTime={m.created_at}>{ago(m.created_at)}</time></div>
            </li>
          );
        })}
      </ol>
      <form className="thread__write" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <Field label={`Write to ${other}`}>
          {(p) => <textarea {...p} rows={2} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } }} />}
        </Field>
        <button className={button} disabled={busy || !text.trim()}>{busy ? "Sending…" : "Send"}</button>
      </form>
    </div>
  );
}
