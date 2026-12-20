export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** The portal and the live studio are open only when the site is connected to Supabase. */
export const PORTAL_ON = !!SUPABASE_URL && !!SUPABASE_KEY;
