import { useState } from "react";
import { fmtBytes, plural } from "../../admin/lib/format";
import { SUPABASE_URL } from "../../lib/config";
import { useUrl } from "../../lib/router";
import { ask, askAll, BASE, DEMO, explain, supabase, useLoad, type Row } from "../../lib/supabase";
import { ago } from "../../lib/studioTime";
import { withThumbs } from "../photos";
import { Empty, Head, I, Show, usePortal } from "../ui";
import { isExpired } from "./Galleries";

type Version = "web" | "full";
const save = (url: string, name = "") => {
  const a = Object.assign(document.createElement("a"), { href: url, rel: "noopener", download: name });
  document.body.append(a);
  a.click();
  a.remove();
};

export function Downloads() {
  const { news, say } = usePortal();
  const asked = useUrl().searchParams.get("gallery");
  const [busy, setBusy] = useState("");
  const load = useLoad(async () => {
    const [galleries, albums, photos, log] = await Promise.all([
      ask(supabase.from("galleries").select("*").order("published_at", { ascending: false })),
      ask(supabase.from("albums").select("*").order("position")),
      askAll((a, b) => supabase.from("photos").select("*").not("approved_at", "is", null).order("position").order("file_name").order("id").range(a, b)),
      ask(supabase.from("download_logs").select("*").order("created_at", { ascending: false }).limit(20)),
    ]);
    return { galleries, albums, shots: await withThumbs(photos), log };
  }, [news]);

  const run = async (key: string, work: () => Promise<void>) => {
    setBusy(key);
    try { await work(); load.reload(); } catch (e) { say(explain(e), "error"); } finally { setBusy(""); }
  };
  const one = (id: string, version: Version) => run(id + version, async () => {
    const [file] = await ask(supabase.rpc("request_download", { p_photo: id, p_version: version }));
    save((await ask(supabase.storage.from(file.bucket).createSignedUrl(file.path, 60, { download: file.name }))).signedUrl, file.name);
  });
  const zip = (gallery: string, version: Version, album: string | undefined, name: string) => run((album ?? gallery) + version, async () => {
    const ticket = await ask(supabase.rpc("request_zip", { p_gallery: gallery, p_version: version, ...(album && { p_album: album }) }));
    // The demo packs the ZIP in the browser and answers with its address.
    if (DEMO) save(ticket, `${name}${version === "web" ? " (web)" : ""}.zip`);
    else save(`${SUPABASE_URL}/functions/v1/download-zip?ticket=${ticket}`);
    say("Your ZIP is being packed. It will appear in your downloads.");
  });
  const Zips = ({ g, a, n }: { g: Row<"galleries">; a?: string; n: string }) => (
    <span className="ptl-row">
      <button type="button" className="ptl-chip" disabled={!!busy} onClick={() => zip(g.id, "full", a, n)} aria-label={`Download ${n} as a full-size ZIP`}><I.download /> Full size</button>
      <button type="button" className="ptl-chip" disabled={!!busy} onClick={() => zip(g.id, "web", a, n)} aria-label={`Download ${n} as a web-size ZIP`}><I.download /> Web size</button>
    </span>
  );

  return (
    <>
      <Head title="Downloads" lede="Finished photos, ready to keep. Full size is for printing, web size is for sharing." />
      <Show from={load}>
        {({ galleries, albums, shots, log }) => {
          const ready = galleries.filter((g) => shots.some((s) => s.gallery_id === g.id)).sort((a, b) => +(b.id === asked) - +(a.id === asked));
          const waiting = galleries.filter((g) => !ready.includes(g));
          return (
            <>
              {!ready.length && <Empty title="Nothing to download yet" action={<a className="btn btn--ghost" href={`${BASE}/galleries`}>My galleries</a>}>When your edited photos are approved, they appear here.</Empty>}
              {ready.map((g) => {
                const own = shots.filter((s) => s.gallery_id === g.id);
                return (
                  <section key={g.id} className="ptl-section">
                    <div className="ptl-section__head"><h2>{g.title}</h2><p className="ptl-quiet">{plural(own.length, "photo")}, {fmtBytes(own.reduce((n, s) => n + s.bytes, 0))}</p><Zips g={g} n={g.title} /></div>
                    {albums.filter((a) => own.some((s) => s.album_id === a.id)).map((a) => (
                      <div key={a.id} className="ptl-section__album"><p><strong>{a.title}</strong> {plural(own.filter((s) => s.album_id === a.id).length, "photo")}</p><Zips g={g} a={a.id} n={a.title} /></div>
                    ))}
                    <ul className="ptl-files">
                      {own.map((s) => (
                        <li key={s.id}>
                          <img src={s.thumb} alt="" loading="lazy" />
                          <span><strong>{s.file_name}</strong><small>{s.width} × {s.height}, {fmtBytes(s.bytes)}</small></span>
                          <button type="button" className="ptl-link" disabled={!!busy} onClick={() => one(s.id, "full")} aria-label={`Download ${s.file_name}, full size`}>Full size</button>
                          <button type="button" className="ptl-link" disabled={!!busy} onClick={() => one(s.id, "web")} aria-label={`Download ${s.file_name}, web size`}>Web size</button>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
              {waiting.length > 0 && (
                <section className="ptl-section">
                  <h2>Not ready yet</h2>
                  <ul className="ptl-rows">{waiting.map((g) => <li key={g.id}><a href={`${BASE}/galleries/${g.id}`}><span><strong>{g.title}</strong><small>{isExpired(g) ? "This gallery has closed." : "The final photos have not been approved."}</small></span></a></li>)}</ul>
                </section>
              )}
              {log.length > 0 && (
                <section className="ptl-section">
                  <h2>Download history</h2>
                  <ul className="ptl-rows">{log.map((l) => <li key={l.id}><div><span><strong>{l.name}</strong><small>{l.version === "full" ? "Full size" : "Web size"}{l.photos > 1 ? `, ${plural(l.photos, "photo")}` : ""}</small></span><time dateTime={l.created_at}>{ago(l.created_at)}</time></div></li>)}</ul>
                </section>
              )}
            </>
          );
        }}
      </Show>
    </>
  );
}
