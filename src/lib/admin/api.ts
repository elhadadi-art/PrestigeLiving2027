import {
  PHOTO_COLUMNS,
  PROPERTY_COLUMNS,
  sortPhotos,
  type PhotoRow,
  type PropertyRow,
} from "@/lib/listings";
import { getAdminClient, PHOTO_BUCKET } from "@/lib/supabase";
import { slugify, uniqueSlug, type PropertyPayload } from "@/lib/admin/form";

export type AdminProperty = PropertyRow & { photos: PhotoRow[] };

export const ADMIN_LIST_KEY = ["admin", "properties"] as const;

function fail(action: string, message: string): never {
  throw new Error(`${action} : ${message}`);
}

type RowWithPhotos = PropertyRow & { property_photos: PhotoRow[] | null };
const withPhotos = (r: RowWithPhotos): AdminProperty => {
  const { property_photos, ...row } = r;
  return { ...row, photos: sortPhotos(property_photos ?? []) };
};

export async function listProperties(): Promise<AdminProperty[]> {
  const { data, error } = await getAdminClient()
    .from("properties")
    .select(`${PROPERTY_COLUMNS}, property_photos(${PHOTO_COLUMNS})`)
    .order("updated_at", { ascending: false });
  if (error) fail("Chargement des biens impossible", error.message);
  return (data as unknown as RowWithPhotos[]).map(withPhotos);
}

export async function getProperty(id: string): Promise<AdminProperty | null> {
  const { data, error } = await getAdminClient()
    .from("properties")
    .select(`${PROPERTY_COLUMNS}, property_photos(${PHOTO_COLUMNS})`)
    .eq("id", id)
    .maybeSingle();
  if (error) fail("Chargement du bien impossible", error.message);
  return data ? withPhotos(data as unknown as RowWithPhotos) : null;
}

export async function createProperty(payload: PropertyPayload): Promise<string> {
  const db = getAdminClient();
  const base = slugify(payload.title);
  const { data: taken, error: slugError } = await db
    .from("properties")
    .select("slug")
    .like("slug", `${base}%`);
  if (slugError) fail("Création impossible", slugError.message);
  const slug = uniqueSlug(
    base,
    (taken ?? []).map((r: { slug: string }) => r.slug),
  );
  const { data, error } = await db
    .from("properties")
    .insert({ ...payload, slug, status: "draft" })
    .select("id")
    .single();
  if (error) fail("Création impossible", error.message);
  return (data as { id: string }).id;
}

export async function updateProperty(id: string, payload: PropertyPayload): Promise<void> {
  const { error } = await getAdminClient().from("properties").update(payload).eq("id", id);
  if (error) fail("Enregistrement impossible", error.message);
}

export async function setStatus(id: string, status: "draft" | "published"): Promise<void> {
  const { error } = await getAdminClient().from("properties").update({ status }).eq("id", id);
  if (error) fail("Changement de statut impossible", error.message);
}

export async function setFeatured(id: string, isFeatured: boolean): Promise<void> {
  const { error } = await getAdminClient()
    .from("properties")
    .update({ is_featured: isFeatured })
    .eq("id", id);
  if (error) fail("Mise à jour impossible", error.message);
}

async function removeFiles(paths: string[]): Promise<void> {
  const storage = getAdminClient().storage.from(PHOTO_BUCKET);
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await storage.remove(paths.slice(i, i + 100));
    if (error) fail("Suppression des photos impossible", error.message);
  }
}

/** Deletes the files first, then the property (its photo rows go with it). */
export async function deleteProperty(property: AdminProperty): Promise<void> {
  await removeFiles(property.photos.flatMap((p) => [p.path, p.thumb_path]));
  const { error } = await getAdminClient().from("properties").delete().eq("id", property.id);
  if (error) fail("Suppression impossible", error.message);
}

export async function addPhoto(photo: Omit<PhotoRow, "id">): Promise<PhotoRow> {
  const { data, error } = await getAdminClient()
    .from("property_photos")
    .insert(photo)
    .select(PHOTO_COLUMNS)
    .single();
  if (error) fail("Enregistrement de la photo impossible", error.message);
  return data as unknown as PhotoRow;
}

export async function deletePhoto(photo: PhotoRow): Promise<void> {
  await removeFiles([photo.path, photo.thumb_path]);
  const { error } = await getAdminClient().from("property_photos").delete().eq("id", photo.id);
  if (error) fail("Suppression de la photo impossible", error.message);
}

/** Saves the new order: index 0 becomes the main photo. */
export async function reorderPhotos(orderedIds: string[]): Promise<void> {
  const db = getAdminClient();
  const results = await Promise.all(
    orderedIds.map((id, position) => db.from("property_photos").update({ position }).eq("id", id)),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) fail("Enregistrement de l'ordre impossible", failed.error.message);
}

export async function accessToken(): Promise<string> {
  const { data, error } = await getAdminClient().auth.getSession();
  if (error || !data.session) fail("Session expirée", "reconnectez-vous");
  return data.session.access_token;
}
