import { describe, expect, it } from "vitest";

import { isPropertyType, isZone, properties, PROPERTY_TYPES, ZONES } from "@/lib/properties";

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
