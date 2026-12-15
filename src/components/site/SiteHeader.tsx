import { Link } from "@tanstack/react-router";
import { Menu, Phone, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "./Logo";
import { PHONE_DISPLAY, PHONE_LINK, WHATSAPP_URL } from "@/lib/properties";
import { WhatsAppIcon } from "./WhatsAppIcon";

const nav = [
  { to: "/", label: "Accueil" },
  { to: "/biens", label: "Nos Biens" },
  { to: "/realisations", label: "Réalisations" },
  { to: "/vendre", label: "Vendre" },
  { to: "/investir", label: "Investir" },
  { to: "/a-propos", label: "À Propos" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <header className={overlay ? "absolute inset-x-0 top-0 z-30" : "relative z-30 bg-emerald-deep"}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/" }}
              className="whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-cream/90 transition-colors hover:text-gold"
              activeProps={{ className: "bg-gradient-gold !text-gold-foreground" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 xl:flex">
          <a
            href={`tel:${PHONE_LINK}`}
            aria-label={`Appeler le ${PHONE_DISPLAY}`}
            title={PHONE_DISPLAY}
            className="flex items-center gap-2 whitespace-nowrap rounded-full bg-emerald-deep/70 px-4 py-2.5 text-sm font-medium text-cream backdrop-blur-sm"
          >
            <Phone className="h-4 w-4 text-gold" />
            {/* The number only shows on wide screens, so the menu never wraps. */}
            <span className="hidden 2xl:inline">{PHONE_DISPLAY}</span>
          </a>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 whitespace-nowrap rounded-full bg-emerald-deep/70 px-4 py-2.5 text-sm font-medium text-cream backdrop-blur-sm"
          >
            <WhatsAppIcon className="h-4 w-4 text-gold" /> WhatsApp
          </a>
        </div>
        <button className="text-cream lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav className="mx-4 mb-4 flex flex-col rounded-2xl bg-emerald-deep p-4 lg:hidden">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setOpen(false)}
              className="px-3 py-3 text-cream"
              activeProps={{ className: "text-gold" }}
              activeOptions={{ exact: n.to === "/" }}
            >
              {n.label}
            </Link>
          ))}
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-2 rounded-full bg-gradient-gold px-4 py-3 text-center font-medium text-gold-foreground"
          >
            WhatsApp {PHONE_DISPLAY}
          </a>
        </nav>
      )}
    </header>
  );
}
