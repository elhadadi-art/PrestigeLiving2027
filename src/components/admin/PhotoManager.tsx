import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RotateCcw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { accessToken, addPhoto, deletePhoto, reorderPhotos } from "@/lib/admin/api";
import { PhotoError } from "@/lib/admin/image";
import { createPhotoProcessor, type UploadFile } from "@/lib/admin/photo-processor";
import {
  describeUploadError,
  isRetryableUploadError,
  uploadResumable,
  waitForOnline,
} from "@/lib/admin/tus-upload";
import { UploadQueue, type UploadJob } from "@/lib/admin/upload-queue";
import { sortPhotos, type PhotoRow } from "@/lib/listings";
import {
  PHOTO_BUCKET,
  photoUrl,
  resumableUploadEndpoint,
  supabasePublishableKey,
} from "@/lib/supabase";

const uploadToSupabase: UploadFile = (file, objectName, contentType, onProgress) =>
  uploadResumable({
    endpoint: resumableUploadEndpoint(),
    file,
    bucket: PHOTO_BUCKET,
    objectName,
    contentType,
    getToken: accessToken,
    apiKey: supabasePublishableKey,
    onProgress,
  });

const STATUS_LABEL: Record<UploadJob["status"], string> = {
  queued: "En attente",
  compressing: "Compression…",
  uploading: "Envoi…",
  saving: "Enregistrement…",
  done: "Terminé",
  error: "Échec",
};

export function PhotoManager({
  propertyId,
  photos,
  onPhotosChange,
  uploadFile = uploadToSupabase,
}: {
  propertyId: string;
  photos: PhotoRow[];
  onPhotosChange: (update: (prev: PhotoRow[]) => PhotoRow[]) => void;
  /** Injectable for tests; defaults to Supabase Storage. */
  uploadFile?: UploadFile;
}) {
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<PhotoRow | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previews = useRef(new Map<string, string>());

  const queue = useMemo(
    () =>
      new UploadQueue({
        concurrency: 3,
        onChange: setJobs,
        describeError: (e) => (e instanceof PhotoError ? e.message : describeUploadError(e)),
        isRetryable: isRetryableUploadError,
        waitUntilReady: waitForOnline,
        process: createPhotoProcessor({
          propertyId,
          uploadFile,
          savePhoto: addPhoto,
          onSaved: (row) => onPhotosChange((prev) => sortPhotos([...prev, row])),
        }),
      }),
    // The queue lives as long as this property page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [propertyId],
  );

  const busy = jobs.some((j) => j.status !== "done" && j.status !== "error");

  // Once the batch is over, finished jobs leave the list (their photos are in the gallery).
  // They stay counted while the batch runs, so the "x / y" counter stays truthful.
  useEffect(() => {
    const done = jobs.filter((j) => j.status === "done");
    if (busy || done.length === 0) return;
    const t = setTimeout(() => {
      for (const j of done) {
        const url = previews.current.get(j.id);
        if (url) URL.revokeObjectURL(url);
        previews.current.delete(j.id);
      }
      queue.clearDone();
    }, 1500);
    return () => clearTimeout(t);
  }, [jobs, busy, queue]);

  // Warn before leaving the page while photos are still being sent.
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  // Back online: photos that failed because of the network restart by themselves.
  useEffect(() => {
    const resume = () => queue.retryRetryable();
    window.addEventListener("online", resume);
    return () => window.removeEventListener("online", resume);
  }, [queue]);

  useEffect(() => {
    const map = previews.current;
    return () => {
      for (const url of map.values()) URL.revokeObjectURL(url);
    };
  }, []);

  const addFiles = useCallback(
    (list: FileList | File[]) => {
      const files = [...list].filter((f) => !f.type || f.type.startsWith("image/"));
      const skipped = list.length - files.length;
      if (skipped > 0)
        toast.warning(`${skipped} fichier(s) ignoré(s) : ce ne sont pas des images.`);
      if (files.length === 0) return;
      const maxPos = Math.max(
        -1,
        ...photos.map((p) => p.position),
        ...queue.snapshot.map((j) => j.position),
      );
      for (const job of queue.add(files, maxPos + 1)) {
        previews.current.set(job.id, URL.createObjectURL(job.file));
      }
    },
    [photos, queue],
  );

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
  };

  const saveOrder = async (ordered: PhotoRow[]) => {
    const normalized = ordered.map((p, position) => ({ ...p, position }));
    onPhotosChange(() => normalized);
    try {
      await reorderPhotos(normalized.map((p) => p.id));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= photos.length || from === to) return;
    const next = [...photos];
    const [item] = next.splice(from, 1);
    if (item) next.splice(to, 0, item);
    void saveOrder(next);
  };

  const confirmDelete = async () => {
    const photo = toDelete;
    setToDelete(null);
    if (!photo) return;
    try {
      await deletePhoto(photo);
      onPhotosChange((prev) => prev.filter((p) => p.id !== photo.id));
      toast.success("Photo supprimée.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
  };

  const active = jobs.filter((j) => j.status !== "done");
  const failed = jobs.filter((j) => j.status === "error").length;
  const overall = jobs.length ? jobs.reduce((s, j) => s + j.progress, 0) / jobs.length : 0;
  const finished = jobs.filter((j) => j.status === "done").length;

  return (
    <section className="rounded-2xl bg-card p-6 shadow-luxe">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl">Photos</h2>
        <p className="text-sm text-muted-foreground">
          {photos.length} photo(s) · la première est la photo principale
        </p>
      </div>

      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDragOver(true);
          }
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`mt-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${dragOver ? "border-gold bg-gold/10" : "border-border"}`}
      >
        <ImagePlus className="h-10 w-10 text-gold" />
        <p className="mt-3 font-semibold">Glissez vos photos ici</p>
        <p className="text-sm text-muted-foreground">
          ou{" "}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="font-semibold text-emerald underline"
          >
            choisissez-les sur votre appareil
          </button>
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Autant de photos que vous voulez · JPEG, PNG, WebP · compressées automatiquement
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          data-testid="photo-input"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {jobs.length > 0 && (
        <div className="mt-5 rounded-xl border bg-background p-4" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold" data-testid="upload-summary">
              {busy
                ? `Envoi en cours : ${finished} / ${jobs.length} photo(s)`
                : failed > 0
                  ? `${failed} photo(s) en échec`
                  : "Envoi terminé"}
            </span>
            {failed > 0 && (
              <button
                type="button"
                onClick={() => queue.retryAllFailed()}
                className="flex items-center gap-1 font-semibold text-emerald"
              >
                <RotateCcw className="h-4 w-4" /> Tout réessayer
              </button>
            )}
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-gradient-gold transition-[width]"
              style={{ width: `${Math.round(overall * 100)}%` }}
            />
          </div>
          {busy && (
            <p className="mt-2 text-xs text-muted-foreground">
              Gardez cette page ouverte jusqu'à la fin de l'envoi.
            </p>
          )}
        </div>
      )}

      <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p, i) => (
          <li
            key={p.id}
            draggable
            onDragStart={() => setDragIndex(i)}
            onDragOver={(e) => {
              if (dragIndex !== null) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex !== null) move(dragIndex, i);
              setDragIndex(null);
            }}
            onDragEnd={() => setDragIndex(null)}
            className={`group relative overflow-hidden rounded-xl border bg-muted ${dragIndex === i ? "opacity-50" : ""} ${i === 0 ? "ring-2 ring-gold" : ""}`}
          >
            <img
              src={photoUrl(p.thumb_path)}
              alt={`Photo ${i + 1}`}
              className="aspect-[4/3] w-full cursor-grab object-cover"
            />
            {i === 0 && (
              <span className="absolute left-2 top-2 rounded-full bg-gold px-2 py-0.5 text-xs font-semibold text-gold-foreground">
                Photo principale
              </span>
            )}
            <div className="flex items-center justify-between gap-1 bg-card p-1.5">
              <div className="flex">
                <PhotoAction
                  label="Déplacer à gauche"
                  onClick={() => move(i, i - 1)}
                  disabled={i === 0}
                >
                  <ArrowLeft className="h-4 w-4" />
                </PhotoAction>
                <PhotoAction
                  label="Déplacer à droite"
                  onClick={() => move(i, i + 1)}
                  disabled={i === photos.length - 1}
                >
                  <ArrowRight className="h-4 w-4" />
                </PhotoAction>
                <PhotoAction
                  label="Définir comme photo principale"
                  onClick={() => move(i, 0)}
                  disabled={i === 0}
                >
                  <Star className="h-4 w-4" />
                </PhotoAction>
              </div>
              <PhotoAction label="Supprimer la photo" onClick={() => setToDelete(p)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </PhotoAction>
            </div>
          </li>
        ))}

        {active.map((j) => (
          <li
            key={j.id}
            className="relative overflow-hidden rounded-xl border bg-muted"
            data-testid="upload-job"
          >
            <img
              src={previews.current.get(j.id)}
              alt=""
              className={`aspect-[4/3] w-full object-cover ${j.status === "error" ? "opacity-40" : "opacity-70"}`}
            />
            <div className="space-y-1.5 bg-card p-2">
              <p className="flex items-center gap-1.5 truncate text-xs font-medium" title={j.name}>
                {j.status === "error" ? (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-destructive" />
                ) : j.status === "done" ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald" />
                ) : (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-gold" />
                )}
                <span className="truncate">{STATUS_LABEL[j.status]}</span>
              </p>
              {j.status === "error" ? (
                <>
                  <p className="text-xs text-destructive">{j.error}</p>
                  <div className="flex gap-3 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => queue.retry(j.id)}
                      className="text-emerald"
                    >
                      Réessayer
                    </button>
                    <button
                      type="button"
                      onClick={() => queue.dismiss(j.id)}
                      className="flex items-center gap-0.5 text-muted-foreground"
                    >
                      <X className="h-3 w-3" /> Retirer
                    </button>
                  </div>
                </>
              ) : (
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-gold transition-[width]"
                    style={{ width: `${Math.round(j.progress * 100)}%` }}
                  />
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>

      <ConfirmDelete
        open={toDelete !== null}
        title="Supprimer cette photo ?"
        description="La photo sera supprimée définitivement du site."
        onCancel={() => setToDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  );
}

function PhotoAction({
  label,
  onClick,
  disabled = false,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="rounded-md p-1.5 hover:bg-muted disabled:opacity-30"
    >
      {children}
    </button>
  );
}
