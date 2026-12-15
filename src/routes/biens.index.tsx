import { createFileRoute, Link } from "@tanstack/react-router";
import heroVilla from "@/assets/hero-villa.jpg";
import { PageHero } from "@/components/site/PageHero";
import { PropertyCard } from "@/components/site/PropertyCard";
import { ArrowRight, MapPin } from "lucide-react";
import {
  isClosed,
  isPropertyType,
  isZone,
  PROPERTY_TYPES,
  ZONES,
  type PropertyType,
  type Transaction,
  type Zone,
} from "@/lib/properties";
import { loadPublishedProperties } from "@/lib/listings";

// Fields are explicitly set to undefined when invalid: the router merges validated values
// over the raw query string, so simply omitting a key would let the bad value through.
type BiensSearch = {
  type?: PropertyType | undefined;
  transaction?: Transaction | undefined;
  quartier?: Zone | undefined;
};

export const Route = createFileRoute("/biens/")({
  // Unknown values (e.g. an old ?type=Penthouse link) are dropped, so the page falls back
  // to showing every property instead of an empty list.
  validateSearch: (search: Record<string, unknown>): BiensSearch => {
    const { type, transaction, quartier } = search;
    return {
      type: isPropertyType(type) ? type : undefined,
      transaction: transaction === "vente" || transaction === "location" ? transaction : undefined,
      quartier: isZone(quartier) ? quartier : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Nos biens — Prestige Living Marrakech" },
      {
        name: "description",
        content: "Villas, appartements, riads et terrains de luxe à vendre et à louer à Marrakech.",
      },
      { property: "og:title", content: "Nos biens — Prestige Living Marrakech" },
      { property: "og:description", content: "Toutes nos propriétés d'exception à Marrakech." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async () => {
    const { properties, error } = await loadPublishedProperties();
    return { all: properties, loadError: error };
  },
  component: Biens,
});

function Biens() {
  const { type, transaction, quartier } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { all, loadError } = Route.useLoaderData();
  // Sold and rented properties live on /realisations, not in the search results.
  const hasClosed = all.some(isClosed);
  const list = all.filter(
    (p) =>
      !isClosed(p) &&
      (!type || p.type === type) &&
      (!transaction || p.transaction === transaction) &&
      (!quartier || p.zone === quartier),
  );
  const chip = (active: boolean) =>
    `rounded-full border px-4 py-2 text-sm font-medium transition-colors ${active ? "border-emerald-deep bg-emerald-deep text-cream" : "border-border bg-card hover:border-gold"}`;

  return (
    <main>
      <PageHero
        image={heroVilla}
        eyebrow="Nos biens"
        title="Propriétés d'exception à Marrakech"
        subtitle="Ventes, locations et opportunités d'investissement."
      />
      <section className="mx-auto max-w-7xl px-6 py-14">
        <div className="flex flex-wrap gap-2">
          <button
            className={chip(!transaction)}
            onClick={() =>
              navigate({
                search: (prev) => {
                  const { transaction: _t, ...rest } = prev;
                  return rest;
                },
              })
            }
          >
            Tout
          </button>
          <button
            className={chip(transaction === "vente")}
            onClick={() => navigate({ search: (prev) => ({ ...prev, transaction: "vente" }) })}
          >
            À vendre
          </button>
          <button
            className={chip(transaction === "location")}
            onClick={() => navigate({ search: (prev) => ({ ...prev, transaction: "location" }) })}
          >
            À louer
          </button>
          <span className="mx-2 w-px bg-border" />
          <button
            className={chip(!type)}
            onClick={() =>
              navigate({
                search: (prev) => {
                  const { type: _t, ...rest } = prev;
                  return rest;
                },
              })
            }
          >
            Tous types
          </button>
          {PROPERTY_TYPES.map((t) => (
            <button
              key={t}
              className={chip(type === t)}
              onClick={() => navigate({ search: (prev) => ({ ...prev, type: t }) })}
            >
              {t}
            </button>
          ))}
        </div>
        <label className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-gold">
          <MapPin className="h-4 w-4 text-gold" />
          <span className="sr-only">Quartier</span>
          <select
            value={quartier ?? ""}
            onChange={(e) => {
              const value = e.target.value;
              navigate({
                search: (prev) => {
                  const { quartier: _q, ...rest } = prev;
                  return isZone(value) ? { ...rest, quartier: value } : rest;
                },
              });
            }}
            className="bg-transparent outline-hidden"
          >
            <option value="">Tous les quartiers</option>
            {ZONES.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
        </label>
        <p className="mt-6 text-sm text-muted-foreground">
          {list.length} bien{list.length > 1 ? "s" : ""} trouvé{list.length > 1 ? "s" : ""}
        </p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <PropertyCard key={p.id} p={p} />
          ))}
        </div>
        {loadError && (
          <p className="py-20 text-center text-muted-foreground">
            Nos biens ne peuvent pas être affichés pour le moment. Contactez-nous par téléphone ou
            WhatsApp : nous vous présenterons nos exclusivités.
          </p>
        )}
        {list.length === 0 && !loadError && (
          <p className="py-20 text-center text-muted-foreground">
            Aucun bien ne correspond à ces critères pour le moment. Contactez-nous : nous avons
            aussi des biens hors marché.
          </p>
        )}
        {hasClosed && (
          <Link
            to="/realisations"
            className="mt-12 flex items-center justify-center gap-2 text-sm font-semibold text-emerald underline-offset-4 hover:underline"
          >
            Découvrez nos biens déjà vendus et loués <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </section>
    </main>
  );
}
