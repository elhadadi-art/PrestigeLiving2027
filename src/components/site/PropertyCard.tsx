import { Link } from "@tanstack/react-router";
import { ArrowRight, Bath, BedDouble, Heart, MapPin, Maximize } from "lucide-react";
import { useState } from "react";
import {
  formatPrice,
  formatPriceEur,
  isClosed,
  SALE_STATUS_LABEL,
  type Property,
} from "@/lib/properties";

export function PropertyCard({ p }: { p: Property }) {
  const [liked, setLiked] = useState(false);
  const closed = isClosed(p);
  const eur = closed ? null : formatPriceEur(p);
  return (
    <article className="group overflow-hidden rounded-2xl bg-card shadow-luxe transition-transform duration-500 hover:-translate-y-1">
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={p.image}
          alt={p.title}
          loading="lazy"
          width={1024}
          height={768}
          className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${closed ? "brightness-90" : ""}`}
        />
        {closed ? (
          <span className="absolute left-4 top-4 rounded-full bg-gold px-4 py-1 text-xs font-bold uppercase tracking-widest text-gold-foreground shadow">
            {SALE_STATUS_LABEL[p.saleStatus]}
          </span>
        ) : (
          <span className="absolute left-4 top-4 rounded-full bg-emerald-deep/90 px-3 py-1 text-xs font-semibold text-cream">
            {p.saleStatus === "under_offer"
              ? "Sous offre"
              : p.transaction === "vente"
                ? "À Vendre"
                : "À Louer"}
          </span>
        )}
        <button
          onClick={() => setLiked(!liked)}
          aria-label="Ajouter aux favoris"
          className="absolute right-4 top-4 text-cream"
        >
          <Heart className={liked ? "h-6 w-6 fill-gold text-gold" : "h-6 w-6"} />
        </button>
        <span className="absolute bottom-0 left-0 rounded-tr-2xl bg-emerald-deep px-4 py-2 font-display text-lg font-semibold text-cream">
          {closed ? `${SALE_STATUS_LABEL[p.saleStatus]} par Prestige Living` : formatPrice(p)}
          {eur && <span className="block font-sans text-xs font-normal text-cream/75">{eur}</span>}
        </span>
      </div>
      <div className="p-5">
        <h3 className="font-sans text-lg font-semibold">{p.title}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4 text-gold" />
          {p.location}
        </p>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-4 text-sm text-muted-foreground">
            {p.bedrooms > 0 && (
              <span className="flex items-center gap-1">
                <BedDouble className="h-4 w-4" />
                {p.bedrooms}
              </span>
            )}
            {p.bathrooms > 0 && (
              <span className="flex items-center gap-1">
                <Bath className="h-4 w-4" />
                {p.bathrooms}
              </span>
            )}
            {p.area > 0 && (
              <span className="flex items-center gap-1">
                <Maximize className="h-4 w-4" />
                {p.area} m²
              </span>
            )}
          </div>
          <Link
            to="/biens/$id"
            params={{ id: p.id }}
            aria-label={`Voir ${p.title}`}
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-gold text-foreground transition-colors hover:bg-gold"
          >
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
