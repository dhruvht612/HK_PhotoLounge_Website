// The service key skips row level security. It exists only here, inside the functions.
const BASE = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

export const supabase = (path: string, init: RequestInit = {}) =>
  fetch(BASE + path, { ...init, headers: { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json", ...init.headers } });
