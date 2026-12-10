import { Link } from "@tanstack/react-router";

export function LogoMark({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="2" />
      <text
        x="24"
        y="33"
        textAnchor="middle"
        fontFamily="Playfair Display, serif"
        fontSize="22"
        fill="currentColor"
      >
        PL
      </text>
    </svg>
  );
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-3 text-gold">
      <LogoMark />
      <span className="h-10 w-px bg-gold/60" />
      <span className="leading-tight">
        <span className="block font-display text-2xl text-cream">Prestige Living</span>
        <span className="block font-display text-xs italic text-cream/80">
          Enjoy a better real estate experience
        </span>
      </span>
    </Link>
  );
}
