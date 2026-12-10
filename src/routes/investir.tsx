import { createFileRoute } from "@tanstack/react-router";
import { Building, Coins, Plane, Sun } from "lucide-react";
import penthouse from "@/assets/penthouse-hivernage.jpg";
import { PageHero } from "@/components/site/PageHero";
import { LeadForm } from "@/components/site/LeadForm";

export const Route = createFileRoute("/investir")({
  head: () => ({
    meta: [
      { title: "Investir dans l'immobilier à Marrakech — Prestige Living" },
      {
        name: "description",
        content:
          "Conseil en investissement immobilier à Marrakech : location saisonnière, patrimoine et rendement.",
      },
      { property: "og:title", content: "Investir à Marrakech — Prestige Living" },
      {
        property: "og:description",
        content: "Conseil en investissement immobilier de prestige à Marrakech.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Investir,
});

function Investir() {
  return (
    <main>
      <PageHero
        image={penthouse}
        eyebrow="Investir"
        title="Investir à Marrakech, la ville ocre"
        subtitle="Une destination prisée toute l'année, idéale pour le patrimoine et la location saisonnière."
      />
      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-2">
        <div className="space-y-6">
          {[
            [
              Sun,
              "Une destination toute l'année",
              "Plus de 300 jours de soleil par an et une forte demande touristique.",
            ],
            [
              Plane,
              "Accessible depuis l'Europe",
              "Vols directs quotidiens vers les grandes capitales européennes.",
            ],
            [
              Coins,
              "Rendement locatif",
              "Nous étudions avec vous le potentiel de chaque bien en location saisonnière.",
            ],
            [
              Building,
              "Gestion clé en main",
              "Mise en location, entretien et suivi assurés par notre équipe.",
            ],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Sun;
            return (
              <div key={t as string} className="flex gap-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-deep text-gold">
                  <I className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-xl">{t as string}</h3>
                  <p className="mt-1 text-muted-foreground">{d as string}</p>
                </div>
              </div>
            );
          })}
        </div>
        <LeadForm title="Parlons de votre projet" intent="Je souhaite investir à Marrakech" />
      </section>
    </main>
  );
}
