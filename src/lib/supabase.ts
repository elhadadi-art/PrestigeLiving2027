import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Public values: the publishable (anon) key is meant to ship in browser code. All access
// control is enforced by Row Level Security in the database (supabase/migrations).
const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
const key = (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
  import.meta.env["VITE_SUPABASE_ANON_KEY"]) as string | undefined;

export const PHOTO_BUCKET = "property-photos";

export const isSupabaseConfigured = Boolean(url && key);

let publicClient: SupabaseClient | null = null;
let adminClient: SupabaseClient | null = null;

/** Read-only client for the public site. Safe on the server and in the browser. */
export function getPublicClient(): SupabaseClient {
  if (!url || !key) throw new Error("Supabase n'est pas configuré (VITE_SUPABASE_URL).");
  publicClient ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return publicClient;
}

/** Browser-only client that keeps the admin session. */
export function getAdminClient(): SupabaseClient {
  if (!url || !key) throw new Error("Supabase n'est pas configuré (VITE_SUPABASE_URL).");
  if (typeof window === "undefined")
    throw new Error("Le client admin s'utilise dans le navigateur.");
  adminClient ??= createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "prestige-admin" },
  });
  return adminClient;
}

export function photoUrl(path: string): string {
  return `${url ?? ""}/storage/v1/object/public/${PHOTO_BUCKET}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

/** Resumable (TUS) upload endpoint. Uses the direct storage host on hosted projects. */
export function resumableUploadEndpoint(): string {
  const base = url ?? "";
  const hosted = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(base);
  if (hosted) return `https://${hosted[1]}.storage.supabase.co/storage/v1/upload/resumable`;
  return `${base.replace(/\/$/, "")}/storage/v1/upload/resumable`;
}

export const supabasePublishableKey = key ?? "";
