import { useState } from "react";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { WHATSAPP_URL } from "@/lib/properties";

const field =
  "w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-hidden focus:border-gold";

/** Sends the request through WhatsApp with a prefilled message. */
export function LeadForm({ title, intent }: { title: string; intent: string }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const text = `${intent}.\nNom : ${name}\nTéléphone : ${phone}\n${message}`;
        window.open(`${WHATSAPP_URL}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
      }}
      className="rounded-2xl bg-secondary p-8"
    >
      <h2 className="text-2xl">{title}</h2>
      <div className="mt-6 grid gap-4">
        <input
          required
          placeholder="Nom complet"
          aria-label="Nom complet"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={field}
        />
        <input
          required
          type="tel"
          placeholder="Téléphone"
          aria-label="Téléphone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={field}
        />
        <textarea
          rows={4}
          placeholder="Votre message"
          aria-label="Votre message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={field}
        />
        <button className="flex items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-3.5 font-semibold text-cream hover:bg-emerald">
          <WhatsAppIcon /> Envoyer via WhatsApp
        </button>
      </div>
    </form>
  );
}
