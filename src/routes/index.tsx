import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  Gem,
  Handshake,
  Headphones,
  Home,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Euro,
  Building2,
  Landmark,
  KeyRound,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import heroVilla from "@/assets/hero-villa.jpg";
import koutoubia from "@/assets/koutoubia.jpg";
import villaInterieur from "@/assets/villa-interieur.jpg";
import { SiteHeader } from "@/components/site/SiteHeader";
import { LogoMark } from "@/components/site/Logo";
import { PropertyCard } from "@/components/site/PropertyCard";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import {
  isClosed,
  isPropertyType,
  isZone,
  PHONE_DISPLAY,
  PROPERTY_TYPES,
  WHATSAPP_URL,
  ZONES,
} from "@/lib/properties";
import { loadPublishedProperties, pickHighlights } from "@/lib/listings";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Prestige Living — Villas, appartements, riads et terrains à Marrakech" },
      {
        name: "description",
        content:
          "Trouvez la propriété de vos rêves à Marrakech : villas, appartements, riads et terrains de prestige sélectionnés avec soin.",
      },
      { property: "og:title", content: "Prestige Living — Immobilier de luxe à Marrakech" },
      {
        property: "og:description",
        content: "Villas, appartements, riads et terrains de prestige à Marrakech.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async () => {
    const { properties, error } = await loadPublishedProperties();
    const available = properties.filter((p) => !isClosed(p));
    return {
      highlights: pickHighlights(available),
      recentlyClosed: properties.filter(isClosed).slice(0, 3),
      loadError: error,
    };
  },
  component: Index,
});

const selectCls = "w-full bg-transparent text-sm font-semibold text-foreground outline-hidden";

function Index() {
  const navigate = useNavigate();
  const [type, setType] = useState("");
  const [transaction, setTransaction] = useState("");
  const [quartier, setQuartier] = useState("");
  const { highlights: featured, recentlyClosed, loadError } = Route.useLoaderData();

  return (
    <main>
      {/* HERO */}
      <section className="relative min-h-[760px] overflow-hidden">
        <img
          src={heroVilla}
          alt="Villa de luxe avec piscine à Marrakech au coucher du soleil"
          width={1920}
          height={1088}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-hero" />
        <SiteHeader overlay />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-6 pb-24 pt-40 lg:grid-cols-[1fr_320px] lg:items-end">
          <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000">
            <h1 className="text-5xl leading-[1.05] text-cream md:text-7xl">
              Trouvez la propriété
              <br />
              de vos rêves à <span className="text-gold">Marrakech</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-cream/90">
              Villas, appartements, riads et terrains sélectionnés avec soin pour un investissement
              sûr et durable.
            </p>
            <div className="mt-6 h-0.5 w-16 bg-gold" />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate({
                  to: "/biens",
                  search: {
                    ...(isPropertyType(type) && { type }),
                    ...((transaction === "vente" || transaction === "location") && { transaction }),
                    ...(isZone(quartier) && { quartier }),
                  },
                });
              }}
              className="mt-8 grid max-w-4xl gap-2 rounded-2xl bg-card p-2 shadow-luxe md:grid-cols-[1fr_1fr_1.25fr_auto]"
            >
              <label className="flex items-center gap-3 rounded-xl px-4 py-2">
                <Home className="h-5 w-5 shrink-0 text-emerald" />
                <span className="w-full">
                  <span className="block text-xs text-muted-foreground">Type de bien</span>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className={selectCls}
                  >
                    <option value="">Tous les biens</option>
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </span>
              </label>
              <label className="flex items-center gap-3 rounded-xl px-4 py-2 md:border-l">
                <KeyRound className="h-5 w-5 shrink-0 text-emerald" />
                <span className="w-full">
                  <span className="block text-xs text-muted-foreground">Transaction</span>
                  <select
                    value={transaction}
                    onChange={(e) => setTransaction(e.target.value)}
                    className={selectCls}
                  >
                    <option value="">Achat & location</option>
                    <option value="vente">Acheter</option>
                    <option value="location">Louer</option>
                  </select>
                </span>
              </label>
              <label className="flex items-center gap-3 rounded-xl px-4 py-2 md:border-l">
                <MapPin className="h-5 w-5 shrink-0 text-emerald" />
                <span className="w-full">
                  <span className="block text-xs text-muted-foreground">Localisation</span>
                  <select
                    value={quartier}
                    onChange={(e) => setQuartier(e.target.value)}
                    className={selectCls}
                  >
                    <option value="">Tout Marrakech</option>
                    {ZONES.map((z) => (
                      <option key={z}>{z}</option>
                    ))}
                  </select>
                </span>
              </label>
              <button className="flex items-center justify-center gap-2 rounded-xl bg-emerald-deep px-6 py-4 font-semibold text-cream transition-colors hover:bg-emerald">
                <Search className="h-5 w-5" /> Rechercher
              </button>
            </form>
          </div>
          <aside className="hidden rounded-2xl border border-gold/30 bg-emerald-deep/85 p-6 text-center backdrop-blur-md transition-colors duration-300 hover:bg-emerald lg:block">
            <LogoMark className="mx-auto h-14 w-14 text-gold" />
            <p className="mt-3 font-display text-2xl text-cream">Prestige Living</p>
            <p className="font-display text-xs italic text-cream/70">
              Enjoy a better real estate experience
            </p>
            <ul className="mt-5 space-y-2 text-left text-sm text-cream">
              {["Expertise locale", "Accompagnement personnalisé", "Transaction sécurisée"].map(
                (t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-gold" />
                    {t}
                  </li>
                ),
              )}
            </ul>
            <Link
              to="/contact"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-gold px-5 py-2.5 text-sm font-semibold text-gold-foreground"
            >
              Nous contacter <ArrowRight className="h-4 w-4" />
            </Link>
          </aside>
        </div>
      </section>

      {/* TRUST BAR */}
      <section className="bg-emerald-deep">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-6 py-6 md:grid-cols-4">
          {[
            [Gem, "Biens d'exception"],
            [Handshake, "Conseils sur mesure"],
            [ShieldCheck, "Sécurité garantie"],
            [Headphones, "Support dédié"],
          ].map(([Icon, label]) => {
            const I = Icon as typeof Gem;
            return (
              <div
                key={label as string}
                className="flex items-center justify-center gap-3 text-sm font-medium text-cream"
              >
                <I className="h-7 w-7 text-gold" />
                {label as string}
              </div>
            );
          })}
        </div>
      </section>

      {/* FEATURED */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
          <div>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.2em] text-gold">
                  Nos biens en vedette <span className="h-px w-12 bg-gold" />
                </p>
                <h2 className="mt-2 text-3xl md:text-4xl">Des biens d'exception à Marrakech</h2>
              </div>
              <Link
                to="/biens"
                className="inline-flex items-center gap-2 rounded-full border border-gold px-5 py-2 text-sm font-medium transition-colors hover:bg-gold"
              >
                Voir tous nos biens <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {featured.map((p) => (
                <PropertyCard key={p.id} p={p} />
              ))}
              {loadError && (
                <p className="text-muted-foreground md:col-span-3">
                  Nos biens ne peuvent pas être affichés pour le moment. Contactez-nous directement
                  : nous vous présenterons nos exclusivités.
                </p>
              )}
              {featured.length === 0 && !loadError && (
                <p className="text-muted-foreground md:col-span-3">
                  Nos prochains biens arrivent très bientôt. Contactez-nous pour connaître nos
                  exclusivités.
                </p>
              )}
            </div>
          </div>
          <aside className="relative overflow-hidden rounded-2xl bg-emerald-deep p-8 text-cream">
            <img
              src={koutoubia}
              alt=""
              loading="lazy"
              width={1024}
              height={1280}
              className="absolute inset-0 h-full w-full object-cover opacity-30"
            />
            <div className="relative flex h-full flex-col justify-center">
              <h3 className="text-3xl">Vous avez un projet immobilier ?</h3>
              <p className="mt-4 text-cream/85">
                Notre équipe est à votre écoute pour vous accompagner.
              </p>
              <Link
                to="/contact"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-gold px-5 py-3 font-semibold text-gold-foreground"
              >
                <Phone className="h-4 w-4" /> Contactez-nous
              </Link>
              <p className="my-4 text-center text-xs text-cream/60">ou</p>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-3"
              >
                <WhatsAppIcon className="h-8 w-8" />
                <span className="text-sm font-semibold">
                  WhatsApp
                  <br />
                  {PHONE_DISPLAY}
                </span>
              </a>
            </div>
          </aside>
        </div>
      </section>

      {recentlyClosed.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 pb-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.2em] text-gold">
                Nos réalisations <span className="h-px w-12 bg-gold" />
              </p>
              <h2 className="mt-2 text-3xl md:text-4xl">Récemment vendus par Prestige Living</h2>
            </div>
            <Link
              to="/realisations"
              className="inline-flex items-center gap-2 rounded-full border border-gold px-5 py-2 text-sm font-medium transition-colors hover:bg-gold"
            >
              Toutes nos réalisations <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {recentlyClosed.map((p) => (
              <PropertyCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      {/* SERVICES */}
      <section className="bg-secondary py-20">
        <div className="mx-auto max-w-7xl px-6">
          <p className="text-center text-sm font-semibold uppercase tracking-[0.2em] text-gold">
            Nos services
          </p>
          <h2 className="mt-2 text-center text-3xl md:text-4xl">Un accompagnement à 360°</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {[
              [
                Home,
                "Achat",
                "Villas, riads et appartements sélectionnés selon vos critères.",
                "/biens",
              ],
              [
                KeyRound,
                "Location",
                "Locations longue durée et saisonnières haut de gamme.",
                "/biens",
              ],
              [Building2, "Vente", "Estimation, valorisation et vente de votre bien.", "/vendre"],
              [
                TrendingUp,
                "Investissement",
                "Conseil patrimonial et rendement locatif à Marrakech.",
                "/investir",
              ],
            ].map(([Icon, title, text, to]) => {
              const I = Icon as typeof Home;
              return (
                <Link
                  key={title as string}
                  to={to as "/biens"}
                  className="group rounded-2xl bg-card p-7 shadow-luxe transition-transform hover:-translate-y-1"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-deep text-gold">
                    <I className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 text-xl">{title as string}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{text as string}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald group-hover:text-gold">
                    En savoir plus <ArrowRight className="h-4 w-4" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* WHY */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2">
        <img
          src={villaInterieur}
          alt="Salon d'une villa de luxe à Marrakech"
          loading="lazy"
          width={1024}
          height={768}
          className="rounded-2xl shadow-luxe"
        />
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">
            Pourquoi Prestige Living
          </p>
          <h2 className="mt-2 text-3xl md:text-4xl">L'art de vivre marrakchi, en toute sérénité</h2>
          <p className="mt-4 text-muted-foreground">
            Nous connaissons chaque quartier de Marrakech — de Guéliz à Targa, de l'avenue Mohammed
            VI à la route de l'Ourika. Nous vous accompagnons à chaque étape, de la première visite
            jusqu'à la signature chez le notaire.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              "Biens vérifiés juridiquement",
              "Visites privées & virtuelles",
              "Accompagnement notarial",
              "Gestion locative",
            ].map((t) => (
              <li key={t} className="flex items-center gap-2 text-sm font-medium">
                <Landmark className="h-4 w-4 text-gold" />
                {t}
              </li>
            ))}
          </ul>
          <Link
            to="/a-propos"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-emerald-deep px-6 py-3 font-semibold text-cream hover:bg-emerald"
          >
            Découvrir l'agence <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
