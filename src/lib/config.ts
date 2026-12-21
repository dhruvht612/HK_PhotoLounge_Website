export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** Connected to Supabase: the real portal and the real studio. */
export const LIVE = !!SUPABASE_URL && !!SUPABASE_KEY;

/** /demo is the client portal on sample data kept in the browser (portal/demo.ts). Open to anyone, with or without Supabase. */
export const isDemo = (at: { pathname: string; hash: string }) => /^\/demo(\/|$)/.test(at.pathname) && !/^#\/admin/.test(at.hash);
