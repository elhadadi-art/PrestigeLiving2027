import { createFileRoute } from "@tanstack/react-router";
import { MapPin, Phone } from "lucide-react";
import riad from "@/assets/riad-medina.jpg";
import { PageHero } from "@/components/site/PageHero";
import { LeadForm } from "@/components/site/LeadForm";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { PHONE_DISPLAY, PHONE_LINK, WHATSAPP_URL } from "@/lib/properties";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Prestige Living Marrakech" },
      {
        name: "description",
        content:
          "Contactez Prestige Living par téléphone ou WhatsApp pour votre projet immobilier à Marrakech.",
      },
      { property: "og:title", content: "Contact — Prestige Living" },
      { property: "og:description", content: "Parlons de votre projet immobilier à Marrakech." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Contact,
});

function Contact() {
  return (
    <main>
      <PageHero
        image={riad}
        eyebrow="Contact"
        title="Parlons de votre projet"
        subtitle="Notre équipe vous répond rapidement, par téléphone ou WhatsApp."
      />
      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4">
          <a
            href={`tel:${PHONE_LINK}`}
            className="flex items-center gap-4 rounded-2xl bg-card p-6 shadow-luxe"
          >
            <Phone className="h-7 w-7 text-gold" />
            <span>
              <span className="block text-sm text-muted-foreground">Téléphone</span>
              <span className="font-semibold">{PHONE_DISPLAY}</span>
            </span>
          </a>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-4 rounded-2xl bg-card p-6 shadow-luxe"
          >
            <WhatsAppIcon className="h-7 w-7 text-gold" />
            <span>
              <span className="block text-sm text-muted-foreground">WhatsApp</span>
              <span className="font-semibold">{PHONE_DISPLAY}</span>
            </span>
          </a>
          <div className="flex items-center gap-4 rounded-2xl bg-card p-6 shadow-luxe">
            <MapPin className="h-7 w-7 text-gold" />
            <span>
              <span className="block text-sm text-muted-foreground">Agence</span>
              <span className="font-semibold">Marrakech, Maroc</span>
            </span>
          </div>
        </div>
        <LeadForm title="Envoyez-nous un message" intent="Demande d'information" />
      </section>
    </main>
  );
}
