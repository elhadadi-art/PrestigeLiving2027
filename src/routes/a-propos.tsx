import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import koutoubia from "@/assets/koutoubia.jpg";
import riad from "@/assets/riad-medina.jpg";
import { PageHero } from "@/components/site/PageHero";

export const Route = createFileRoute("/a-propos")({
  head: () => ({
    meta: [
      { title: "À propos — Prestige Living Marrakech" },
      {
        name: "description",
        content:
          "Prestige Living, agence immobilière de luxe à Marrakech : expertise locale et accompagnement personnalisé.",
      },
      { property: "og:title", content: "À propos — Prestige Living" },
      { property: "og:description", content: "Agence immobilière de luxe à Marrakech." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

function About() {
  return (
    <main>
      <PageHero
        image={koutoubia}
        eyebrow="À propos"
        title="Enjoy a better real estate experience"
      />
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl md:text-4xl">Une agence de passionnés au cœur de Marrakech</h2>
          <p className="mt-6 leading-relaxed text-muted-foreground">
            Prestige Living est née d'une conviction : acheter, vendre ou louer un bien d'exception
            doit être une expérience aussi belle que le bien lui-même. Nous sélectionnons des
            villas, appartements, riads et terrains qui incarnent l'art de vivre marrakchi.
          </p>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            Notre équipe vous accompagne avec discrétion et transparence, de la recherche jusqu'à la
            remise des clés.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4">
            {[
              ["Expertise", "locale"],
              ["Écoute", "personnalisée"],
              ["Transactions", "sécurisées"],
            ].map(([a, b]) => (
              <div key={a} className="rounded-2xl bg-secondary p-5 text-center">
                <p className="font-display text-xl text-emerald">{a}</p>
                <p className="text-sm text-muted-foreground">{b}</p>
              </div>
            ))}
          </div>
          <Link
            to="/contact"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-emerald-deep px-6 py-3 font-semibold text-cream"
          >
            Rencontrer l'équipe <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <img
          src={riad}
          alt="Patio d'un riad à Marrakech"
          loading="lazy"
          width={1024}
          height={768}
          className="rounded-2xl shadow-luxe"
        />
      </section>
    </main>
  );
}
