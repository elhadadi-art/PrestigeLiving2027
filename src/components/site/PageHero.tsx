import { SiteHeader } from "./SiteHeader";

export function PageHero({
  image,
  eyebrow,
  title,
  subtitle,
}: {
  image: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <section className="relative overflow-hidden">
      <img
        src={image}
        alt=""
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-hero" />
      <SiteHeader overlay />
      <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-40">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl text-4xl text-cream md:text-6xl">{title}</h1>
        {subtitle && <p className="mt-4 max-w-xl text-lg text-cream/85">{subtitle}</p>}
      </div>
    </section>
  );
}
