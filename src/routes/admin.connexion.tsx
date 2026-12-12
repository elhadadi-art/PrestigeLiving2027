import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { AdminLogo } from "@/components/admin/AdminShell";
import { useAdminSession } from "@/lib/admin/session";

export const Route = createFileRoute("/admin/connexion")({
  component: Login,
});

function Login() {
  const { session, signIn } = useAdminSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (session.status === "ready") void navigate({ to: "/admin" });
  }, [session.status, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    const message = await signIn(email.trim(), password);
    setPending(false);
    if (message) setError(message);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-emerald-deep px-6 text-cream">
      <form
        onSubmit={(e) => void submit(e)}
        className="w-full max-w-sm rounded-2xl border border-cream/10 bg-emerald-deep/60 p-8 shadow-luxe"
      >
        <AdminLogo />
        <h1 className="mt-8 text-2xl">Connexion</h1>
        {session.status === "unconfigured" && (
          <p className="mt-4 rounded-lg bg-destructive/20 p-3 text-sm">
            Supabase n'est pas configuré : voir docs/SUPABASE.md.
          </p>
        )}
        {session.status === "error" && (
          <p className="mt-4 rounded-lg bg-destructive/20 p-3 text-sm">{session.message}</p>
        )}
        {session.status === "not-admin" && (
          <p className="mt-4 rounded-lg bg-destructive/20 p-3 text-sm">
            Ce compte n'a pas accès à l'administration.
          </p>
        )}
        <label className="mt-6 block text-sm">
          Email
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-cream/20 bg-cream/5 px-3 py-2.5 text-cream outline-none focus:border-gold"
          />
        </label>
        <label className="mt-4 block text-sm">
          Mot de passe
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-cream/20 bg-cream/5 px-3 py-2.5 text-cream outline-none focus:border-gold"
          />
        </label>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-300">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending || session.status === "unconfigured"}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-gold px-5 py-3 font-semibold text-gold-foreground disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} Se connecter
        </button>
      </form>
    </div>
  );
}
