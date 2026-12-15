import villaPalmeraie from "@/assets/villa-palmeraie.jpg";
import appartementGueliz from "@/assets/appartement-gueliz.jpg";
import riadMedina from "@/assets/riad-medina.jpg";
import penthouse from "@/assets/penthouse-hivernage.jpg";
import heroVilla from "@/assets/hero-villa.jpg";
import villaInterieur from "@/assets/villa-interieur.jpg";

// Search engine options. Order here is the order shown in the dropdowns.
export const PROPERTY_TYPES = ["Villa", "Appartement", "Riad", "Terrain"] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const ZONES = [
  "Avenue Mohammed VI",
  "Guéliz",
  "Route d'Amizmiz",
  "Route de Casablanca",
  "Route de l'Ourika",
  "Route de Ouarzazate",
  "Targa",
] as const;
export type Zone = (typeof ZONES)[number];

export function isPropertyType(value: unknown): value is PropertyType {
  return typeof value === "string" && (PROPERTY_TYPES as readonly string[]).includes(value);
}

export function isZone(value: unknown): value is Zone {
  return typeof value === "string" && (ZONES as readonly string[]).includes(value);
}
export type Transaction = "vente" | "location";

export interface Property {
  id: string;
  title: string;
  type: PropertyType;
  transaction: Transaction;
  /** Quartier used by the search engine. */
  zone: Zone;
  /** Address shown on cards and detail pages. */
  location: string;
  /** Price in dirhams (always set). Monthly rent when transaction is "location". */
  priceMad: number;
  /** Optional price in euros, shown next to the MAD price. */
  priceEur: number | null;
  /** 0 for a Terrain: rooms are then hidden. */
  bedrooms: number;
  bathrooms: number;
  area: number;
  image: string;
  gallery: string[];
  description: string;
  features: string[];
  /** "Coup de cœur": highlighted on the home page. */
  featured: boolean;
  /** YouTube or Vimeo link. */
  videoUrl: string | null;
  /** Commercial status: sold and rented properties appear in "Nos réalisations". */
  saleStatus: SaleStatus;
}

export const SALE_STATUSES = ["available", "under_offer", "sold", "rented"] as const;
export type SaleStatus = (typeof SALE_STATUSES)[number];

export const SALE_STATUS_LABEL: Record<SaleStatus, string> = {
  available: "Disponible",
  under_offer: "Sous offre",
  sold: "Vendu",
  rented: "Loué",
};

export function isSaleStatus(value: unknown): value is SaleStatus {
  return typeof value === "string" && (SALE_STATUSES as readonly string[]).includes(value);
}

/** Sold or rented: no longer on the market. */
export function isClosed(p: Pick<Property, "saleStatus">): boolean {
  return p.saleStatus === "sold" || p.saleStatus === "rented";
}

/** Equipment offered as checkboxes in /admin. Custom items can be added too. */
export const FEATURE_PRESETS = [
  "Piscine",
  "Piscine chauffée",
  "Jardin",
  "Terrasse",
  "Rooftop",
  "Parking",
  "Garage",
  "Climatisation",
  "Chauffage central",
  "Cheminée",
  "Hammam",
  "Salle de sport",
  "Cuisine équipée",
  "Meublé",
  "Ascenseur",
  "Vue Atlas",
  "Sécurité 24h/24",
  "Résidence fermée",
] as const;

export const PHONE_DISPLAY = "+212 661 092 373";
export const PHONE_LINK = "+212661092373";
export const WHATSAPP_URL = "https://wa.me/212661092373";

export const properties: Property[] = [
  {
    id: "villa-prestige-sidi-abdellah-ghiat",
    title: "Villa de prestige à Marrakech",
    type: "Villa",
    transaction: "vente",
    zone: "Route d'Amizmiz",
    location: "Sidi Abdellah Ghiat, route d'Amizmiz",
    priceMad: 48600000,
    priceEur: 4500000,
    bedrooms: 5,
    bathrooms: 4,
    area: 1260,
    image: villaPalmeraie,
    gallery: [villaPalmeraie, villaInterieur, heroVilla],
    description:
      "Nichée au cœur d'un jardin paysager de palmiers et d'oliviers centenaires, cette villa d'architecture marocaine contemporaine offre des volumes généreux, une piscine chauffée et des terrasses ouvertes sur l'Atlas.",
    features: [
      "Piscine chauffée",
      "Jardin de 3 000 m²",
      "Hammam privé",
      "Cuisine équipée",
      "Garage 2 voitures",
      "Gardiennage 24/7",
    ],
    featured: true,
    videoUrl: null,
    saleStatus: "available",
  },
  {
    id: "appartement-moderne-gueliz",
    title: "Appartement moderne",
    type: "Appartement",
    transaction: "vente",
    zone: "Guéliz",
    location: "Guéliz, Marrakech",
    priceMad: 19440000,
    priceEur: 1800000,
    bedrooms: 5,
    bathrooms: 2,
    area: 120,
    image: appartementGueliz,
    gallery: [appartementGueliz, villaInterieur],
    description:
      "Au cœur du quartier vivant de Guéliz, un appartement lumineux aux finitions haut de gamme, avec grande terrasse, dans une résidence sécurisée avec piscine commune.",
    features: ["Terrasse", "Résidence sécurisée", "Piscine commune", "Parking", "Climatisation"],
    featured: true,
    videoUrl: null,
    saleStatus: "available",
  },
  {
    id: "riad-de-charme-medina",
    title: "Riad de charme",
    type: "Riad",
    transaction: "location",
    zone: "Route de l'Ourika",
    location: "Route de l'Ourika, Marrakech",
    priceMad: 27000,
    priceEur: 2500,
    bedrooms: 4,
    bathrooms: 4,
    area: 200,
    image: riadMedina,
    gallery: [riadMedina, villaInterieur],
    description:
      "Riad authentique restauré par des artisans, zellige et stuc ciselé, patio avec bassin et rooftop, au calme à quelques minutes du centre de Marrakech.",
    features: [
      "Patio avec bassin",
      "Rooftop",
      "Zellige d'origine",
      "Entièrement meublé",
      "Ménage inclus",
    ],
    featured: true,
    videoUrl: null,
    saleStatus: "available",
  },
  {
    id: "appartement-terrasse-avenue-mohammed-vi",
    title: "Appartement terrasse vue Atlas",
    type: "Appartement",
    transaction: "vente",
    zone: "Avenue Mohammed VI",
    location: "Avenue Mohammed VI, Marrakech",
    priceMad: 34560000,
    priceEur: 3200000,
    bedrooms: 3,
    bathrooms: 3,
    area: 260,
    image: penthouse,
    gallery: [penthouse, villaInterieur],
    description:
      "Dernier étage d'exception avec piscine privative sur le toit et vue panoramique sur l'Atlas enneigé, sur l'une des avenues les plus prisées de Marrakech.",
    features: ["Piscine sur le toit", "Vue Atlas", "Ascenseur privé", "Conciergerie", "Domotique"],
    featured: false,
    videoUrl: null,
    saleStatus: "available",
  },
  {
    id: "villa-contemporaine-amelkis",
    title: "Villa contemporaine Amelkis",
    type: "Villa",
    transaction: "location",
    zone: "Route de Ouarzazate",
    location: "Amelkis, route de Ouarzazate",
    priceMad: 97200,
    priceEur: 9000,
    bedrooms: 6,
    bathrooms: 6,
    area: 850,
    image: heroVilla,
    gallery: [heroVilla, villaInterieur],
    description:
      "Villa d'architecte en bordure de golf, piscine à débordement et salons ouverts. Idéale pour une location saisonnière haut de gamme.",
    features: [
      "Piscine à débordement",
      "Bord de golf",
      "Personnel de maison",
      "Salle de sport",
      "Cinéma",
    ],
    featured: false,
    videoUrl: null,
    saleStatus: "available",
  },
  {
    id: "duplex-prestige-targa",
    title: "Duplex de prestige",
    type: "Appartement",
    transaction: "vente",
    zone: "Targa",
    location: "Targa, Marrakech",
    priceMad: 25920000,
    priceEur: 2400000,
    bedrooms: 4,
    bathrooms: 3,
    area: 340,
    image: villaInterieur,
    gallery: [villaInterieur, villaPalmeraie],
    description:
      "Duplex raffiné dans une résidence fermée de Targa, décoration marocaine contemporaine, accès spa et jardins communs.",
    features: ["Spa", "Résidence fermée", "Jardins", "Double séjour", "Cheminée"],
    featured: false,
    videoUrl: null,
    saleStatus: "available",
  },
];

const fmt = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** Main price, in dirhams: "4 860 000 MAD" or "27 000 MAD / mois". */
export function formatPrice(p: Pick<Property, "priceMad" | "transaction">): string {
  const n = `${fmt.format(p.priceMad)} MAD`;
  return p.transaction === "location" ? `${n} / mois` : n;
}

/** Secondary price in euros, or null when none was entered. */
export function formatPriceEur(p: Pick<Property, "priceEur" | "transaction">): string | null {
  if (p.priceEur === null) return null;
  const n = `${fmt.format(p.priceEur)} €`;
  return p.transaction === "location" ? `${n} / mois` : n;
}

/** Example listings shown while Supabase is not configured. */
export const demoProperties = properties;
