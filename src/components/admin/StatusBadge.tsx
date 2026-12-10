export function StatusBadge({ status }: { status: "draft" | "published" }) {
  return status === "published" ? (
    <span className="rounded-full bg-emerald/15 px-3 py-1 text-xs font-semibold text-emerald">
      Publié
    </span>
  ) : (
    <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
      Brouillon
    </span>
  );
}
