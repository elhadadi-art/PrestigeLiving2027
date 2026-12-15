import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import heroVilla from "@/assets/hero-villa.jpg";
import { PageHero } from "@/components/site/PageHero";
import { PropertyCard } from "@/components/site/PropertyCard";
import { loadPublishedProperties } from "@/lib/listings";
import { isClosed } from "@/lib/properties";

export const Route = createFileRoute("/realisations")({
  head: () => ({
    meta: [
      { title: "Nos réalisations — Prestige Living Marrakech" },
      {
        name: "description",
        content:
          "Villas, appartements, riads et terrains vendus et loués par Prestige Living à Marrakech.",
      },
      { property: "og:title", content: "Nos réalisations — Prestige Living" },
      {
        property: "og:description",
        content: "Biens vendus et loués par Prestige Living à Marrakech.",
      },
    ],
  }),
  loader: async () => {
    const { properties, error } = await loadPublishedProperties();
    return { closed: properties.filter(isClosed), loadError: error };
  },
  component: Realisations,
});

function Realisations() {
  const { closed, loadError } = Route.useLoaderData();
  const sold = closed.filter((p) => p.saleStatus === "sold").length;
  const rented = closed.length - sold;

  return (
    <main>
      <PageHero
        image={heroVilla}
        eyebrow="Nos réalisations"
        title="Ils nous ont fait confiance"
        subtitle="Une sélection de biens vendus et loués par Prestige Living à Marrakech."
      />
      <section className="mx-auto max-w-7xl px-6 py-14">
        {closed.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {sold > 0 && `${sold} bien${sold > 1 ? "s" : ""} vendu${sold > 1 ? "s" : ""}`}
            {sold > 0 && rented > 0 && " · "}
            {rented > 0 && `${rented} bien${rented > 1 ? "s" : ""} loué${rented > 1 ? "s" : ""}`}
          </p>
        )}
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {closed.map((p) => (
            <PropertyCard key={p.id} p={p} />
          ))}
        </div>
        {loadError && (
          <p className="py-20 text-center text-muted-foreground">
            Nos réalisations ne peuvent pas être affichées pour le moment.
          </p>
        )}
        {closed.length === 0 && !loadError && (
          <p className="py-20 text-center text-muted-foreground">
            Nos réalisations seront bientôt présentées ici.
          </p>
        )}
        <div className="mt-12 flex flex-col items-center gap-4 rounded-2xl bg-emerald-deep px-6 py-10 text-center text-cream">
          <h2 className="text-2xl md:text-3xl">Vous cherchez un bien similaire ?</h2>
          <p className="max-w-xl text-cream/80">
            Découvrez nos biens disponibles, ou confiez-nous votre recherche : nous avons aussi des
            biens hors marché.
          </p>
          <Link
            to="/biens"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-gold px-6 py-3 font-semibold text-gold-foreground"
          >
            Voir les biens disponibles <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
