import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { explainSupabaseError } from "@/lib/listings";
import { getAdminClient, isSupabaseConfigured } from "@/lib/supabase";

export type AdminSession =
  | { status: "loading" }
  | { status: "unconfigured" }
  | { status: "signed-out" }
  | { status: "not-admin"; email: string }
  | { status: "error"; message: string }
  | { status: "ready"; email: string; userId: string };

interface AdminSessionValue {
  session: AdminSession;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AdminSessionValue | null>(null);

async function resolve(userId: string, email: string): Promise<AdminSession> {
  const { data, error } = await getAdminClient()
    .from("admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return { status: "error", message: explainSupabaseError(error) };
  if (!data) return { status: "not-admin", email };
  return { status: "ready", email, userId };
}

export function AdminSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AdminSession>({ status: "loading" });

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setSession({ status: "unconfigured" });
      return;
    }
    const auth = getAdminClient().auth;
    let cancelled = false;
    const apply = (user: { id: string; email?: string | undefined } | null | undefined) => {
      if (!user) {
        if (!cancelled) setSession({ status: "signed-out" });
        return;
      }
      void resolve(user.id, user.email ?? "").then((s) => {
        if (!cancelled) setSession(s);
      });
    };
    void auth.getSession().then(({ data }) => apply(data.session?.user));
    const { data: sub } = auth.onAuthStateChange((event, s) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        // Supabase advises against calling its client inside this callback: defer it.
        setTimeout(() => apply(s?.user), 0);
      }
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await getAdminClient().auth.signInWithPassword({ email, password });
    if (!error) return null;
    if (/invalid login credentials/i.test(error.message)) {
      return "Email ou mot de passe incorrect.";
    }
    if (/email not confirmed/i.test(error.message)) return "Adresse email non confirmée.";
    if (/invalid api key|fetch|network/i.test(error.message)) return explainSupabaseError(error);
    return "Connexion impossible pour le moment. Réessayez dans un instant.";
  }, []);

  const signOut = useCallback(async () => {
    await getAdminClient().auth.signOut();
    setSession({ status: "signed-out" });
  }, []);

  return <Ctx.Provider value={{ session, signIn, signOut }}>{children}</Ctx.Provider>;
}

export function useAdminSession(): AdminSessionValue {
  const value = useContext(Ctx);
  if (!value) throw new Error("useAdminSession doit être utilisé dans AdminSessionProvider.");
  return value;
}
