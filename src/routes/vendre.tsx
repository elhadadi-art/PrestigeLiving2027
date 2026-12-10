import { createFileRoute } from "@tanstack/react-router";
import { Camera, LineChart, ShieldCheck, Users } from "lucide-react";
import villaPalmeraie from "@/assets/villa-palmeraie.jpg";
import { PageHero } from "@/components/site/PageHero";
import { LeadForm } from "@/components/site/LeadForm";

export const Route = createFileRoute("/vendre")({
  head: () => ({
    meta: [
      { title: "Vendre votre bien à Marrakech — Prestige Living" },
      {
        name: "description",
        content:
          "Estimation offerte et vente de votre villa, riad ou appartement de prestige à Marrakech.",
      },
      { property: "og:title", content: "Vendre votre bien à Marrakech — Prestige Living" },
      {
        property: "og:description",
        content: "Estimation offerte et accompagnement complet pour vendre votre bien.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Vendre,
});

function Vendre() {
  return (
    <main>
      <PageHero
        image={villaPalmeraie}
        eyebrow="Vendre"
        title="Confiez-nous la vente de votre bien"
        subtitle="Estimation offerte, mise en valeur premium et acheteurs qualifiés du monde entier."
      />
      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-2">
        <div className="grid gap-6 sm:grid-cols-2">
          {[
            [LineChart, "Estimation précise", "Une analyse fine du marché de chaque quartier."],
            [Camera, "Mise en valeur", "Photos et vidéos professionnelles, visites virtuelles."],
            [Users, "Réseau international", "Une clientèle d'acheteurs marocains et étrangers."],
            [ShieldCheck, "Vente sécurisée", "Suivi juridique jusqu'à l'acte notarié."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Camera;
            return (
              <div key={t as string} className="rounded-2xl bg-card p-6 shadow-luxe">
                <I className="h-8 w-8 text-gold" />
                <h3 className="mt-4 text-xl">{t as string}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{d as string}</p>
              </div>
            );
          })}
        </div>
        <LeadForm title="Demandez votre estimation" intent="Je souhaite vendre mon bien" />
      </section>
    </main>
  );
}
