import { Link } from "@tanstack/react-router";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "./Logo";
import { PHONE_DISPLAY, PHONE_LINK, WHATSAPP_URL } from "@/lib/properties";

export function SiteFooter() {
  return (
    <footer className="bg-emerald-deep text-cream/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-6 max-w-sm text-sm leading-relaxed">
            Agence immobilière de prestige à Marrakech : villas, appartements, riads et terrains
            d'exception, à la vente comme à la location.
          </p>
        </div>
        <div>
          <h4 className="mb-4 text-lg text-gold">Navigation</h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/biens" className="hover:text-gold">
                Nos biens
              </Link>
            </li>
            <li>
              <Link to="/vendre" className="hover:text-gold">
                Vendre votre bien
              </Link>
            </li>
            <li>
              <Link to="/investir" className="hover:text-gold">
                Investir à Marrakech
              </Link>
            </li>
            <li>
              <Link to="/a-propos" className="hover:text-gold">
                À propos
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-gold">
                Contact
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-lg text-gold">Contact</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-gold" /> Marrakech, Maroc
            </li>
            <li>
              <a href={`tel:${PHONE_LINK}`} className="flex gap-2 hover:text-gold">
                <Phone className="h-4 w-4 text-gold" /> {PHONE_DISPLAY}
              </a>
            </li>
            <li>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="flex gap-2 hover:text-gold"
              >
                <Mail className="h-4 w-4 text-gold" /> WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/10 py-6 text-center text-xs">
        © {new Date().getFullYear()} Prestige Living · Marrakech
      </div>
    </footer>
  );
}
