import { Link, useNavigate } from "@tanstack/react-router";
import { ExternalLink, Home, LogOut } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useAdminSession } from "@/lib/admin/session";

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-6">
      <div className="w-full max-w-md rounded-2xl bg-card p-8 text-center shadow-luxe">
        {children}
      </div>
    </div>
  );
}

export function AdminLogo() {
  return (
    <span className="flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center border border-gold font-display text-gold">
        PL
      </span>
      <span className="leading-tight">
        <span className="block font-display text-lg">Prestige Living</span>
        <span className="block text-xs uppercase tracking-widest text-gold">Administration</span>
      </span>
    </span>
  );
}

/** Protects a page: only the agency's admin account gets past this. */
export function AdminShell({ children }: { children: ReactNode }) {
  const { session, signOut } = useAdminSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (session.status === "signed-out") void navigate({ to: "/admin/connexion" });
  }, [session.status, navigate]);

  if (session.status === "loading" || session.status === "signed-out") {
    return (
      <Centered>
        <p className="text-muted-foreground">Chargement…</p>
      </Centered>
    );
  }
  if (session.status === "unconfigured") {
    return (
      <Centered>
        <h1 className="text-2xl">Base de données non configurée</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Renseignez VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY dans le fichier .env, puis
          relancez le site. Voir docs/SUPABASE.md.
        </p>
      </Centered>
    );
  }
  if (session.status === "error") {
    return (
      <Centered>
        <h1 className="text-2xl">Base de données indisponible</h1>
        <p className="mt-3 text-sm text-muted-foreground">{session.message}</p>
        <button
          onClick={() => void signOut()}
          className="mt-6 rounded-full bg-emerald-deep px-5 py-2 text-sm font-semibold text-cream"
        >
          Se déconnecter
        </button>
      </Centered>
    );
  }
  if (session.status === "not-admin") {
    return (
      <Centered>
        <h1 className="text-2xl">Accès refusé</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Le compte {session.email} n'a pas accès à l'administration.
        </p>
        <button
          onClick={() => void signOut()}
          className="mt-6 rounded-full bg-emerald-deep px-5 py-2 text-sm font-semibold text-cream"
        >
          Se déconnecter
        </button>
      </Centered>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <header className="bg-emerald-deep text-cream">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Link to="/admin">
            <AdminLogo />
          </Link>
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              to="/admin"
              className="flex items-center gap-2 rounded-full px-4 py-2 hover:bg-cream/10"
            >
              <Home className="h-4 w-4" /> Biens
            </Link>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-full px-4 py-2 hover:bg-cream/10"
            >
              <ExternalLink className="h-4 w-4" /> Voir le site
            </a>
            <span className="hidden px-2 text-cream/60 md:inline">{session.email}</span>
            <button
              onClick={() => void signOut()}
              className="flex items-center gap-2 rounded-full border border-cream/30 px-4 py-2 hover:bg-cream/10"
            >
              <LogOut className="h-4 w-4" /> Se déconnecter
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  );
}
