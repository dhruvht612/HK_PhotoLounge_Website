import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ask, explain, sign, supabase, type Row } from "../lib/supabase";
import { fmtBytes } from "../admin/lib/format";
import { shortDay } from "../lib/studioTime";
import { Field } from "../admin/ui";
import { I, IconButton, usePortal } from "./ui";

export type PhotoRow = Row<"photos">;
export interface Shot extends PhotoRow { thumb: string }

export const withThumbs = async (rows: PhotoRow[]): Promise<Shot[]> => {
  const urls = await sign("previews", rows.map((r) => r.thumb_path));
  return rows.map((r) => ({ ...r, thumb: urls[r.thumb_path] }));
};

/** Which photos are hearted. Changes show at once and roll back if the server says no. */
export function useFavourites() {
  const { say } = usePortal();
  const [ids, setIds] = useState<Set<string>>();
  useEffect(() => {
    let on = true;
    ask(supabase.from("photo_favourites").select("photo_id")).then((r) => on && setIds(new Set(r.map((x) => x.photo_id))), (e) => on && say(explain(e), "error"));
    return () => { on = false; };
  }, [say]);
  const toggle = useCallback(async (id: string) => {
    const was = ids?.has(id);
    const put = (there: boolean) => setIds((s) => { const n = new Set(s); if (there) n.add(id); else n.delete(id); return n; });
    put(!was);
    try {
      await ask(was ? supabase.from("photo_favourites").delete().eq("photo_id", id) : supabase.from("photo_favourites").insert({ photo_id: id }));
    } catch (e) {
      if ((e as { code?: string }).code === "23505") return; // already a favourite, from another tab
      put(!!was);
      say(explain(e), "error");
    }
  }, [ids, say]);
  return { ids: ids ?? new Set<string>(), toggle };
}

/** Rows of photos at their own proportions, in the photographer's order. */
export function PhotoGrid({ shots, onOpen, children }: { shots: Shot[]; onOpen: (i: number) => void; children?: (s: Shot) => ReactNode }) {
  return (
    <ul className="ptl-grid">
      {shots.map((s, i) => (
        <li key={s.id} style={{ ["--ratio" as string]: (s.width / s.height).toFixed(4) }}>
          <button type="button" className="ptl-grid__open" onClick={() => onOpen(i)} aria-label={`Open ${s.file_name}, photo ${i + 1} of ${shots.length}`}>
            <img src={s.thumb} alt="" loading="lazy" decoding="async" width={s.width} height={s.height} />
          </button>
          {children && <div className="ptl-grid__tools">{children(s)}</div>}
        </li>
      ))}
    </ul>
  );
}

export interface Picking { ids: Set<string>; locked: boolean; toggle: (id: string) => void; comments: Record<string, string>; comment: (id: string, text: string) => Promise<void> }

const MAX = 4;
export function Viewer({ shots, index, onIndex, onClose, fav, picking }: {
  shots: Shot[]; index: number; onIndex: (i: number) => void; onClose: () => void; fav: ReturnType<typeof useFavourites>; picking?: Picking;
}) {
  const shot = shots[index];
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [big, setBig] = useState<Record<string, string>>({});
  const [info, setInfo] = useState(false);
  const [note, setNote] = useState(false);
  const [view, setView] = useState({ z: 1, x: 0, y: 0 });
  const [slide, setSlide] = useState(0);
  const touch = useRef(new Map<number, { x: number; y: number }>());
  const from = useRef({ x: 0, y: 0, gap: 0, view, moved: false });

  useLayoutEffect(() => {
    const d = dialog.current!;
    d.showModal();
    stage.current?.focus();
    return () => d.close();
  }, []);

  const go = useCallback((by: number) => {
    const to = index + by;
    if (to >= 0 && to < shots.length) onIndex(to);
  }, [index, onIndex, shots.length]);

  useEffect(() => { setView({ z: 1, x: 0, y: 0 }); setSlide(0); setNote(false); }, [shot?.id]);

  // The large version of this photo and its neighbours.
  useEffect(() => {
    let on = true;
    const near = [0, 1, -1].map((d) => shots[index + d]?.preview_path);
    sign("previews", near).then((urls) => {
      if (!on) return;
      setBig((b) => ({ ...b, ...urls }));
      for (const u of Object.values(urls)) if (u) new Image().src = u;
    }, explain);
    return () => { on = false; };
  }, [index, shots]);

  /** Keeps at least the edge of the photo on screen. */
  const place = (z: number, x: number, y: number) => {
    const box = stage.current!.getBoundingClientRect();
    const zoom = Math.min(MAX, Math.max(1, z));
    const lim = (size: number) => ((zoom - 1) * size) / 2;
    setView({ z: zoom, x: Math.max(-lim(box.width), Math.min(lim(box.width), x)), y: Math.max(-lim(box.height), Math.min(lim(box.height), y)) });
  };
  const zoomTo = (z: number) => place(z, z === 1 ? 0 : view.x, z === 1 ? 0 : view.y);

  const start = () => {
    const pts = [...touch.current.values()];
    from.current = {
      x: pts.reduce((n, p) => n + p.x, 0) / pts.length, y: pts.reduce((n, p) => n + p.y, 0) / pts.length,
      gap: pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0, view, moved: from.current.moved,
    };
  };
  const onDown = (e: React.PointerEvent) => {
    if (e.button) return;
    stage.current!.setPointerCapture(e.pointerId);
    if (!touch.current.size) from.current.moved = false;
    touch.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    start();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!touch.current.has(e.pointerId)) return;
    touch.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...touch.current.values()];
    const s = from.current;
    const dx = pts.reduce((n, p) => n + p.x, 0) / pts.length - s.x, dy = pts.reduce((n, p) => n + p.y, 0) / pts.length - s.y;
    if (Math.hypot(dx, dy) > 6) s.moved = true;
    if (s.gap) { s.moved = true; place((s.view.z * Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)) / s.gap, s.view.x + dx, s.view.y + dy); }
    else if (s.view.z > 1) place(s.view.z, s.view.x + dx, s.view.y + dy);
    else setSlide(dx);
  };
  const onUp = (e: React.PointerEvent) => {
    if (!touch.current.delete(e.pointerId)) return;
    if (touch.current.size) return start();
    if (Math.abs(slide) > 70) go(slide < 0 ? 1 : -1);
    setSlide(0);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as Element).closest("textarea")) return;
    const act: Record<string, () => void> = {
      ArrowRight: () => go(1), ArrowLeft: () => go(-1), Home: () => onIndex(0), End: () => onIndex(shots.length - 1),
      "+": () => zoomTo(view.z + 1), "=": () => zoomTo(view.z + 1), "-": () => zoomTo(view.z - 1), "0": () => zoomTo(1),
      f: () => fav.toggle(shot.id), i: () => setInfo((v) => !v),
    };
    if (e.ctrlKey || e.metaKey || e.altKey || !act[e.key]) return;
    e.preventDefault();
    act[e.key]();
  };

  if (!shot) return null;
  const picked = picking?.ids.has(shot.id);
  const meta = shot.meta as Record<string, string | undefined>;
  const facts: [string, string | undefined][] = [
    ["File", shot.file_name], ["Size", `${shot.width} × ${shot.height}, ${fmtBytes(shot.bytes)}`], ["Taken", meta.taken && shortDay(meta.taken)],
    ["Camera", meta.camera], ["Lens", meta.lens], ["Settings", meta.settings],
  ];
  return (
    <dialog ref={dialog} className="ptl-viewer" aria-label={`${shot.file_name}, photo ${index + 1} of ${shots.length}`} onKeyDown={onKey} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="ptl-viewer__bar">
        <p aria-live="polite">{index + 1} of {shots.length}</p>
        <IconButton icon="info" label="Photo details" on={info} onClick={() => setInfo(!info)} />
        <IconButton icon={view.z > 1 ? "zoomOut" : "zoomIn"} label={view.z > 1 ? "Zoom out" : "Zoom in"} onClick={() => zoomTo(view.z > 1 ? 1 : 2.5)} />
        <IconButton icon="close" label="Close" onClick={onClose} />
      </div>
      <div
        ref={stage} tabIndex={-1} className={`ptl-viewer__stage ${view.z > 1 ? "is-zoomed" : ""}`}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onDoubleClick={() => zoomTo(view.z > 1 ? 1 : 2.5)}
        onWheel={(e) => { if (e.ctrlKey || view.z > 1) place(view.z * (e.deltaY < 0 ? 1.15 : 0.87), view.x, view.y); }}
      >
        <img
          key={shot.id} src={big[shot.preview_path] || shot.thumb} alt={shot.file_name} draggable={false}
          className={touch.current.size ? "is-held" : ""} style={{ transform: `translate(${view.x + slide}px, ${view.y}px) scale(${view.z})` }}
        />
      </div>
      <button type="button" className="ptl-icon ptl-viewer__prev" aria-label="Previous photo" disabled={index === 0} onClick={() => go(-1)}><I.chevronLeft size={24} /></button>
      <button type="button" className="ptl-icon ptl-viewer__next" aria-label="Next photo" disabled={index === shots.length - 1} onClick={() => go(1)}><I.chevronRight size={24} /></button>
      {info && <dl className="ptl-viewer__info">{facts.map(([k, v]) => v && <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      {note && picking && <Comment key={shot.id} value={picking.comments[shot.id] ?? ""} locked={picking.locked} save={(t) => picking.comment(shot.id, t).then(() => setNote(false))} />}
      <div className="ptl-viewer__foot">
        <button type="button" className={`ptl-chip ${fav.ids.has(shot.id) ? "is-on" : ""}`} aria-pressed={fav.ids.has(shot.id)} onClick={() => fav.toggle(shot.id)}><I.heart /> Favourite</button>
        {picking && <button type="button" className={`ptl-chip ${picked ? "is-on" : ""}`} aria-pressed={picked} disabled={picking.locked} onClick={() => picking.toggle(shot.id)}><I.check /> {picked ? "Selected" : "Select"}</button>}
        {picking && picked && <button type="button" className={`ptl-chip ${picking.comments[shot.id] ? "is-on" : ""}`} aria-expanded={note} onClick={() => setNote(!note)}><I.inquiries /> Comment</button>}
      </div>
    </dialog>
  );
}

export function Comment({ value, locked, save }: { value: string; locked: boolean; save: (text: string) => Promise<void> }) {
  const [text, setText] = useState(value);
  const [busy, setBusy] = useState(false);
  return (
    <form className="ptl-comment" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await save(text).finally(() => setBusy(false)); }}>
      <Field label="Comment for the editor">{(p) => <textarea {...p} rows={2} maxLength={500} disabled={locked} value={text} onChange={(e) => setText(e.target.value)} />}</Field>
      {!locked && <button className="btn btn--ghost" disabled={busy || text.trim() === value}>Save comment</button>}
    </form>
  );
}
