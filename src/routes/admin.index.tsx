import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, ImageOff, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { StatusBadge } from "@/components/admin/StatusBadge";
import {
  ADMIN_LIST_KEY,
  deleteProperty,
  listProperties,
  setFeatured,
  setStatus,
  type AdminProperty,
} from "@/lib/admin/api";
import { formatPrice, isSaleStatus, PROPERTY_TYPES, SALE_STATUS_LABEL } from "@/lib/properties";
import { photoUrl } from "@/lib/supabase";

export const Route = createFileRoute("/admin/")({
  component: () => (
    <AdminShell>
      <PropertyList />
    </AdminShell>
  ),
});

function PropertyList() {
  const queryClient = useQueryClient();
  const { data, isPending, error } = useQuery({
    queryKey: ADMIN_LIST_KEY,
    queryFn: listProperties,
  });
  const [search, setSearch] = useState("");
  const [status, setStatusFilter] = useState("");
  const [type, setType] = useState("");
  const [toDelete, setToDelete] = useState<AdminProperty | null>(null);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter(
      (p) =>
        (!q || `${p.title} ${p.zone} ${p.location}`.toLowerCase().includes(q)) &&
        (!status || p.status === status) &&
        (!type || p.type === type),
    );
  }, [data, search, status, type]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ADMIN_LIST_KEY });

  const run = async (action: () => Promise<void>, success: string) => {
    try {
      await action();
      toast.success(success);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      await refresh();
    }
  };

  const togglePublish = (p: AdminProperty) => {
    if (p.status === "draft" && p.photos.length === 0) {
      toast.error("Ajoutez au moins une photo avant de publier ce bien.");
      return;
    }
    const next = p.status === "published" ? "draft" : "published";
    void run(
      () => setStatus(p.id, next),
      next === "published" ? "Bien publié sur le site." : "Bien retiré du site.",
    );
  };

  const published = (data ?? []).filter((p) => p.status === "published").length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">Nos biens</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data ? `${data.length} bien(s) · ${published} publié(s) sur le site` : " "}
          </p>
        </div>
        <Link
          to="/admin/biens/nouveau"
          className="flex items-center gap-2 rounded-full bg-gradient-gold px-5 py-2.5 font-semibold text-gold-foreground"
        >
          <Plus className="h-4 w-4" /> Nouveau bien
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <label className="flex min-w-64 flex-1 items-center gap-2 rounded-full border bg-card px-4 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <span className="sr-only">Rechercher</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un titre, un quartier…"
            className="w-full bg-transparent text-sm outline-none"
          />
        </label>
        <select
          aria-label="Statut"
          value={status}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-full border bg-card px-4 py-2 text-sm"
        >
          <option value="">Tous les statuts</option>
          <option value="published">Publiés</option>
          <option value="draft">Brouillons</option>
        </select>
        <select
          aria-label="Type"
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-full border bg-card px-4 py-2 text-sm"
        >
          <option value="">Tous les types</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl bg-card shadow-luxe">
        {isPending && <p className="p-8 text-center text-muted-foreground">Chargement…</p>}
        {error && (
          <p className="p-8 text-center text-destructive">
            {error instanceof Error ? error.message : String(error)}
          </p>
        )}
        {data && rows.length === 0 && (
          <div className="p-12 text-center">
            <p className="text-muted-foreground">
              {data.length === 0 ? "Aucun bien pour le moment." : "Aucun bien ne correspond."}
            </p>
            {data.length === 0 && (
              <Link
                to="/admin/biens/nouveau"
                className="mt-4 inline-flex items-center gap-2 font-semibold text-emerald underline"
              >
                <Plus className="h-4 w-4" /> Ajouter votre premier bien
              </Link>
            )}
          </div>
        )}
        <ul className="divide-y">
          {rows.map((p) => {
            const cover = p.photos[0];
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-4 p-4">
                <Link
                  to="/admin/biens/$id"
                  params={{ id: p.id }}
                  className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-muted"
                >
                  {cover ? (
                    <img
                      src={photoUrl(cover.thumb_path)}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-muted-foreground">
                      <ImageOff className="h-5 w-5" />
                    </span>
                  )}
                </Link>
                <div className="min-w-48 flex-1">
                  <Link
                    to="/admin/biens/$id"
                    params={{ id: p.id }}
                    className="font-semibold hover:underline"
                  >
                    {p.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {p.type} · {p.transaction === "vente" ? "Vente" : "Location"} · {p.zone} ·{" "}
                    {p.photos.length} photo(s)
                  </p>
                </div>
                <p className="w-40 text-sm font-semibold">
                  {formatPrice({
                    priceMad: Number(p.price_mad),
                    transaction: p.transaction === "location" ? "location" : "vente",
                  })}
                </p>
                <StatusBadge status={p.status} />
                {isSaleStatus(p.sale_status) && p.sale_status !== "available" && (
                  <span className="rounded-full bg-gold/20 px-3 py-1 text-xs font-semibold text-gold-foreground">
                    {SALE_STATUS_LABEL[p.sale_status]}
                  </span>
                )}
                <div className="flex items-center gap-1">
                  <IconButton
                    label={p.is_featured ? "Retirer des coups de cœur" : "Mettre en coup de cœur"}
                    onClick={() =>
                      void run(
                        () => setFeatured(p.id, !p.is_featured),
                        p.is_featured ? "Retiré des coups de cœur." : "Ajouté aux coups de cœur.",
                      )
                    }
                  >
                    <Star className={p.is_featured ? "h-4 w-4 fill-gold text-gold" : "h-4 w-4"} />
                  </IconButton>
                  <IconButton
                    label={p.status === "published" ? "Retirer du site" : "Publier"}
                    onClick={() => togglePublish(p)}
                  >
                    {p.status === "published" ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </IconButton>
                  <Link
                    to="/admin/biens/$id"
                    params={{ id: p.id }}
                    aria-label="Modifier"
                    title="Modifier"
                    className="rounded-full p-2 hover:bg-muted"
                  >
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <IconButton label="Supprimer" onClick={() => setToDelete(p)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <ConfirmDelete
        open={toDelete !== null}
        title={`Supprimer « ${toDelete?.title ?? ""} » ?`}
        description="Le bien et toutes ses photos seront supprimés définitivement."
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          const p = toDelete;
          setToDelete(null);
          if (p) void run(() => deleteProperty(p), "Bien supprimé.");
        }}
      />
    </>
  );
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="rounded-full p-2 hover:bg-muted"
    >
      {children}
    </button>
  );
}
