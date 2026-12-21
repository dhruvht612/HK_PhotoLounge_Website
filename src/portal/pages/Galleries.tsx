import { plural } from "../../admin/lib/format";
import { BASE, ask, sign, supabase, useLoad, type Row } from "../../lib/supabase";
import { dayOf, plainDay } from "../../lib/studioTime";
import { Empty, Head, I, SELECTION_STATUS, Show, Status, usePortal } from "../ui";

export type GalleryCard = Row<"galleries"> & { services: { title: string } | null; photos: { count: number }[]; cover: { preview_path: string } | null; photo_selections: { status: string } | null; image: string };

export async function loadGalleries(limit = 100): Promise<GalleryCard[]> {
  const rows = (await ask(
    supabase.from("galleries")
      .select("*, services(title), photos!photos_gallery_id_fkey(count), cover:photos!galleries_cover_photo_id_fkey(preview_path), photo_selections(status)")
      .order("published_at", { ascending: false }).limit(limit),
  )) as unknown as Omit<GalleryCard, "image">[];
  const urls = await sign("previews", rows.map((g) => g.cover?.preview_path));
  return rows.map((g) => ({ ...g, image: g.cover ? urls[g.cover.preview_path] : "" }));
}
export const isExpired = (g: { expires_on: string | null }) => !!g.expires_on && g.expires_on < dayOf(new Date());

export function GalleryTile({ g }: { g: GalleryCard }) {
  const over = isExpired(g);
  const status = g.photo_selections?.status;
  return (
    <a className={`ptl-tile ${over ? "is-over" : ""}`} href={`${BASE}/galleries/${g.id}`}>
      <span className="ptl-tile__photo">{g.image ? <img src={g.image} alt="" loading="lazy" /> : <I.image size={28} />}</span>
      <strong>{g.title}</strong>
      <span>{[g.services?.title, g.shoot_date && plainDay(g.shoot_date)].filter(Boolean).join(", ")}</span>
      <span>{over ? `Closed ${plainDay(g.expires_on!)}` : [plural(g.photos[0]?.count ?? 0, "photo"), g.expires_on && `open until ${plainDay(g.expires_on)}`].filter(Boolean).join(", ")}</span>
      {!over && status && status !== "draft" && <Status is={status} label={`Selection ${SELECTION_STATUS[status].toLowerCase()}`} />}
    </a>
  );
}

export function Galleries() {
  const { news } = usePortal();
  const load = useLoad(() => loadGalleries(), [news]);
  return (
    <>
      <Head title="My galleries" lede="Private to you. Only your account can open them." />
      <Show from={load}>
        {(list) => list.length
          ? <ul className="ptl-tiles">{list.map((g) => <li key={g.id}><GalleryTile g={g} /></li>)}</ul>
          : <Empty title="No galleries yet">After your session, your photos appear here and we send you a note.</Empty>}
      </Show>
    </>
  );
}
