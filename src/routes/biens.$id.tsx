import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Bath, BedDouble, Check, MapPin, Maximize, Phone } from "lucide-react";
import { useState } from "react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import {
  formatPrice,
  formatPriceEur,
  isClosed,
  PHONE_LINK,
  SALE_STATUS_LABEL,
  WHATSAPP_URL,
} from "@/lib/properties";
import { getPublishedProperty } from "@/lib/listings";
import { toEmbedUrl } from "@/lib/video";
import { MortgageCalculator } from "@/components/site/MortgageCalculator";

export const Route = createFileRoute("/biens/$id")({
  loader: async ({ params }) => {
    const property = await getPublishedProperty(params.id);
    if (!property) throw notFound();
    return { property };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.property.title} — Prestige Living` },
          { name: "description", content: loaderData.property.description },
          { property: "og:title", content: `${loaderData.property.title} — Prestige Living` },
          { property: "og:description", content: loaderData.property.description },
          { property: "og:type", content: "website" },
          ...(loaderData.property.gallery[0]?.startsWith("http")
            ? [{ property: "og:image", content: loaderData.property.gallery[0] }]
            : []),
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "Bien introuvable — Prestige Living" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => (
    <main>
      <SiteHeader />
      <div className="py-32 text-center">
        <h1 className="text-3xl">Bien introuvable</h1>
        <Link to="/biens" className="mt-6 inline-block text-emerald underline">
          Voir nos biens
        </Link>
      </div>
    </main>
  ),
  errorComponent: () => (
    <main>
      <SiteHeader />
      <div className="py-32 text-center">
        <h1 className="text-3xl">Une erreur est survenue</h1>
        <Link to="/biens" className="mt-6 inline-block text-emerald underline">
          Voir nos biens
        </Link>
      </div>
    </main>
  ),
  component: Detail,
});

function Detail() {
  const { property: p } = Route.useLoaderData();
  const [active, setActive] = useState(0);
  const closed = isClosed(p);
  const eur = closed ? null : formatPriceEur(p);
  const video = toEmbedUrl(p.videoUrl);
  const msg = encodeURIComponent(
    closed
      ? `Bonjour Prestige Living, je cherche un bien similaire à « ${p.title} » (${p.location}).`
      : `Bonjour Prestige Living, je suis intéressé(e) par « ${p.title} » (${p.location}).`,
  );
  return (
    <main>
      <SiteHeader />
      <section className="mx-auto max-w-7xl px-6 py-10">
        <Link
          to="/biens"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Retour aux biens
        </Link>
        <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_360px]">
          <div>
            <img
              src={p.gallery[active] ?? p.image}
              alt={p.title}
              width={1024}
              height={768}
              className="aspect-[16/10] w-full rounded-2xl object-cover shadow-luxe"
            />
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {p.gallery.map((g, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  aria-label={`Photo ${i + 1}`}
                  className={`shrink-0 overflow-hidden rounded-lg border-2 ${i === active ? "border-gold" : "border-transparent"}`}
                >
                  <img src={g} alt="" loading="lazy" className="h-20 w-28 object-cover" />
                </button>
              ))}
            </div>
            <h1 className="mt-8 text-4xl">{p.title}</h1>
            <p className="mt-2 flex items-center gap-2 text-muted-foreground">
              <MapPin className="h-4 w-4 text-gold" />
              {p.location}
            </p>
            <div className="mt-6 flex flex-wrap gap-6 border-y py-5">
              {p.bedrooms > 0 && (
                <span className="flex items-center gap-2">
                  <BedDouble className="h-5 w-5 text-gold" />
                  {p.bedrooms} chambre{p.bedrooms > 1 ? "s" : ""}
                </span>
              )}
              {p.bathrooms > 0 && (
                <span className="flex items-center gap-2">
                  <Bath className="h-5 w-5 text-gold" />
                  {p.bathrooms} salle{p.bathrooms > 1 ? "s" : ""} de bain
                </span>
              )}
              {p.area > 0 && (
                <span className="flex items-center gap-2">
                  <Maximize className="h-5 w-5 text-gold" />
                  {p.area} m²
                </span>
              )}
            </div>
            <p className="mt-6 whitespace-pre-line leading-relaxed text-muted-foreground">
              {p.description}
            </p>
            {p.features.length > 0 && (
              <>
                <h2 className="mt-10 text-2xl">Prestations</h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-gold" />
                      {f}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {video && (
              <>
                <h2 className="mt-10 text-2xl">Visite vidéo</h2>
                <div className="mt-4 aspect-video overflow-hidden rounded-2xl shadow-luxe">
                  <iframe
                    src={video}
                    title={`Vidéo — ${p.title}`}
                    className="h-full w-full"
                    loading="lazy"
                    allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                    allowFullScreen
                  />
                </div>
              </>
            )}
          </div>
          {/* Price card and simulator scroll together with the property details. */}
          <aside className="h-fit space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:-mx-3 lg:px-3 lg:pb-3">
            <div className="rounded-2xl bg-emerald-deep p-7 text-cream">
              <p className="text-sm uppercase tracking-widest text-gold">
                {closed
                  ? "Réalisation Prestige Living"
                  : p.transaction === "vente"
                    ? "Prix de vente"
                    : "Loyer"}
              </p>
              <p className="mt-1 font-display text-4xl">
                {closed ? SALE_STATUS_LABEL[p.saleStatus] : formatPrice(p)}
              </p>
              {p.saleStatus === "under_offer" && (
                <p className="mt-1 text-sm font-semibold text-gold">Sous offre</p>
              )}
              {eur && <p className="mt-1 text-lg text-cream/80">{eur}</p>}
              <p className="mt-1 text-sm text-cream/70">{p.type}</p>
              <a
                href={`${WHATSAPP_URL}?text=${msg}`}
                target="_blank"
                rel="noreferrer"
                className="mt-6 flex items-center justify-center gap-2 rounded-full bg-gradient-gold px-5 py-3 font-semibold text-gold-foreground"
              >
                <WhatsAppIcon /> {closed ? "Je cherche un bien similaire" : "Demander une visite"}
              </a>
              <a
                href={`tel:${PHONE_LINK}`}
                className="mt-3 flex items-center justify-center gap-2 rounded-full border border-cream/30 px-5 py-3 font-semibold"
              >
                <Phone className="h-4 w-4" /> Appeler l'agence
              </a>
            </div>
            {p.transaction === "vente" && p.priceMad > 0 && !closed && (
              <MortgageCalculator price={p.priceMad} title={p.title} />
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}
