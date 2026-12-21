import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { ask, BASE, explain, forgetLinks, supabase } from "./supabase";

export type Role = "client" | "admin";
export interface Session {
  /** False until we know whether someone is signed in and who they are. */
  ready: boolean;
  user: User | null;
  role: Role | null;
  error: string;
}

/** Who is signed in. The role decides which screens to show; the database decides what they can reach. */
export function useSession(): Session {
  const [user, setUser] = useState<User | null>();
  const [known, setKnown] = useState<{ id: string; role: Role | null; error: string }>();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") forgetLinks();
      setUser(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const id = user?.id;
  useEffect(() => {
    if (!id) return;
    let on = true;
    ask(supabase.from("user_roles").select("role").eq("user_id", id).single()).then(
      (r) => on && setKnown({ id, role: r.role as Role, error: "" }),
      (e) => on && setKnown({ id, role: null, error: explain(e) }),
    );
    return () => { on = false; };
  }, [id]);

  const mine = known && known.id === id ? known : undefined;
  return { ready: user === null || !!mine, user: user ?? null, role: mine?.role ?? null, error: mine?.error ?? "" };
}

/** Only ever back into the portal, so a crafted link cannot send someone elsewhere after signing in. */
export const safeNext = (next: string | null) => (next && new RegExp(`^${BASE}(/|\\?|$)`).test(next) ? next : BASE);
