import { useMemo, useState } from "react";
import { plural } from "../../admin/lib/format";
import { Field } from "../../admin/ui";
import { useUrl } from "../../lib/router";
import { BASE, ask, askAll, explain, supabase, useLoad, type Row } from "../../lib/supabase";
import { plainDay } from "../../lib/studioTime";
import { Problem, useSend } from "../Auth";
import { Comment, PhotoGrid, useFavourites, Viewer, withThumbs, type Picking, type Shot } from "../photos";
import { Dialog, Empty, Head, I, IconButton, SELECTION_STATUS, Show, Status, usePortal } from "../ui";
import { isExpired } from "./Galleries";

type Pick = { photo_id: string; comment: string };
type Selection = Row<"photo_selections"> & { selection_items: Pick[] };

export function Gallery({ id }: { id: string }) {
  const { news } = usePortal();
  const load = useLoad(async () => {
    const [gallery, albums, rows, selection] = await Promise.all([
      ask(supabase.from("galleries").select("*, services(title)").eq("id", id).maybeSingle()) as Promise<(Row<"galleries"> & { services: { title: string } | null }) | null>,
      ask(supabase.from("albums").select("*").eq("gallery_id", id).order("position")),
      askAll((a, b) => supabase.from("photos").select("*").eq("gallery_id", id).order("position").order("file_name").order("id").range(a, b)),
      ask(supabase.from("photo_selections").select("*, selection_items(photo_id, comment)").eq("gallery_id", id).maybeSingle()) as Promise<Selection | null>,
    ]);
    return { gallery, albums, shots: await withThumbs(rows), selection };
  }, [id, news]);
  return (
    <Show from={load}>
      {(d) => !d.gallery
        ? <Empty title="This gallery is not available" action={<a className="btn btn--ghost" href={`${BASE}/galleries`}>My galleries</a>}>It may have been closed, or it belongs to another account.</Empty>
        : <Open gallery={d.gallery} albums={d.albums} shots={d.shots} selection={d.selection} reload={load.reload} setPicks={(fn) => load.set((x) => ({ ...x, selection: fn(x.selection) }))} />}
    </Show>
  );
}

function Open({ gallery: g, albums, shots, selection, reload, setPicks }: {
  gallery: Row<"galleries"> & { services: { title: string } | null }; albums: Row<"albums">[]; shots: Shot[]; selection: Selection | null;
  reload: () => void; setPicks: (fn: (s: Selection | null) => Selection | null) => void;
}) {
  const { say } = usePortal();
  const fav = useFavourites();
  const asked = useUrl().searchParams.get("album");
  const album = albums.find((a) => a.id === asked);
  const [only, setOnly] = useState<"all" | "fav" | "picked">("all");
  const [at, setAt] = useState<string>();
  const [review, setReview] = useState(false);

  const items = selection?.selection_items ?? [];
  const status = selection?.status ?? "draft";
  const ids = useMemo(() => new Set(items.map((i) => i.photo_id)), [items]);
  const limit = g.selection_limit;
  const over = isExpired(g);
  const locked = status !== "draft";

  const picking: Picking = {
    ids, locked,
    comments: Object.fromEntries(items.map((i) => [i.photo_id, i.comment])),
    toggle: async (photo) => {
      const on = !ids.has(photo);
      if (on && limit && ids.size >= limit) return say(`Your package includes ${plural(limit, "photo")}. Remove one to choose another.`, "error");
      const blank = { id: "", gallery_id: g.id, client_id: g.client_id, status: "draft", note: "", submitted_at: null, submissions: [], updated_at: "", selection_items: [] } satisfies Selection;
      const change = (there: boolean) => setPicks((s) => {
        const was = s ?? blank;
        const others = was.selection_items.filter((i) => i.photo_id !== photo);
        return { ...was, selection_items: there ? [...others, { photo_id: photo, comment: items.find((i) => i.photo_id === photo)?.comment ?? "" }] : others };
      });
      change(on);
      try { await ask(supabase.rpc("set_selected", { p_photo: photo, p_on: on })); } catch (e) { change(!on); say(explain(e), "error"); }
    },
    comment: async (photo, text) => {
      try {
        await ask(supabase.rpc("set_selection_comment", { p_photo: photo, p_comment: text }));
        setPicks((s) => s && { ...s, selection_items: s.selection_items.map((i) => (i.photo_id === photo ? { ...i, comment: text.trim() } : i)) });
        say("Comment saved.");
      } catch (e) { say(explain(e), "error"); }
    },
  };

  const inAlbum = album ? shots.filter((s) => s.album_id === album.id) : shots;
  const shown = inAlbum.filter((s) => only === "all" || (only === "fav" ? fav.ids.has(s.id) : ids.has(s.id)));
  // Keeps the open photo open when it leaves the filtered list, for example when its heart is removed.
  const [held, setHeld] = useState<Shot[]>([]);
  const index = held.findIndex((s) => s.id === at);
  const open = (i: number) => { setHeld(shown); setAt(shown[i].id); };
  const favHere = inAlbum.filter((s) => fav.ids.has(s.id)).length, pickedHere = inAlbum.filter((s) => ids.has(s.id)).length;

  return (
    <>
      <Head title={g.title} back={{ href: `${BASE}/galleries`, label: "My galleries" }}
        lede={[g.services?.title, g.shoot_date && plainDay(g.shoot_date, true), shots.length > 0 && plural(shots.length, "photo")].filter(Boolean).join(", ")}>
        {shots.some((s) => s.approved_at) && <a className="btn btn--ghost" href={`${BASE}/downloads?gallery=${g.id}`}>Downloads</a>}
      </Head>
      {g.description && <p className="ptl-lede">{g.description}</p>}
      {over ? (
        <Empty title="This gallery has closed" action={<a className="btn btn--solid" href={`${BASE}/messages`}>Send a message</a>}>It was open until {plainDay(g.expires_on!, true)}. Harikishan can open it again for you.</Empty>
      ) : !shots.length ? <Empty title="No photos here yet">They are on their way. We will send you a note when they arrive.</Empty> : (
        <>
          {albums.length > 0 && (
            <nav className="ptl-albums" aria-label="Albums">
              <a href={`${BASE}/galleries/${g.id}`} aria-current={!album ? "true" : undefined}><span className="ptl-tile__photo"><img src={(shots.find((s) => s.id === g.cover_photo_id) ?? shots[0]).thumb} alt="" /></span><strong>Everything</strong><small>{plural(shots.length, "photo")}</small></a>
              {albums.map((a) => {
                const own = shots.filter((s) => s.album_id === a.id);
                const cover = own.find((s) => s.id === a.cover_photo_id) ?? own[0];
                return <a key={a.id} href={`${BASE}/galleries/${g.id}?album=${a.id}`} aria-current={a === album ? "true" : undefined}><span className="ptl-tile__photo">{cover ? <img src={cover.thumb} alt="" /> : <I.image />}</span><strong>{a.title}</strong><small>{plural(own.length, "photo")}</small></a>;
              })}
            </nav>
          )}
          {album?.description && <p className="ptl-lede">{album.description}</p>}
          <div className="ptl-filter" role="group" aria-label="Photos to show">
            {([["all", "All", inAlbum.length], ["fav", "Favourites", favHere], ["picked", "Selected", pickedHere]] as const).map(([k, label, n]) => (
              <button key={k} type="button" className={`ptl-chip ${only === k ? "is-on" : ""}`} aria-pressed={only === k} onClick={() => setOnly(k)}>{label} {n}</button>
            ))}
            {g.select_by && !locked && <p className="ptl-quiet">Please choose by {plainDay(g.select_by)}</p>}
          </div>
          {shown.length ? (
            <PhotoGrid shots={shown} onOpen={open}>
              {(s) => (
                <>
                  <IconButton icon="heart" label={`Favourite ${s.file_name}`} on={fav.ids.has(s.id)} onClick={() => fav.toggle(s.id)} />
                  <IconButton icon="check" label={`Select ${s.file_name} for editing`} on={ids.has(s.id)} disabled={locked} onClick={() => picking.toggle(s.id)} />
                </>
              )}
            </PhotoGrid>
          ) : <Empty title={only === "fav" ? "No favourites here yet" : only === "picked" ? "Nothing selected yet" : "This album is empty"}>{only === "fav" ? "Tap the heart on a photo to keep it here." : only === "picked" ? "Tap the tick on the photos you want edited." : undefined}</Empty>}

          <div className="ptl-pickbar">
            <p>{locked ? <Status is={status} label={`Selection ${SELECTION_STATUS[status].toLowerCase()}`} /> : <><strong>{ids.size}</strong>{limit ? ` of ${limit}` : ""} selected for editing</>}</p>
            <button type="button" className="btn btn--solid" disabled={!ids.size && !locked} onClick={() => setReview(true)}>{locked ? "See selection" : "Review and submit"}</button>
          </div>
          {review && <Review g={g} shots={shots} selection={selection} picking={picking} onClose={() => setReview(false)} done={() => { setReview(false); reload(); }} />}
          {index >= 0 && <Viewer shots={held} index={index} onIndex={(i) => setAt(held[i].id)} onClose={() => setAt(undefined)} fav={fav} picking={picking} />}
        </>
      )}
    </>
  );
}

function Review({ g, shots, selection, picking, onClose, done }: { g: Row<"galleries">; shots: Shot[]; selection: Selection | null; picking: Picking; onClose: () => void; done: () => void }) {
  const { say } = usePortal();
  const [note, setNote] = useState(selection?.note ?? "");
  const [editing, setEditing] = useState("");
  const { busy, error, send } = useSend();
  const chosen = shots.filter((s) => picking.ids.has(s.id));
  return (
    <Dialog title={picking.locked ? "Your selection" : `${plural(chosen.length, "photo")} for editing`} onClose={onClose} className="is-wide">
      {!chosen.length && <p>Nothing is selected.</p>}
      <ul className="ptl-review">
        {chosen.map((s) => (
          <li key={s.id}>
            <img src={s.thumb} alt="" />
            <div>
              <strong>{s.file_name}</strong>
              {editing === s.id ? <Comment value={picking.comments[s.id]} locked={false} save={(t) => picking.comment(s.id, t).then(() => setEditing(""))} /> : (
                <>
                  {picking.comments[s.id] && <p>{picking.comments[s.id]}</p>}
                  {!picking.locked && <p className="ptl-row"><button type="button" className="ptl-link" onClick={() => setEditing(s.id)}>{picking.comments[s.id] ? "Edit comment" : "Add comment"}</button><button type="button" className="ptl-link" onClick={() => picking.toggle(s.id)}>Remove</button></p>}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      {picking.locked ? (selection?.note && <p className="ptl-quote">{selection.note}</p>) : (
        <form className="ptl-form" onSubmit={(e) => { e.preventDefault(); send(async () => { await ask(supabase.rpc("submit_selection", { p_gallery: g.id, p_note: note })); say("Your selection is submitted."); done(); }); }}>
          <Field label="Note to Harikishan (optional)">{(p) => <textarea {...p} rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
          <p className="ptl-quiet">After you submit, the selection is locked while the photos are edited.</p>
          <Problem>{error}</Problem>
          <div className="ptl-row"><button className="btn btn--solid" disabled={busy || !chosen.length}>{busy ? "Submitting…" : "Submit selection"}</button><button type="button" className="btn btn--ghost" onClick={onClose}>Keep choosing</button></div>
        </form>
      )}
    </Dialog>
  );
}
