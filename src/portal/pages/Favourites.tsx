import { useState } from "react";
import { BASE, askAll, supabase, useLoad } from "../../lib/supabase";
import { PhotoGrid, useFavourites, Viewer, withThumbs, type PhotoRow, type Shot } from "../photos";
import { Empty, Head, IconButton, Show, usePortal } from "../ui";

export function Favourites() {
  const { news } = usePortal();
  const fav = useFavourites();
  const [at, setAt] = useState<string>();
  const [held, setHeld] = useState<Shot[]>([]);
  const load = useLoad(async () => {
    // "!inner" leaves out favourites from galleries that have closed.
    const rows = await askAll((a, b) => supabase.from("photo_favourites").select("created_at, photos!inner(*)").order("created_at", { ascending: false }).order("photo_id").range(a, b));
    return withThumbs(rows.map((r) => r.photos as unknown as PhotoRow));
  }, [news]);
  return (
    <>
      <Head title="Favourites" lede="Every photo you have hearted, from all your galleries." />
      <Show from={load}>
        {(all) => {
          const shots = all.filter((s) => fav.ids.has(s.id));
          const index = held.findIndex((s) => s.id === at);
          return (
            <>
              {shots.length ? (
                <PhotoGrid shots={shots} onOpen={(i) => { setHeld(shots); setAt(shots[i].id); }}>
                  {(s) => <IconButton icon="heart" label={`Remove ${s.file_name} from favourites`} on onClick={() => fav.toggle(s.id)} />}
                </PhotoGrid>
              ) : <Empty title="No favourites yet" action={<a className="btn btn--solid" href={`${BASE}/galleries`}>Open my galleries</a>}>Tap the heart on any photo and it will be kept here.</Empty>}
              {index >= 0 && <Viewer shots={held} index={index} onIndex={(i) => setAt(held[i].id)} onClose={() => setAt(undefined)} fav={fav} />}
            </>
          );
        }}
      </Show>
    </>
  );
}
