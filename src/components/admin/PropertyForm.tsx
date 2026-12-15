import { Loader2, Plus, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  validateProperty,
  type PropertyFormErrors,
  type PropertyFormValues,
  type PropertyPayload,
} from "@/lib/admin/form";
import {
  FEATURE_PRESETS,
  PROPERTY_TYPES,
  SALE_STATUS_LABEL,
  SALE_STATUSES,
  ZONES,
} from "@/lib/properties";
import { toEmbedUrl } from "@/lib/video";

const inputCls =
  "mt-1 w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:border-gold aria-[invalid=true]:border-destructive";

function Field({
  label,
  hint,
  error,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  error?: string | undefined;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block text-sm font-medium ${className}`}>
      {label}
      {children}
      {hint && !error && (
        <span className="mt-1 block text-xs font-normal text-muted-foreground">{hint}</span>
      )}
      {error && (
        <span role="alert" className="mt-1 block text-xs font-normal text-destructive">
          {error}
        </span>
      )}
    </label>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-card p-6 shadow-luxe">
      <h2 className="text-xl">{title}</h2>
      <div className="mt-5 grid gap-5 md:grid-cols-2">{children}</div>
    </section>
  );
}

export function PropertyForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial: PropertyFormValues;
  submitLabel: string;
  onSubmit: (payload: PropertyPayload) => Promise<void>;
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<PropertyFormErrors>({});
  const [pending, setPending] = useState(false);
  const [customFeature, setCustomFeature] = useState("");

  const set = <K extends keyof PropertyFormValues>(key: K, value: PropertyFormValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const toggleFeature = (f: string) =>
    set(
      "features",
      values.features.includes(f)
        ? values.features.filter((x) => x !== f)
        : [...values.features, f],
    );

  const addCustom = () => {
    const f = customFeature.trim();
    if (f && !values.features.includes(f)) set("features", [...values.features, f]);
    setCustomFeature("");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const result = validateProperty(values);
    if (!result.ok) {
      setErrors(result.errors);
      document.querySelector("[aria-invalid=true]")?.scrollIntoView({ block: "center" });
      return;
    }
    setPending(true);
    try {
      await onSubmit(result.payload);
    } finally {
      setPending(false);
    }
  };

  const isLand = values.type === "Terrain";
  const rent = values.transaction === "location";
  const custom = values.features.filter((f) => !(FEATURE_PRESETS as readonly string[]).includes(f));
  const videoPreview = toEmbedUrl(values.videoUrl);
  const err = (k: keyof PropertyFormValues) => ({
    "aria-invalid": errors[k] ? true : undefined,
  });

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-6">
      <Section title="Informations">
        <Field label="Titre de l'annonce *" error={errors.title} className="md:col-span-2">
          <input
            value={values.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="Villa contemporaine avec piscine"
            maxLength={140}
            className={inputCls}
            {...err("title")}
          />
        </Field>
        <Field label="Type de bien *" error={errors.type}>
          <select
            value={values.type}
            onChange={(e) => set("type", e.target.value)}
            className={inputCls}
          >
            {PROPERTY_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
        <Field label="Transaction *" error={errors.transaction}>
          <select
            value={values.transaction}
            onChange={(e) => set("transaction", e.target.value)}
            className={inputCls}
          >
            <option value="vente">Vente</option>
            <option value="location">Location</option>
          </select>
        </Field>
        <Field
          label="Statut de commercialisation"
          error={errors.saleStatus}
          hint="« Vendu » ou « Loué » : le bien passe dans Nos réalisations, sans prix affiché."
          className="md:col-span-2"
        >
          <select
            value={values.saleStatus}
            onChange={(e) => set("saleStatus", e.target.value)}
            className={inputCls}
          >
            {SALE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {SALE_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Quartier *"
          error={errors.zone}
          hint="Utilisé par le moteur de recherche du site."
        >
          <select
            value={values.zone}
            onChange={(e) => set("zone", e.target.value)}
            className={inputCls}
          >
            {ZONES.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
        </Field>
        <Field
          label="Adresse affichée"
          error={errors.location}
          hint="Ex. « Amelkis, route de Ouarzazate ». Vide = le quartier."
        >
          <input
            value={values.location}
            onChange={(e) => set("location", e.target.value)}
            maxLength={160}
            className={inputCls}
            {...err("location")}
          />
        </Field>
      </Section>

      <Section title={rent ? "Loyer mensuel" : "Prix"}>
        <Field label={rent ? "Loyer en MAD / mois *" : "Prix en MAD *"} error={errors.priceMad}>
          <input
            inputMode="decimal"
            value={values.priceMad}
            onChange={(e) => set("priceMad", e.target.value)}
            placeholder="4 500 000"
            className={inputCls}
            {...err("priceMad")}
          />
        </Field>
        <Field
          label={rent ? "Loyer en EUR / mois" : "Prix en EUR"}
          error={errors.priceEur}
          hint="Facultatif : affiché à côté du prix en MAD."
        >
          <input
            inputMode="decimal"
            value={values.priceEur}
            onChange={(e) => set("priceEur", e.target.value)}
            placeholder="415 000"
            className={inputCls}
            {...err("priceEur")}
          />
        </Field>
      </Section>

      <Section title="Caractéristiques">
        <Field label="Surface (m²)" error={errors.area}>
          <input
            inputMode="numeric"
            value={values.area}
            onChange={(e) => set("area", e.target.value)}
            className={inputCls}
            {...err("area")}
          />
        </Field>
        {!isLand && (
          <>
            <Field label="Chambres" error={errors.bedrooms}>
              <input
                inputMode="numeric"
                value={values.bedrooms}
                onChange={(e) => set("bedrooms", e.target.value)}
                className={inputCls}
                {...err("bedrooms")}
              />
            </Field>
            <Field label="Salles de bain" error={errors.bathrooms}>
              <input
                inputMode="numeric"
                value={values.bathrooms}
                onChange={(e) => set("bathrooms", e.target.value)}
                className={inputCls}
                {...err("bathrooms")}
              />
            </Field>
          </>
        )}
        <Field label="Description" error={errors.description} className="md:col-span-2">
          <textarea
            value={values.description}
            onChange={(e) => set("description", e.target.value)}
            rows={7}
            maxLength={5000}
            className={inputCls}
            {...err("description")}
          />
        </Field>
      </Section>

      <section className="rounded-2xl bg-card p-6 shadow-luxe">
        <h2 className="text-xl">Équipements</h2>
        <div className="mt-5 flex flex-wrap gap-2">
          {FEATURE_PRESETS.map((f) => {
            const on = values.features.includes(f);
            return (
              <button
                key={f}
                type="button"
                aria-pressed={on}
                onClick={() => toggleFeature(f)}
                className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${on ? "border-emerald-deep bg-emerald-deep text-cream" : "bg-background hover:border-gold"}`}
              >
                {f}
              </button>
            );
          })}
          {custom.map((f) => (
            <span
              key={f}
              className="flex items-center gap-1 rounded-full border border-emerald-deep bg-emerald-deep py-1.5 pl-4 pr-2 text-sm text-cream"
            >
              {f}
              <button type="button" aria-label={`Retirer ${f}`} onClick={() => toggleFeature(f)}>
                <X className="h-4 w-4" />
              </button>
            </span>
          ))}
        </div>
        <div className="mt-4 flex max-w-md gap-2">
          <input
            value={customFeature}
            onChange={(e) => setCustomFeature(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            maxLength={60}
            placeholder="Autre équipement (ex. Court de tennis)"
            aria-label="Autre équipement"
            className={`${inputCls} mt-0`}
          />
          <button
            type="button"
            onClick={addCustom}
            className="flex items-center gap-1 rounded-lg border px-3 text-sm hover:border-gold"
          >
            <Plus className="h-4 w-4" /> Ajouter
          </button>
        </div>
      </section>

      <Section title="Vidéo et mise en avant">
        <Field
          label="Lien de la vidéo"
          error={errors.videoUrl}
          hint="YouTube ou Vimeo, ex. https://youtu.be/…"
          className="md:col-span-2"
        >
          <input
            type="url"
            value={values.videoUrl}
            onChange={(e) => set("videoUrl", e.target.value)}
            placeholder="https://www.youtube.com/watch?v=…"
            className={inputCls}
            {...err("videoUrl")}
          />
        </Field>
        {videoPreview && (
          <div className="aspect-video overflow-hidden rounded-xl md:col-span-2 md:max-w-lg">
            <iframe src={videoPreview} title="Aperçu de la vidéo" className="h-full w-full" />
          </div>
        )}
        <label className="flex items-center gap-3 text-sm font-medium md:col-span-2">
          <input
            type="checkbox"
            checked={values.isFeatured}
            onChange={(e) => set("isFeatured", e.target.checked)}
            className="h-5 w-5 accent-[var(--gold)]"
          />
          Coup de cœur : mettre ce bien en avant sur la page d'accueil
        </label>
      </Section>

      <div className="sticky bottom-4 z-10 flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="flex items-center gap-2 rounded-full bg-emerald-deep px-6 py-3 font-semibold text-cream shadow-luxe disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
