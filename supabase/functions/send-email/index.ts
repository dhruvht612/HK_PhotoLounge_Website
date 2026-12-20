// Emails a notification. A database webhook on INSERT into public.notifications calls this (see supabase/README.md).
// Without RESEND_API_KEY it does nothing, so the portal works before email is set up.
import { supabase } from "../_shared/supabase.ts";

const env = (k: string) => Deno.env.get(k) ?? "";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const PREFERENCE: Record<string, string> = { booking: "email_bookings", message: "email_messages" };

Deno.serve(async (req) => {
  const secret = env("WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-webhook-secret") !== secret) return new Response("Not allowed", { status: 401 });

  const id = (await req.json().catch(() => null))?.record?.id;
  if (!/^[0-9a-f-]{36}$/.test(id ?? "")) return new Response("No record", { status: 400 });
  // Read it back instead of trusting the request.
  const [n] = await (await supabase(`/rest/v1/notifications?id=eq.${id}&emailed_at=is.null`)).json();
  if (!n) return new Response("Nothing to send");
  const [p] = await (await supabase(`/rest/v1/profiles?id=eq.${n.user_id}`)).json();
  if (!p?.email || !p[PREFERENCE[n.kind] ?? "email_galleries"]) return new Response("Not wanted");
  if (!env("RESEND_API_KEY")) return new Response("Email is not set up");

  const url = new URL(n.link, env("SITE_URL")).href;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env("RESEND_API_KEY")}`, "content-type": "application/json", "idempotency-key": n.id },
    body: JSON.stringify({
      from: env("EMAIL_FROM"),
      to: p.email,
      subject: n.title,
      text: `${n.title}\n\n${n.body}\n\n${url}\n\nHK Photo Lounge`,
      html: `<div style="font:16px/1.6 sans-serif;color:#10110f"><h1 style="font-size:20px">${esc(n.title)}</h1><p>${esc(n.body)}</p><p><a href="${esc(url)}">Open HK Photo Lounge</a></p></div>`,
    }),
  });
  if (!res.ok) {
    console.error("Email failed", res.status, await res.text());
    return new Response("Email failed", { status: 502 });
  }
  await supabase(`/rest/v1/notifications?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ emailed_at: new Date().toISOString() }) });
  return new Response("Sent");
});
