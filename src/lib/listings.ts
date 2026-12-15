import {
  demoProperties,
  isPropertyType,
  isSaleStatus,
  isZone,
  type Property,
  type PropertyType,
  type Transaction,
  type Zone,
} from "@/lib/properties";
import { getPublicClient, isSupabaseConfigured, photoUrl } from "@/lib/supabase";

/** Row shapes as stored in Supabase (snake_case). */
export interface PropertyRow {
  id: string;
  slug: string;
  title: string;
  type: string;
  transaction: string;
  zone: string;
  location: string;
  price_mad: number | string;
  price_eur: number | string | null;
  area: number;
  bedrooms: number;
  bathrooms: number;
  description: string;
  features: string[] | null;
  video_url: string | null;
  is_featured: boolean;
  status: "draft" | "published";
  sale_status: string;
  sold_at: string | null;
  source_ref: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PhotoRow {
  id: string;
  property_id: string;
  path: string;
  thumb_path: string;
  width: number | null;
  height: number | null;
  position: number;
}

export const PROPERTY_COLUMNS =
  "id, slug, title, type, transaction, zone, location, price_mad, price_eur, area, bedrooms, bathrooms, description, features, video_url, is_featured, status, sale_status, sold_at, source_ref, published_at, created_at, updated_at";
export const PHOTO_COLUMNS = "id, property_id, path, thumb_path, width, height, position";

// Postgres numeric comes back as a string.
const num = (v: number | string | null): number | null =>
  v === null ? null : typeof v === "number" ? v : Number(v);

export function sortPhotos<T extends { position: number }>(photos: T[]): T[] {
  return [...photos].sort((a, b) => a.position - b.position);
}

/** Maps a database row to the shape used by the public pages (id = URL slug). */
export function rowToProperty(row: PropertyRow, photos: PhotoRow[]): Property {
  const ordered = sortPhotos(photos);
  const gallery = ordered.map((p) => photoUrl(p.path));
  const cover = ordered[0];
  return {
    id: row.slug,
    title: row.title,
    type: (isPropertyType(row.type) ? row.type : "Villa") as PropertyType,
    transaction: (row.transaction === "location" ? "location" : "vente") as Transaction,
    zone: (isZone(row.zone) ? row.zone : "Guéliz") as Zone,
    location: row.location || row.zone,
    priceMad: num(row.price_mad) ?? 0,
    priceEur: num(row.price_eur),
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    area: row.area,
    image: cover ? photoUrl(cover.thumb_path) : "/placeholder-property.svg",
    gallery: gallery.length > 0 ? gallery : ["/placeholder-property.svg"],
    description: row.description,
    features: row.features ?? [],
    featured: row.is_featured,
    videoUrl: row.video_url,
    saleStatus: isSaleStatus(row.sale_status) ? row.sale_status : "available",
  };
}

type WithPhotos = PropertyRow & { property_photos: PhotoRow[] | null };

/** Turns a Supabase error into the exact fix to apply (shown in the terminal and in /admin). */
export function explainSupabaseError(
  error: { message?: string | undefined; code?: string | undefined } | null,
): string {
  const message = error?.message ?? "";
  const code = error?.code ?? "";
  if (code === "PGRST205" || code === "42P01" || /schema cache|does not exist/i.test(message)) {
    return "Les tables Supabase n'existent pas encore : exécutez supabase/migrations/20261209120000_listings.sql dans le SQL Editor (docs/SUPABASE.md, étape 2).";
  }
  if (code === "42501" || /permission denied/i.test(message)) {
    return "Droits d'accès Supabase manquants : exécutez supabase/migrations/20261212170000_grants.sql dans le SQL Editor (docs/SUPABASE.md, étape 2).";
  }
  if (/invalid api key|no api key|jwt|apikey/i.test(message) || code === "PGRST301") {
    return "Clé Supabase refusée : vérifiez VITE_SUPABASE_PUBLISHABLE_KEY dans le fichier .env, puis relancez le site.";
  }
  if (/fetch failed|failed to fetch|network|enotfound|econnrefused/i.test(message)) {
    return "Supabase est injoignable : vérifiez VITE_SUPABASE_URL dans le fichier .env (https://xxxx.supabase.co).";
  }
  return `Erreur Supabase : ${message || "inconnue"}`;
}

export interface ListingsResult {
  properties: Property[];
  /** Set when the listings could not be loaded; pages stay up and show a notice. */
  error: string | null;
}

/** Never throws: a database problem must not take the whole site down. */
export async function loadPublishedProperties(): Promise<ListingsResult> {
  try {
    return { properties: await listPublishedProperties(), error: null };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    console.error(`[Prestige Living] ${error}`);
    return { properties: [], error };
  }
}

/** Published properties, newest first. Falls back to examples when Supabase is not set up. */
export async function listPublishedProperties(): Promise<Property[]> {
  if (!isSupabaseConfigured) return demoProperties;
  const { data, error } = await getPublicClient()
    .from("properties")
    .select(`${PROPERTY_COLUMNS}, property_photos(${PHOTO_COLUMNS})`)
    .eq("status", "published")
    .order("published_at", { ascending: false });
  if (error) throw new Error(explainSupabaseError(error));
  return (data as unknown as WithPhotos[]).map((r) => rowToProperty(r, r.property_photos ?? []));
}

export async function getPublishedProperty(slug: string): Promise<Property | null> {
  if (!isSupabaseConfigured) return demoProperties.find((p) => p.id === slug) ?? null;
  const { data, error } = await getPublicClient()
    .from("properties")
    .select(`${PROPERTY_COLUMNS}, property_photos(${PHOTO_COLUMNS})`)
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    console.error(`[Prestige Living] ${explainSupabaseError(error)}`);
    throw new Error(explainSupabaseError(error));
  }
  if (!data) return null;
  const row = data as unknown as WithPhotos;
  return rowToProperty(row, row.property_photos ?? []);
}

/** Home page selection: "coups de cœur" first, otherwise the latest listings. */
export function pickHighlights(list: Property[], count = 3): Property[] {
  const featured = list.filter((p) => p.featured);
  return (featured.length > 0 ? featured : list).slice(0, count);
}
