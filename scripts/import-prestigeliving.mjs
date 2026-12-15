#!/usr/bin/env node
// Import of the listings of the old site https://prestigeliving.ma/ (see docs/IMPORT-PRESTIGELIVING.md).
//
//   node scripts/import-prestigeliving.mjs --dry-run
//     Step 1: reads every listing of the old site, converts it to the model of this site and
//     writes scripts/import-data.json (ignored by Git). Nothing is written to the database.
//
//   node scripts/import-prestigeliving.mjs --plan --vendus=1,3,7
//     Shows what step 2 would create (titles, statuses), without touching the database.
//
//   node scripts/import-prestigeliving.mjs --vendus=1,3,7        (or --vendus=tous)
//     Step 2: imports scripts/import-data.json. The numbers are the n° of the dry-run table.
//     Listed numbers become published + "Vendu"; the others are imported as hidden drafts.
//     Asks for the agency admin email and password in the terminal (never a service_role key).
//     Idempotent: a listing whose source_ref already exists is not created again; only its
//     missing photos are added.

import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import readline from "node:readline";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "node-html-parser";

const BASE = "https://prestigeliving.ma";
const LIST_PAGE = "/produits-particuliers.html";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "import-data.json");
const UA = "Mozilla/5.0 (compatible; listing-import/1.0)";

// Mirrors of src/lib/properties.ts and src/lib/admin/form.ts (this script runs outside Vite).
const ZONES = [
  "Avenue Mohammed VI",
  "Guéliz",
  "Route d'Amizmiz",
  "Route de Casablanca",
  "Route de l'Ourika",
  "Route de Ouarzazate",
  "Targa",
];
const FEATURE_PRESETS = [
  "Piscine", "Piscine chauffée", "Jardin", "Terrasse", "Rooftop", "Parking", "Garage",
  "Climatisation", "Chauffage central", "Cheminée", "Hammam", "Salle de sport",
  "Cuisine équipée", "Meublé", "Ascenseur", "Vue Atlas", "Sécurité 24h/24", "Résidence fermée",
];

export function slugify(text) {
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

export function uniqueSlug(base, taken) {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let i = 2; ; i++) {
    const candidate = `${base}-${i}`;
    if (!used.has(candidate)) return candidate;
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const norm = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, " ")
    .trim();
const clean = (s) => String(s ?? "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
const toInt = (s) => {
  const digits = String(s ?? "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url, init = {}, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { ...init, headers: { "user-agent": UA, ...init.headers } });
      if (res.status >= 500 && i < tries) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (e) {
      if (i >= tries) throw e;
      await sleep(800 * i);
    }
  }
}
async function fetchText(url) {
  const res = await fetchWithRetry(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} pour ${url}`);
  return res.text();
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

// ---------------------------------------------------------------------------
// Conversion rules (docs/IMPORT-PRESTIGELIVING.md, step 1.3)
// ---------------------------------------------------------------------------
export function mapType(raw) {
  const t = norm(raw);
  if (/villa|maison d'hotes/.test(t)) return "Villa";
  if (/appartement|studio|duplex|loft/.test(t)) return "Appartement";
  if (/terrain|\blot\b/.test(t)) return "Terrain";
  if (/riad/.test(t)) return "Riad";
  return null;
}

const ZONE_MAP = {
  gueliz: "Guéliz",
  "route de ouarzazat": "Route de Ouarzazate",
  "route de ouarzazate": "Route de Ouarzazate",
  "avenue mohamed 6": "Avenue Mohammed VI",
  "avenue mohammed vi": "Avenue Mohammed VI",
  "route de casablanca": "Route de Casablanca",
  targa: "Targa",
  "route d'amizmiz": "Route d'Amizmiz",
  "route de l'ourika": "Route de l'Ourika",
};
export const mapZone = (raw) => ZONE_MAP[norm(raw)] ?? null;

// Places named in a title, shown before the neighbourhood in the displayed address.
const SUB_PLACES = [
  [/argan golf/i, "Argan Golf"],
  [/prestigia/i, "Prestigia"],
  [/jawhar/i, "Jawhar"],
  [/majorelle/i, "près du jardin Majorelle"],
  [/\bkm\s*(\d+)/i, (m) => `km ${m[1]}`],
];
export function buildLocation(title, zone) {
  const parts = [];
  for (const [re, label] of SUB_PLACES) {
    const m = title.match(re);
    if (m) parts.push(typeof label === "function" ? label(m) : label);
  }
  if (parts.length === 0) return zone;
  const first = parts.join(" ");
  const lead = first.charAt(0).toUpperCase() + first.slice(1);
  // "Avenue Mohammed VI" -> "avenue Mohammed VI" after a comma; place names keep their capital.
  const tail = /^(Avenue|Route)\b/.test(zone) ? zone.charAt(0).toLowerCase() + zone.slice(1) : zone;
  return `${lead}, ${tail}`;
}

const FEATURE_SYNONYMS = {
  climatiseur: "Climatisation",
  climatisation: "Climatisation",
  "air conditionne": "Climatisation",
  "chauffage central": "Chauffage central",
  meublee: "Meublé",
  meuble: "Meublé",
  terasse: "Terrasse",
  terrasse: "Terrasse",
  "piscine chauffee": "Piscine chauffée",
  ascenseur: "Ascenseur",
  "residence fermee": "Résidence fermée",
  "residence securisee": "Résidence fermée",
  securite: "Sécurité 24h/24",
  gardiennage: "Sécurité 24h/24",
  "salle de sport": "Salle de sport",
  "cuisine equipee": "Cuisine équipée",
  "vue sur l'atlas": "Vue Atlas",
  "vue atlas": "Vue Atlas",
};
export function mapFeature(label) {
  const key = norm(label);
  const preset = FEATURE_PRESETS.find((p) => norm(p) === key);
  if (preset) return { value: preset, preset: true };
  if (FEATURE_SYNONYMS[key]) return { value: FEATURE_SYNONYMS[key], preset: true };
  return { value: clean(label).slice(0, 60), preset: false };
}

const M2 = String.raw`([\d][\d\s.,]*)\s*m(?:²|2|\b)`;
export function surfacesFromText(text) {
  const t = text.replace(/ /g, " ");
  const num = (m) => (m ? toInt(m[1].replace(/[.,]\d{1,2}$/, "")) : null);
  const first = (...patterns) => {
    for (const p of patterns) {
      const v = num(t.match(new RegExp(p, "i")));
      if (v) return v;
    }
    return null;
  };
  const living = first(
    // "surface habitable de 440 m2", "surface couverte : 300 m²"
    String.raw`(?:surface|superficie)\s+(?:habitable|couverte|construite|bâtie|batie)\s*(?:de|:)?\s*(?:d'environ|environ)?\s*` + M2,
    // "superficie de 500 m² construite"
    String.raw`superficie\s+(?:de\s+)?` + M2 + String.raw`\s+(?:construite|bâtie|batie|habitable)`,
    // "une villa de 475 m²"
    String.raw`\b(?:villa|maison|appartement|studio|riad)\s+de\s+` + M2,
  );
  const land = first(
    String.raw`(?:surface|superficie)\s+(?:du\s+)?terrain\s*(?:de|:)?\s*(?:d'environ|environ)?\s*` + M2,
    String.raw`terrain\s+(?:de|d'environ)\s+` + M2,
  );
  // Plain "d'une surface de 466 m2" (used for plots of land).
  const any = first(String.raw`(?:surface|superficie)\s+(?:de\s+)?` + M2);
  return { living, land, any };
}

// ---------------------------------------------------------------------------
// Scraping
// ---------------------------------------------------------------------------
function listingLinks(html) {
  const root = parse(html);
  const seen = new Map();
  for (const a of root.querySelectorAll("a[href]")) {
    const href = a.getAttribute("href");
    const m = href.match(/^\/produits-particuliers\/[^/]+\/[^/]+\/(\d+)\/[^/]+\.html$/);
    if (m && !seen.has(m[1])) seen.set(m[1], new URL(href, BASE).href);
  }
  return [...seen].map(([id, url]) => ({ id, url }));
}

function menuCategories(html) {
  const root = parse(html);
  return root
    .querySelectorAll("nav a.nav-link")
    .map((a) => ({ label: clean(a.text), href: a.getAttribute("href") }))
    .filter((c) => !/a-propos|contact/.test(c.href));
}

function pagination(html) {
  const root = parse(html);
  return [
    ...new Set(
      root
        .querySelectorAll("a[href]")
        .map((a) => a.getAttribute("href"))
        .filter((h) => /produits-particuliers(\.html)?\?(page|p)=\d+|produits-particuliers\/page\/\d+/.test(h))
        .map((h) => new URL(h, BASE).href),
    ),
  ];
}

export function parseListing(html, { id, url }) {
  const root = parse(html);
  const problems = [];

  const title = clean(root.querySelector(".title-page h1")?.text);
  const ref = clean(root.querySelector(".title-page p")?.text).replace(/^Ref\s*:\s*/i, "");

  const info = {};
  for (const li of root.querySelectorAll(".info-product li")) {
    const label = clean(li.querySelector("span")?.text).replace(/\s*:$/, "");
    info[norm(label)] = clean(li.querySelector("strong")?.text);
  }

  const priceEur = toInt(root.querySelector(".price-product span")?.text) || null;
  const priceMad = toInt(root.querySelector(".price-product p")?.text);

  const photos = [
    ...new Set(
      root
        .querySelectorAll('.gallery a[data-fancybox="gallery"]')
        .map((a) => a.getAttribute("href"))
        .filter(Boolean)
        .map((h) => new URL(h, BASE).href),
    ),
  ];

  // "Information Technique" (numbers) and "Specification" (Oui / Non) blocks.
  const tech = {};
  const specs = [];
  for (const block of root.querySelectorAll(".info-technique")) {
    const heading = norm(block.querySelector("h4")?.text);
    for (const li of block.querySelectorAll("li")) {
      const value = clean(li.querySelector("strong")?.text);
      const label = clean(li.text.replace(value, "")).replace(/\s*:$/, "");
      if (heading.startsWith("specification")) specs.push({ label, value });
      else tech[norm(label)] = value;
    }
  }

  // Description as written: paragraphs kept, "**" emphasis markers of the old editor removed.
  const textNode = root.querySelector(".text-product");
  const paragraphs = textNode
    ? (textNode.querySelectorAll("p").length > 0 ? textNode.querySelectorAll("p") : [textNode])
        .map((p) => clean(p.text).replace(/\*\*/g, "").trim())
        .filter(Boolean)
    : [];
  let description = paragraphs.join("\n\n");
  if (description.length > 5000) {
    problems.push(`description tronquée (${description.length} → 5000 car.)`);
    description = description.slice(0, 5000);
  }

  // Type and neighbourhood.
  const rawType = info["type de bien"] || url.split("/")[4] || "";
  const rawZone = info["quartier"] || "";
  const type = mapType(rawType) ?? mapType(title);
  if (!type) problems.push(`TYPE INCONNU « ${rawType} »`);
  const zone = mapZone(rawZone);
  if (!zone) problems.push(`QUARTIER INCONNU « ${rawZone} » : à décider avant l'import`);

  // Surfaces: the old "Surface m2" field is sometimes the land, sometimes the living area.
  const techKey = (re) => Object.keys(tech).find((k) => re.test(k));
  const techSurface = toInt(tech[techKey(/^surface/) ?? ""]);
  const techLand = toInt(tech[techKey(/terrain/) ?? ""]) || null;
  const fromText = surfacesFromText(description);
  let area;
  let landArea = fromText.land ?? techLand;
  if (type === "Terrain") {
    area = landArea || techSurface || fromText.any || 0;
    landArea = area || null;
    if (area && !techSurface) problems.push(`surface ${area} m² lue dans la description (absente des chiffres du site)`);
  } else if (fromText.living) {
    area = fromText.living;
    if (techSurface && techSurface !== area && !landArea) landArea = techSurface;
    if (techSurface && techSurface !== area) {
      problems.push(`surface : ${area} m² habitables (description) ; « Surface m2 » du site = ${techSurface}`);
    }
  } else {
    area = techSurface;
    if (landArea && techSurface === landArea) {
      problems.push(`surface ${techSurface} m² = surface du terrain, surface habitable inconnue`);
    } else if (area >= 1000) {
      problems.push(`surface ${area} m² : habitable ou terrain ? à vérifier`);
    }
  }
  if (!area) problems.push("surface absente");

  const bedrooms = toInt(tech[techKey(/chambre/) ?? ""]);
  const bathrooms = toInt(tech[techKey(/salle/) ?? ""]);

  const features = [];
  const otherFeatures = [];
  for (const s of specs) {
    if (norm(s.value) !== "oui") continue;
    const f = mapFeature(s.label);
    if (!features.includes(f.value)) features.push(f.value);
    if (!f.preset) otherFeatures.push(f.value);
  }

  if (photos.length === 0) problems.push("aucune photo");
  if (priceMad === 0) problems.push("prix 0 sur l'ancien site (gardé à 0)");
  if (title.length < 3 || title.length > 140) problems.push(`titre de ${title.length} car. (3 à 140)`);

  const location = zone ? buildLocation(title, zone) : clean(rawZone);

  return {
    sourceRef: `prestigeliving.ma/${id}`,
    url,
    oldRef: ref,
    original: { type: rawType, zone: rawZone, tech, specs },
    property: {
      title,
      type,
      transaction: "vente",
      sale_status: "sold",
      zone,
      location: location.slice(0, 160),
      price_mad: priceMad,
      price_eur: priceEur,
      area,
      land_area_info: landArea, // information only: the database has a single "area" column
      bedrooms,
      bathrooms,
      description,
      features: features.slice(0, 40),
      is_featured: false,
    },
    otherFeatures,
    photos,
    brokenPhotos: [],
    problems,
  };
}

async function checkPhotos(listings) {
  const all = listings.flatMap((l) => l.photos.map((url) => ({ l, url })));
  await mapLimit(all, 4, async ({ l, url }) => {
    try {
      const res = await fetchWithRetry(url, { method: "HEAD" });
      const type = res.headers.get("content-type") ?? "";
      if (!res.ok || !type.startsWith("image/")) l.brokenPhotos.push(`${url} (${res.status} ${type})`);
    } catch (e) {
      l.brokenPhotos.push(`${url} (${e.message})`);
    }
  });
  for (const l of listings) {
    if (l.brokenPhotos.length) l.problems.push(`${l.brokenPhotos.length} photo(s) inaccessible(s)`);
  }
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
const fmt = new Intl.NumberFormat("fr-FR");
function printTable(listings) {
  const rows = listings.map((l, i) => ({
    "n°": String(i + 1),
    id: l.sourceRef.split("/")[1],
    titre: l.property.title.length > 52 ? l.property.title.slice(0, 51) + "…" : l.property.title,
    type: l.property.type ?? "?",
    quartier: l.property.zone ?? `? ${l.original.zone}`,
    "prix MAD": l.property.price_mad ? fmt.format(l.property.price_mad) : "0",
    photos: String(l.photos.length),
  }));
  const cols = Object.keys(rows[0]);
  const width = Object.fromEntries(cols.map((c) => [c, Math.max(c.length, ...rows.map((r) => r[c].length))]));
  const right = new Set(["n°", "id", "prix MAD", "photos"]);
  const line = (r) => cols.map((c) => (right.has(c) ? r[c].padStart(width[c]) : r[c].padEnd(width[c]))).join(" │ ");
  console.log(line(Object.fromEntries(cols.map((c) => [c, c]))));
  console.log(cols.map((c) => "─".repeat(width[c])).join("─┼─"));
  for (const r of rows) console.log(line(r));
  console.log("");
  console.log("Problèmes détectés :");
  let any = false;
  listings.forEach((l, i) => {
    for (const p of l.problems) {
      any = true;
      console.log(`  n°${i + 1} (id ${l.sourceRef.split("/")[1]}) : ${p}`);
    }
  });
  if (!any) console.log("  aucun");
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function dryRun() {
  console.log(`Lecture de ${BASE}${LIST_PAGE}…`);
  const listHtml = await fetchText(BASE + LIST_PAGE);

  const categories = menuCategories(listHtml);
  const others = categories.filter((c) => c.href !== LIST_PAGE);
  const pages = pagination(listHtml);
  const links = listingLinks([listHtml, ...(await Promise.all(pages.map(fetchText)))].join("\n"));
  console.log(`${links.length} annonce(s) trouvée(s)${pages.length ? ` sur ${pages.length + 1} pages` : ""}.`);

  const listings = [];
  for (const link of links) {
    process.stdout.write(`  fiche ${link.id}… `);
    try {
      const html = await fetchText(link.url);
      const l = parseListing(html, link);
      listings.push(l);
      console.log(`${l.photos.length} photo(s)`);
    } catch (e) {
      console.log(`ÉCHEC : ${e.message}`);
      listings.push({ sourceRef: `prestigeliving.ma/${link.id}`, url: link.url, failed: e.message });
    }
    await sleep(250);
  }
  const ok = listings.filter((l) => !l.failed);

  process.stdout.write("Vérification des photos… ");
  await checkPhotos(ok);
  console.log(`${ok.reduce((n, l) => n + l.photos.length, 0)} photo(s) vérifiée(s).`);

  // Slugs as they would be created (the database is checked again at import time).
  const taken = [];
  for (const l of ok) {
    l.property.slug = uniqueSlug(slugify(l.property.title), taken);
    taken.push(l.property.slug);
  }

  const extraFeatures = [...new Set(ok.flatMap((l) => l.otherFeatures))].sort();
  writeFileSync(
    OUT,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        source: BASE + LIST_PAGE,
        otherCategories: others,
        featuresNotInPresets: extraFeatures,
        listings,
      },
      null,
      2,
    ) + "\n",
  );

  console.log("");
  printTable(ok);
  const failed = listings.filter((l) => l.failed);
  if (failed.length) {
    console.log("\nFiches illisibles :");
    for (const f of failed) console.log(`  ${f.url} : ${f.failed}`);
  }
  if (extraFeatures.length) {
    console.log(`\nÉquipements gardés tels quels (absents de FEATURE_PRESETS) : ${extraFeatures.join(", ")}`);
  }
  if (others.length) {
    console.log("\nAutres catégories d'annonces dans le menu (non lues) :");
    for (const c of others) console.log(`  ${c.label} : ${BASE}${c.href}`);
  }
  console.log(`\nDonnées complètes : ${path.relative(process.cwd(), OUT)}`);
  console.log("Aucune écriture en base. Étape suivante : valider la liste, bien par bien.");
}

// ---------------------------------------------------------------------------
// Step 2: import
// ---------------------------------------------------------------------------
const BUCKET = "property-photos";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Decisions taken by the agency when validating the dry-run (keyed by source_ref).
const OVERRIDES = {
  // n°2
  "prestigeliving.ma/39": { title: "Somptueuse villa route de Casablanca, résidence fermée" },
  // n°3 Argan Golf: the 1400 m² of the old site is the land, living area unknown.
  "prestigeliving.ma/27": { area: 0, title: "Villa à Argan Golf Prestigia" },
  // n°4
  "prestigeliving.ma/33": { title: "Maison d'hôtes d'exception au km 20, Marrakech" },
  // n°6: living area from the description (the old "Surface m2" field said 410).
  "prestigeliving.ma/34": { area: 440, title: "Villa route de Casablanca, résidence sécurisée" },
  // n°8
  "prestigeliving.ma/19": { title: "Prestigieuse villa meublée, avenue Mohammed VI" },
  // n°14
  "prestigeliving.ma/7": { title: "Terrain pour villa à Marrakech, route de Casablanca, résidence fermée" },
  // n°15: "vente d'une villa neuf au centre ville Gueliz".
  "prestigeliving.ma/18": { title: "Villa neuve au centre-ville de Guéliz" },
  // n°18
  "prestigeliving.ma/29": { title: "Lot de villa à Marrakech, résidence fermée" },
  // n°22
  "prestigeliving.ma/40": { title: "Villa en résidence fermée" },
  // n°23
  "prestigeliving.ma/41": { title: "Luxueuse villa sur le boulevard Mohammed VI, Marrakech" },
};

/** Spelling fixes validated by the agency, applied to every imported title. */
export function polishTitle(title) {
  const t = title
    .replace(/\bgueliz\b/gi, "Guéliz")
    .replace(/\bouarzazate?\b/gi, "Ouarzazate")
    .replace(/\bcasablanca\b/gi, "Casablanca")
    .replace(/\b(villa) neuf\b/gi, "$1 neuve");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** "Villa a vendre à Argan golf" -> "Villa à Argan golf" (only for sold listings). */
export function withoutForSale(title) {
  return title
    // No \b before "à": JavaScript regexes treat accented letters as non-word characters.
    .replace(/(^|\s)[àa]\s+vendre(?=$|[\s,.;:])/gi, "")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,]+|[\s,]+$/g, "")
    .trim();
}

/** "--vendus=1,3,7" or "--vendus=tous" -> set of n° (1-based) out of `count`. */
export function parseSold(value, count) {
  if (value == null) throw new Error("Indiquez les biens vendus : --vendus=1,3,7 ou --vendus=tous");
  if (norm(value) === "tous") return new Set(Array.from({ length: count }, (_, i) => i + 1));
  if (norm(value) === "aucun" || value.trim() === "") return new Set();
  const out = new Set();
  for (const part of value.split(",")) {
    const n = Number(part.trim());
    if (!Number.isInteger(n) || n < 1 || n > count) throw new Error(`n° invalide dans --vendus : « ${part} » (1 à ${count})`);
    out.add(n);
  }
  return out;
}

/** The rows step 2 will write, in table order. */
export function planImport(listings, sold) {
  return listings.map((l, i) => {
    const n = i + 1;
    const isSold = sold.has(n);
    const p = { ...l.property, ...(OVERRIDES[l.sourceRef] ?? {}) };
    const title = polishTitle(isSold ? withoutForSale(p.title) : p.title);
    return {
      n,
      sourceRef: l.sourceRef,
      photos: l.photos,
      row: {
        title,
        type: p.type,
        transaction: "vente",
        zone: p.zone,
        location: p.location,
        price_mad: p.price_mad,
        price_eur: p.price_eur,
        area: p.area,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        description: p.description,
        features: p.features,
        is_featured: false,
        status: isSold ? "published" : "draft",
        sale_status: isSold ? "sold" : "available",
        source_ref: l.sourceRef,
      },
    };
  });
}

function loadData() {
  if (!existsSync(OUT)) throw new Error(`${path.relative(process.cwd(), OUT)} introuvable : lancez d'abord --dry-run`);
  const data = JSON.parse(readFileSync(OUT, "utf8"));
  return data.listings.filter((l) => !l.failed);
}

function printPlan(plan) {
  for (const { n, row, photos } of plan) {
    const tag = row.sale_status === "sold" ? "VENDU     " : "brouillon ";
    console.log(`${String(n).padStart(2)}  ${tag} ${row.title}  (${photos.length} photos${row.area ? "" : ", sans surface"})`);
  }
}

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
        else if (s === "\r\n" || s === "\n") rl.output.write(s);
        else rl.output.write("*".repeat(s.length));
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    });
  });
}

async function withRetry(fn, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= tries) throw e;
      await sleep(1000 * i);
    }
  }
}

async function processPhoto(url) {
  const res = await fetchWithRetry(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const input = Buffer.from(await res.arrayBuffer());
  const { default: sharp } = await import("sharp");
  const large = await sharp(input)
    .rotate()
    .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  const thumb = await sharp(input)
    .rotate()
    .resize({ width: 720, height: 720, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();
  return { large: large.data, width: large.info.width, height: large.info.height, thumb };
}

async function importPhotos(db, propertyId, photos) {
  const { data: existing, error } = await db.from("property_photos").select("position").eq("property_id", propertyId);
  if (error) throw error;
  const done = new Set(existing.map((p) => p.position));
  const todo = photos.map((url, position) => ({ url, position })).filter((p) => !done.has(p.position));
  const failures = [];
  await mapLimit(todo, 3, async ({ url, position }) => {
    try {
      await withRetry(async () => {
        const img = await processPhoto(url);
        const id = randomUUID();
        const photoPath = `${propertyId}/${id}.webp`;
        const thumbPath = `${propertyId}/${id}-thumb.webp`;
        const storage = db.storage.from(BUCKET);
        const up1 = await storage.upload(photoPath, img.large, { contentType: "image/webp", cacheControl: "31536000" });
        if (up1.error) throw up1.error;
        const up2 = await storage.upload(thumbPath, img.thumb, { contentType: "image/webp", cacheControl: "31536000" });
        if (up2.error) {
          await storage.remove([photoPath]);
          throw up2.error;
        }
        const ins = await db.from("property_photos").insert({
          property_id: propertyId,
          path: photoPath,
          thumb_path: thumbPath,
          width: img.width,
          height: img.height,
          position,
        });
        if (ins.error) {
          await storage.remove([photoPath, thumbPath]);
          throw ins.error;
        }
      });
    } catch (e) {
      failures.push(`photo ${position + 1} (${url}) : ${e.message}`);
    }
  });
  return { added: todo.length - failures.length, already: done.size, failures };
}

async function runImport(sold) {
  const listings = loadData();
  const plan = planImport(listings, sold);
  console.log(`${plan.length} biens à traiter : ${sold.size} vendu(s), ${plan.length - sold.size} brouillon(s).\n`);

  try {
    process.loadEnvFile(path.join(ROOT, ".env"));
  } catch {
    /* variables may already be set in the environment */
  }
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY manquent dans .env");
  if (!process.stdin.isTTY) throw new Error("Lancez le script dans un terminal : l'email et le mot de passe y sont demandés.");

  const { createClient } = await import("@supabase/supabase-js");
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: true } });

  const email = await ask("Email administrateur : ");
  const password = await ask("Mot de passe : ", { hidden: true });
  const { error: authError } = await db.auth.signInWithPassword({ email, password });
  if (authError) throw new Error(`Connexion refusée : ${authError.message}`);
  const { data: isAdmin, error: adminError } = await db.rpc("is_admin");
  if (adminError || !isAdmin) throw new Error("Ce compte n'est pas administrateur (table public.admins).");
  console.log("Connecté.\n");

  const { data: rows, error: listError } = await db.from("properties").select("id, slug, source_ref");
  if (listError) throw listError;
  const taken = rows.map((r) => r.slug);
  const bySource = new Map(rows.filter((r) => r.source_ref).map((r) => [r.source_ref, r.id]));

  const report = { created: 0, existing: 0, photos: 0, failed: [] };
  // Oldest first, so that n°1 (the most recent listing of the old site) is the latest published.
  for (const item of [...plan].reverse()) {
    const label = `n°${item.n} ${item.row.title}`;
    try {
      let id = bySource.get(item.sourceRef);
      if (id) {
        report.existing++;
        process.stdout.write(`${label} : déjà importé, photos… `);
      } else {
        const slug = uniqueSlug(slugify(item.row.title), taken);
        const { data, error } = await withRetry(async () => {
          const r = await db.from("properties").insert({ ...item.row, slug }).select("id").single();
          if (r.error && r.error.code !== "23505") throw r.error;
          return r;
        });
        if (error) {
          // 23505: created by an interrupted run in the meantime, or slug taken.
          const again = await db.from("properties").select("id").eq("source_ref", item.sourceRef).maybeSingle();
          if (!again.data) throw error;
          id = again.data.id;
          report.existing++;
        } else {
          id = data.id;
          taken.push(slug);
          report.created++;
        }
        bySource.set(item.sourceRef, id);
        process.stdout.write(`${label} : créé, photos… `);
      }
      const r = await importPhotos(db, id, item.photos);
      report.photos += r.added;
      console.log(`${r.added} ajoutée(s)${r.already ? `, ${r.already} déjà là` : ""}${r.failures.length ? `, ${r.failures.length} ÉCHEC(S)` : ""}`);
      if (r.failures.length) report.failed.push({ label, reasons: r.failures });
    } catch (e) {
      console.log(`ÉCHEC : ${e.message}`);
      report.failed.push({ label, reasons: [e.message] });
    }
  }

  await db.auth.signOut();
  console.log("\nRésumé");
  console.log(`  biens créés : ${report.created}`);
  console.log(`  déjà présents (non dupliqués) : ${report.existing}`);
  console.log(`  photos ajoutées : ${report.photos}`);
  if (report.failed.length) {
    console.log(`  à reprendre (${report.failed.length}) — relancez la même commande :`);
    for (const f of report.failed) for (const r of f.reasons) console.log(`    ${f.label} : ${r}`);
    process.exitCode = 1;
  } else {
    console.log("  aucun échec");
  }
}

const argv = process.argv.slice(2);
const args = new Set(argv);
const soldArg = argv.find((a) => a.startsWith("--vendus="))?.slice("--vendus=".length);
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const fail = (e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  };
  if (args.has("--dry-run")) {
    dryRun().catch(fail);
  } else {
    try {
      const listings = loadData();
      const sold = parseSold(soldArg, listings.length);
      if (args.has("--plan")) {
        printPlan(planImport(listings, sold));
        console.log("\nAucune écriture en base (--plan).");
      } else {
        runImport(sold).catch(fail);
      }
    } catch (e) {
      fail(e);
    }
  }
}
