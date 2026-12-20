// Streams a ZIP of approved photos. The link carries a single-use ticket from request_zip(),
// so the browser saves straight to disk and nothing is held in memory.
import { downloadZip } from "../_shared/client-zip.js";
import { supabase } from "../_shared/supabase.ts";

const sorry = (text: string, status: number) => new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

Deno.serve(async (req) => {
  if (req.method !== "GET") return sorry("Method not allowed.", 405);
  const ticket = new URL(req.url).searchParams.get("ticket") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(ticket)) return sorry("This link is not complete.", 400);

  const redeemed = await supabase("/rest/v1/rpc/redeem_ticket", { method: "POST", body: JSON.stringify({ p_id: ticket }) });
  if (!redeemed.ok) {
    console.error(await redeemed.text());
    return sorry("The download could not start. Please try again.", 500);
  }
  const data: { zip_name: string; version: "web" | "full"; file_name: string; path: string }[] = await redeemed.json();
  if (!data.length) return sorry("This download link has expired. Go back to Downloads and start again.", 410);

  const { zip_name, version } = data[0];
  const used = new Set<string>();
  async function* files() {
    for (const row of data) {
      const file = await supabase(`/storage/v1/object/${version === "full" ? "originals" : "previews"}/${row.path}`);
      // Breaking the stream makes the browser report a failed download, not a ZIP with photos missing.
      if (!file.ok) throw new Error(`Could not read ${row.path}`);
      const base = version === "full" ? row.file_name : row.file_name.replace(/\.[^.]+$/, "") + "-web.jpg";
      let name = base;
      for (let n = 2; used.has(name.toLowerCase()); n++) name = base.replace(/(\.[^.]+)?$/, ` (${n})$1`);
      used.add(name.toLowerCase());
      yield { name, input: file };
    }
  }
  const safe = zip_name.replace(/[\\/:*?"<>|\r\n]+/g, " ").trim() || "photos";
  return new Response(downloadZip(files()).body, {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="photos.zip"; filename*=UTF-8''${encodeURIComponent(`${safe}.zip`)}`,
      "cache-control": "no-store",
    },
  });
});
