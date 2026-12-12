import { Calculator } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { DEFAULTS, MAX_DEBT_RATIO, simulateLoan } from "@/lib/mortgage";
import { WHATSAPP_URL } from "@/lib/properties";

const fmt = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const mad = (n: number) => `${fmt.format(Math.round(n))} MAD`;

/** "4 500 000" -> 4500000 ; empty or invalid -> 0 */
function parseAmount(raw: string): number {
  const n = Number(raw.replace(/[^\d]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

const inputCls =
  "mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-gold";

/** Compact mortgage simulator, sized for the price column of a property page. */
export function MortgageCalculator({ price, title }: { price: number; title: string }) {
  const id = useId();
  const [priceText, setPriceText] = useState(fmt.format(price));
  const [downText, setDownText] = useState(
    fmt.format(Math.round((price * DEFAULTS.downPaymentPct) / 100)),
  );
  const [rate, setRate] = useState<number>(DEFAULTS.annualRate);
  const [years, setYears] = useState<number>(DEFAULTS.years);

  const priceValue = parseAmount(priceText);
  const downValue = Math.min(parseAmount(downText), priceValue);
  const downPct = priceValue > 0 ? Math.round((downValue / priceValue) * 100) : 0;
  const result = useMemo(
    () => simulateLoan({ price: priceValue, downPayment: downValue, annualRate: rate, years }),
    [priceValue, downValue, rate, years],
  );

  const setDownPct = (pct: number) => setDownText(fmt.format(Math.round((priceValue * pct) / 100)));
  const reformat = (raw: string, set: (v: string) => void) => set(fmt.format(parseAmount(raw)));

  const message = encodeURIComponent(
    `Bonjour, je suis intéressé(e) par « ${title} ». Ma simulation : prix ${mad(priceValue)}, ` +
      `apport ${mad(downValue)}, ${years} ans à ${rate.toLocaleString("fr-FR")} %, ` +
      `mensualité estimée ${mad(result.monthly)}. Pouvez-vous m'aider pour le financement ?`,
  );

  return (
    <section id="simulateur" className="rounded-2xl bg-card p-5 shadow-luxe">
      <h2 className="flex items-center gap-2 text-lg">
        <Calculator className="h-5 w-5 text-gold" /> Simulateur de crédit
      </h2>

      <div className="mt-4 space-y-4">
        <label className="block text-xs font-medium" htmlFor={`${id}-price`}>
          Prix de vente (MAD)
          <input
            id={`${id}-price`}
            inputMode="numeric"
            value={priceText}
            onChange={(e) => setPriceText(e.target.value)}
            onBlur={(e) => reformat(e.target.value, setPriceText)}
            className={inputCls}
          />
        </label>

        <div>
          <label className="block text-xs font-medium" htmlFor={`${id}-down`}>
            Apport personnel (MAD) · {downPct} %
            <input
              id={`${id}-down`}
              inputMode="numeric"
              value={downText}
              onChange={(e) => setDownText(e.target.value)}
              onBlur={(e) => reformat(e.target.value, setDownText)}
              className={inputCls}
            />
          </label>
          <div className="mt-2 flex gap-1.5" role="group" aria-label="Apport en pourcentage">
            {[10, 20, 30, 50].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setDownPct(pct)}
                aria-pressed={downPct === pct}
                className={`flex-1 rounded-full border py-1 text-xs font-semibold transition-colors ${downPct === pct ? "border-emerald-deep bg-emerald-deep text-cream" : "hover:border-gold"}`}
              >
                {pct} %
              </button>
            ))}
          </div>
        </div>

        <label className="block text-xs font-medium" htmlFor={`${id}-rate`}>
          <span className="flex justify-between">
            Taux d'intérêt annuel
            <span className="font-semibold">{rate.toLocaleString("fr-FR")} %</span>
          </span>
          <input
            id={`${id}-rate`}
            type="range"
            min={DEFAULTS.minRate}
            max={DEFAULTS.maxRate}
            step={0.05}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="mt-1.5 w-full accent-[var(--gold)]"
          />
        </label>

        <label className="block text-xs font-medium" htmlFor={`${id}-years`}>
          <span className="flex justify-between">
            Durée du prêt <span className="font-semibold">{years} ans</span>
          </span>
          <input
            id={`${id}-years`}
            type="range"
            min={DEFAULTS.minYears}
            max={DEFAULTS.maxYears}
            step={1}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            className="mt-1.5 w-full accent-[var(--gold)]"
          />
        </label>
      </div>

      <div className="mt-5 rounded-xl bg-emerald-deep p-4 text-cream" aria-live="polite">
        <p className="text-xs uppercase tracking-widest text-gold">Mensualité estimée</p>
        <p className="mt-0.5 font-display text-3xl" data-testid="monthly">
          {mad(result.monthly)}
        </p>
        <p className="text-xs text-cream/70">par mois, pendant {years * 12} mois</p>
        <dl className="mt-3 space-y-1.5 text-xs">
          {[
            ["Montant emprunté", result.principal],
            ["Coût des intérêts", result.totalInterest],
            ["Total remboursé", result.totalPaid],
            [`Revenus nets conseillés*`, result.minIncome],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-cream/70">{label}</dt>
              <dd className="whitespace-nowrap font-semibold">{mad(value as number)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <a
        href={`${WHATSAPP_URL}?text=${message}`}
        target="_blank"
        rel="noreferrer"
        className="mt-4 flex items-center justify-center gap-2 rounded-full border border-emerald-deep px-4 py-2.5 text-sm font-semibold text-emerald-deep hover:bg-emerald-deep hover:text-cream"
      >
        <WhatsAppIcon /> Étudier mon financement
      </a>

      <p className="mt-3 text-[11px] leading-snug text-muted-foreground">
        * Mensualité limitée à {Math.round(MAX_DEBT_RATIO * 100)} % des revenus. Simulation
        indicative, hors assurance, frais de dossier, notaire et droits d'enregistrement.
      </p>
    </section>
  );
}
