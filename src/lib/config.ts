export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** Connected to Supabase: the real portal and the real studio. */
export const LIVE = !!SUPABASE_URL && !!SUPABASE_KEY;

/** VITE_DEMO_PORTAL=true opens the portal on sample data (portal/demo.ts). A real connection always wins. */
export const DEMO_PORTAL = !LIVE && import.meta.env.VITE_DEMO_PORTAL === "true";

export const PORTAL_ON = LIVE || DEMO_PORTAL;
