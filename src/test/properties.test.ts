import { describe, expect, it } from "vitest";

import {
  isClosed,
  isPropertyType,
  isSaleStatus,
  isZone,
  properties,
  PROPERTY_TYPES,
  SALE_STATUS_LABEL,
  SALE_STATUSES,
  ZONES,
} from "@/lib/properties";

describe("Search engine data", () => {
  it("offers exactly the expected property types", () => {
    expect([...PROPERTY_TYPES]).toEqual(["Villa", "Appartement", "Riad", "Terrain"]);
  });

  it("offers the expected Marrakech neighbourhoods", () => {
    expect(ZONES).toHaveLength(7);
    expect(isZone("Targa")).toBe(true);
    expect(isZone("Hivernage")).toBe(false);
  });

  it("gives every property a type and neighbourhood the search engine can find", () => {
    for (const p of properties) {
      expect(isPropertyType(p.type), `${p.id} type`).toBe(true);
      expect(isZone(p.zone), `${p.id} zone`).toBe(true);
    }
  });

  it("uses unique ids", () => {
    const ids = properties.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("sale status", () => {
  it("treats only sold and rented as closed", () => {
    expect(isClosed({ saleStatus: "sold" })).toBe(true);
    expect(isClosed({ saleStatus: "rented" })).toBe(true);
    expect(isClosed({ saleStatus: "under_offer" })).toBe(false);
    expect(isClosed({ saleStatus: "available" })).toBe(false);
  });

  it("labels every status in French", () => {
    expect(SALE_STATUSES.map((s) => SALE_STATUS_LABEL[s])).toEqual([
      "Disponible",
      "Sous offre",
      "Vendu",
      "Loué",
    ]);
    expect(isSaleStatus("vendu")).toBe(false);
  });
});
