import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Eye, EyeOff, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { PhotoManager } from "@/components/admin/PhotoManager";
import { PropertyForm } from "@/components/admin/PropertyForm";
import { StatusBadge } from "@/components/admin/StatusBadge";
import {
  ADMIN_LIST_KEY,
  deleteProperty,
  getProperty,
  setStatus,
  updateProperty,
} from "@/lib/admin/api";
import { rowToForm } from "@/lib/admin/form";
import type { PhotoRow } from "@/lib/listings";

export const Route = createFileRoute("/admin/biens/$id")({
  component: () => (
    <AdminShell>
      <EditProperty />
    </AdminShell>
  ),
});

function EditProperty() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {
    data: property,
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: ["admin", "property", id],
    queryFn: () => getProperty(id),
  });
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [statusPending, setStatusPending] = useState(false);

  useEffect(() => {
    if (property) setPhotos(property.photos);
  }, [property]);

  useEffect(() => {
    if (property && window.location.hash === "#photos") {
      document.getElementById("photos")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [property]);

  if (isPending) return <p className="py-20 text-center text-muted-foreground">Chargement…</p>;
  if (error)
    return (
      <p className="py-20 text-center text-destructive">
        {error instanceof Error ? error.message : String(error)}
      </p>
    );
  if (!property)
    return (
      <div className="py-20 text-center">
        <p>Ce bien n'existe pas ou a été supprimé.</p>
        <Link to="/admin" className="mt-4 inline-block text-emerald underline">
          Retour aux biens
        </Link>
      </div>
    );

  const published = property.status === "published";
  const refreshAll = async () => {
    await Promise.all([refetch(), queryClient.invalidateQueries({ queryKey: ADMIN_LIST_KEY })]);
  };

  const toggleStatus = async () => {
    if (!published && photos.length === 0) {
      toast.error("Ajoutez au moins une photo avant de publier ce bien.");
      document.getElementById("photos")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setStatusPending(true);
    try {
      await setStatus(property.id, published ? "draft" : "published");
      toast.success(published ? "Bien retiré du site." : "Bien publié sur le site.");
      await refreshAll();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setStatusPending(false);
    }
  };

  return (
    <>
      <Link
        to="/admin"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Retour aux biens
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl">{property.title}</h1>
            <StatusBadge status={property.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {published
              ? "Visible sur le site."
              : "Brouillon : invisible sur le site tant qu'il n'est pas publié."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {published && (
            <a
              href={`/biens/${property.slug}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-full border px-4 py-2 text-sm hover:border-gold"
            >
              <ExternalLink className="h-4 w-4" /> Voir sur le site
            </a>
          )}
          <button
            type="button"
            onClick={() => void toggleStatus()}
            disabled={statusPending}
            className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-60 ${published ? "border" : "bg-gradient-gold text-gold-foreground"}`}
          >
            {published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {published ? "Retirer du site" : "Publier sur le site"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="flex items-center gap-2 rounded-full border border-destructive/40 px-4 py-2 text-sm text-destructive"
          >
            <Trash2 className="h-4 w-4" /> Supprimer
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6">
        <div id="photos" className="scroll-mt-6">
          <PhotoManager propertyId={property.id} photos={photos} onPhotosChange={setPhotos} />
        </div>
        <PropertyForm
          key={property.updated_at}
          initial={rowToForm(property)}
          submitLabel="Enregistrer les modifications"
          onSubmit={async (payload) => {
            try {
              await updateProperty(property.id, payload);
              toast.success("Modifications enregistrées.");
              await refreshAll();
            } catch (e) {
              toast.error(e instanceof Error ? e.message : String(e));
            }
          }}
        />
      </div>

      <ConfirmDelete
        open={confirmOpen}
        title={`Supprimer « ${property.title} » ?`}
        description="Le bien et toutes ses photos seront supprimés définitivement."
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          void (async () => {
            try {
              await deleteProperty({ ...property, photos });
              await queryClient.invalidateQueries({ queryKey: ADMIN_LIST_KEY });
              toast.success("Bien supprimé.");
              await navigate({ to: "/admin" });
            } catch (e) {
              toast.error(e instanceof Error ? e.message : String(e));
            }
          })();
        }}
      />
    </>
  );
}
