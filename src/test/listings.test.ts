import { describe, expect, it } from "vitest";
import {
  explainSupabaseError,
  pickHighlights,
  rowToProperty,
  type PhotoRow,
  type PropertyRow,
} from "@/lib/listings";
import { demoProperties } from "@/lib/properties";

const row: PropertyRow = {
  id: "uuid-1",
  slug: "villa-targa",
  title: "Villa Targa",
  type: "Villa",
  transaction: "vente",
  zone: "Targa",
  location: "",
  price_mad: "6900000.00",
  price_eur: null,
  area: 780,
  bedrooms: 5,
  bathrooms: 5,
  description: "…",
  features: ["Piscine"],
  video_url: null,
  is_featured: true,
  status: "published",
  sale_status: "sold",
  sold_at: null,
  source_ref: null,
  published_at: null,
  created_at: "",
  updated_at: "",
};
const photo = (position: number): PhotoRow => ({
  id: `p${position}`,
  property_id: "uuid-1",
  path: `uuid-1/${position}.webp`,
  thumb_path: `uuid-1/${position}-thumb.webp`,
  width: 2400,
  height: 1600,
  position,
});

describe("rowToProperty", () => {
  it("maps database rows to the public shape, photos in order", () => {
    const p = rowToProperty(row, [photo(2), photo(0), photo(1)]);
    expect(p.id).toBe("villa-targa");
    expect(p.priceMad).toBe(6900000);
    expect(p.priceEur).toBeNull();
    expect(p.location).toBe("Targa");
    expect(p.image).toMatch(/0-thumb\.webp$/);
    expect(p.gallery.map((g) => g.split("/").pop())).toEqual(["0.webp", "1.webp", "2.webp"]);
    expect(p.saleStatus).toBe("sold");
  });

  it("treats an unknown sale status as available", () => {
    expect(rowToProperty({ ...row, sale_status: "bizarre" }, []).saleStatus).toBe("available");
  });

  it("shows a placeholder when a property has no photo", () => {
    expect(rowToProperty(row, []).image).toBe("/placeholder-property.svg");
  });
});

describe("pickHighlights", () => {
  it("prefers coups de cœur, otherwise the latest", () => {
    expect(pickHighlights(demoProperties).every((p) => p.featured)).toBe(true);
    const none = demoProperties.map((p) => ({ ...p, featured: false }));
    expect(pickHighlights(none)).toHaveLength(3);
  });
});

describe("explainSupabaseError", () => {
  it("points to the grants migration when a table privilege is missing (42501)", () => {
    const msg = explainSupabaseError({
      code: "42501",
      message: "permission denied for table properties",
    });
    expect(msg).toMatch(/20261212170000_grants\.sql/);
  });

  it("keeps a generic message for unknown errors", () => {
    expect(explainSupabaseError({ message: "boom" })).toBe("Erreur Supabase : boom");
  });
});
