import { z } from "zod";
import { PROPERTY_TYPES, SALE_STATUSES, ZONES } from "@/lib/properties";
import type { PropertyRow } from "@/lib/listings";
import { toEmbedUrl } from "@/lib/video";

/** Raw form state: numbers are kept as typed text until validation. */
export interface PropertyFormValues {
  title: string;
  type: string;
  transaction: string;
  zone: string;
  location: string;
  priceMad: string;
  priceEur: string;
  area: string;
  bedrooms: string;
  bathrooms: string;
  description: string;
  features: string[];
  videoUrl: string;
  isFeatured: boolean;
  saleStatus: string;
}

export const emptyForm: PropertyFormValues = {
  title: "",
  type: "Villa",
  transaction: "vente",
  zone: "Guéliz",
  location: "",
  priceMad: "",
  priceEur: "",
  area: "",
  bedrooms: "",
  bathrooms: "",
  description: "",
  features: [],
  videoUrl: "",
  isFeatured: false,
  saleStatus: "available",
};

/** Accepts "4 500 000", "4.500.000", "4500000,50"… Returns NaN when not a number. */
export function parseAmount(raw: string): number {
  const cleaned = raw
    .replace(/[\s\u00a0\u202f]/g, "")
    .replace(/(MAD|DH|DHS|€|EUR)$/i, "")
    .trim();
  if (cleaned === "") return Number.NaN;
  // "4.500.000" style thousand separators
  const normalized = /^\d{1,3}(\.\d{3})+$/.test(cleaned)
    ? cleaned.replace(/\./g, "")
    : cleaned.replace(",", ".");
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : Number.NaN;
}

const amount = (label: string, required: boolean) =>
  z.string().transform((raw, ctx) => {
    if (raw.trim() === "") {
      if (required) ctx.addIssue({ code: "custom", message: `${label} est obligatoire.` });
      return null;
    }
    const n = parseAmount(raw);
    if (Number.isNaN(n) || n < 0) {
      ctx.addIssue({ code: "custom", message: `${label} : saisissez un nombre valide.` });
      return null;
    }
    return Math.round(n);
  });

const count = (label: string, max: number) =>
  z.string().transform((raw, ctx) => {
    if (raw.trim() === "") return 0;
    const n = Number(raw.replace(/\s/g, ""));
    if (!Number.isInteger(n) || n < 0 || n > max) {
      ctx.addIssue({ code: "custom", message: `${label} : nombre entier entre 0 et ${max}.` });
      return 0;
    }
    return n;
  });

export const propertySchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, { message: "Le titre doit contenir au moins 3 caractères." })
    .max(140, { message: "Le titre ne doit pas dépasser 140 caractères." }),
  type: z.enum(PROPERTY_TYPES, { message: "Choisissez un type de bien." }),
  transaction: z.enum(["vente", "location"], { message: "Choisissez vente ou location." }),
  zone: z.enum(ZONES, { message: "Choisissez un quartier." }),
  location: z.string().trim().max(160, { message: "Adresse trop longue (160 caractères max)." }),
  priceMad: amount("Le prix en MAD", true),
  priceEur: amount("Le prix en EUR", false),
  area: count("La surface", 10_000_000),
  bedrooms: count("Les chambres", 200),
  bathrooms: count("Les salles de bain", 200),
  description: z.string().trim().max(5000, { message: "Description trop longue (5000 max)." }),
  features: z.array(z.string().trim().min(1).max(60)).max(40),
  videoUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || toEmbedUrl(v) !== null, {
      message: "Collez un lien YouTube ou Vimeo valide.",
    }),
  isFeatured: z.boolean(),
  saleStatus: z.enum(SALE_STATUSES, { message: "Choisissez un statut de commercialisation." }),
});

export type PropertyFormErrors = Partial<Record<keyof PropertyFormValues, string>>;

/** Columns written to the database (everything except id, slug, status, timestamps). */
export type PropertyPayload = Pick<
  PropertyRow,
  | "title"
  | "type"
  | "transaction"
  | "zone"
  | "location"
  | "area"
  | "bedrooms"
  | "bathrooms"
  | "description"
  | "features"
  | "video_url"
  | "is_featured"
  | "sale_status"
> & { price_mad: number; price_eur: number | null };

export type ValidationResult =
  { ok: true; payload: PropertyPayload } | { ok: false; errors: PropertyFormErrors };

export function validateProperty(values: PropertyFormValues): ValidationResult {
  const parsed = propertySchema.safeParse(values);
  if (!parsed.success) {
    const errors: PropertyFormErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof PropertyFormValues | undefined;
      if (key && !errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }
  const v = parsed.data;
  const isLand = v.type === "Terrain";
  const features = [...new Set(v.features)];
  return {
    ok: true,
    payload: {
      title: v.title,
      type: v.type,
      transaction: v.transaction,
      zone: v.zone,
      location: v.location,
      price_mad: v.priceMad ?? 0,
      price_eur: v.priceEur,
      area: v.area,
      bedrooms: isLand ? 0 : v.bedrooms,
      bathrooms: isLand ? 0 : v.bathrooms,
      description: v.description,
      features,
      video_url: v.videoUrl === "" ? null : v.videoUrl,
      is_featured: v.isFeatured,
      sale_status: v.saleStatus,
    },
  };
}

export function rowToForm(row: PropertyRow): PropertyFormValues {
  const n = (v: number | string | null) => (v === null || v === "" ? "" : String(Number(v)));
  return {
    title: row.title,
    type: row.type,
    transaction: row.transaction,
    zone: row.zone,
    location: row.location,
    priceMad: n(row.price_mad),
    priceEur: n(row.price_eur),
    area: row.area ? String(row.area) : "",
    bedrooms: row.bedrooms ? String(row.bedrooms) : "",
    bathrooms: row.bathrooms ? String(row.bathrooms) : "",
    description: row.description,
    features: row.features ?? [],
    videoUrl: row.video_url ?? "",
    isFeatured: row.is_featured,
    saleStatus: row.sale_status ?? "available",
  };
}

/** "Villa de prestige à Marrakech" -> "villa-de-prestige-a-marrakech" */
export function slugify(text: string): string {
  const slug = text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug || "bien";
}

/** Picks "base", then "base-2", "base-3"… avoiding slugs already taken. */
export function uniqueSlug(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let i = 2; ; i++) {
    const candidate = `${base}-${i}`;
    if (!used.has(candidate)) return candidate;
  }
}
