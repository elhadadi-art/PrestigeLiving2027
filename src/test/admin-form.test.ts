import { describe, expect, it } from "vitest";
import {
  emptyForm,
  parseAmount,
  slugify,
  uniqueSlug,
  validateProperty,
  type PropertyFormValues,
} from "@/lib/admin/form";
import { formatPrice, formatPriceEur } from "@/lib/properties";
import { toEmbedUrl } from "@/lib/video";

const valid: PropertyFormValues = {
  ...emptyForm,
  title: "Villa contemporaine avec piscine",
  type: "Villa",
  zone: "Targa",
  priceMad: "4 500 000",
  priceEur: "415000",
  area: "620",
  bedrooms: "5",
  bathrooms: "4",
  features: ["Piscine", "Piscine", "Hammam"],
};

describe("parseAmount", () => {
  it.each([
    ["4 500 000", 4500000],
    ["4 500 000", 4500000],
    ["4.500.000", 4500000],
    ["27000 MAD", 27000],
    ["1250,50", 1250.5],
  ])("reads %s", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it.each(["", "abc", "12-3", "-5"])("rejects %s", (input) => {
    expect(Number.isNaN(parseAmount(input))).toBe(true);
  });
});

describe("validateProperty", () => {
  it("builds the database payload", () => {
    const r = validateProperty(valid);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.payload).toMatchObject({
      price_mad: 4500000,
      price_eur: 415000,
      area: 620,
      bedrooms: 5,
      features: ["Piscine", "Hammam"],
      video_url: null,
    });
  });

  it("requires a MAD price and explains errors in French", () => {
    const r = validateProperty({ ...valid, priceMad: "", title: "ab" });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.priceMad).toBe("Le prix en MAD est obligatoire.");
    expect(r.errors.title).toMatch(/au moins 3/);
  });

  it("keeps the EUR price optional", () => {
    const r = validateProperty({ ...valid, priceEur: "" });
    expect(r.ok && r.payload.price_eur).toBe(null);
  });

  it("drops rooms for land", () => {
    const r = validateProperty({ ...valid, type: "Terrain" });
    expect(r.ok && [r.payload.bedrooms, r.payload.bathrooms]).toEqual([0, 0]);
  });

  it("refuses removed types, unknown zones and non-video links", () => {
    const r = validateProperty({
      ...valid,
      type: "Penthouse",
      zone: "Palmeraie",
      videoUrl: "https://exemple.com/video",
    });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.errors).sort()).toEqual(["type", "videoUrl", "zone"]);
  });
});

describe("slugs", () => {
  it("strips accents and punctuation", () => {
    expect(slugify("Villa d'exception à Guéliz — 5 ch.")).toBe("villa-dexception-a-gueliz-5-ch");
    expect(slugify("!!!")).toBe("bien");
  });

  it("avoids taken slugs", () => {
    expect(uniqueSlug("villa", [])).toBe("villa");
    expect(uniqueSlug("villa", ["villa", "villa-2"])).toBe("villa-3");
  });
});

describe("video links", () => {
  it.each([
    [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    ],
    ["https://youtu.be/dQw4w9WgXcQ?t=10", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"],
    [
      "https://youtube.com/shorts/dQw4w9WgXcQ",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    ],
    ["https://vimeo.com/123456789", "https://player.vimeo.com/video/123456789"],
  ])("embeds %s", (input, expected) => {
    expect(toEmbedUrl(input)).toBe(expected);
  });

  it.each(["", "pas un lien", "https://evil.com/watch?v=dQw4w9WgXcQ", "javascript:alert(1)"])(
    "rejects %s",
    (input) => {
      expect(toEmbedUrl(input)).toBeNull();
    },
  );
});

describe("prices", () => {
  it("shows MAD first and EUR when set", () => {
    expect(formatPrice({ priceMad: 4500000, transaction: "vente" })).toBe("4 500 000 MAD");
    expect(formatPriceEur({ priceEur: 2300, transaction: "location" })).toBe("2 300 € / mois");
    expect(formatPriceEur({ priceEur: null, transaction: "vente" })).toBeNull();
  });
});
