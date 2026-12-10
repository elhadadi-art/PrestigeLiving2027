import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { PropertyForm } from "@/components/admin/PropertyForm";
import { ADMIN_LIST_KEY, createProperty } from "@/lib/admin/api";
import { emptyForm } from "@/lib/admin/form";

export const Route = createFileRoute("/admin/biens/nouveau")({
  component: () => (
    <AdminShell>
      <NewProperty />
    </AdminShell>
  ),
});

function NewProperty() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return (
    <>
      <Link
        to="/admin"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Retour aux biens
      </Link>
      <h1 className="mt-4 text-3xl">Nouveau bien</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Enregistrez d'abord les informations : vous pourrez ensuite ajouter les photos, puis publier
        le bien.
      </p>
      <div className="mt-6">
        <PropertyForm
          initial={emptyForm}
          submitLabel="Enregistrer et ajouter les photos"
          onSubmit={async (payload) => {
            try {
              const id = await createProperty(payload);
              await queryClient.invalidateQueries({ queryKey: ADMIN_LIST_KEY });
              toast.success("Bien enregistré en brouillon. Ajoutez maintenant les photos.");
              await navigate({ to: "/admin/biens/$id", params: { id }, hash: "photos" });
            } catch (e) {
              toast.error(e instanceof Error ? e.message : String(e));
            }
          }}
        />
      </div>
    </>
  );
}
