import { compressPhoto, type CompressedPhoto } from "@/lib/admin/image";
import type { JobProcessor } from "@/lib/admin/upload-queue";
import type { PhotoRow } from "@/lib/listings";

export type UploadFile = (
  file: Blob,
  objectName: string,
  contentType: string,
  onProgress: (fraction: number) => void,
) => Promise<void>;

interface Deps {
  propertyId: string;
  uploadFile: UploadFile;
  savePhoto: (photo: Omit<PhotoRow, "id">) => Promise<PhotoRow>;
  onSaved: (photo: PhotoRow) => void;
  compress?: (file: File) => Promise<CompressedPhoto>;
  randomId?: () => string;
}

interface JobMemory {
  key?: string;
  compressed?: CompressedPhoto;
  largeDone?: boolean;
  thumbDone?: boolean;
  saved?: boolean;
}

/**
 * One photo = compress, send the large version, send the thumbnail, then record it.
 * Steps that already succeeded are skipped when the job is retried.
 */
export function createPhotoProcessor(deps: Deps): JobProcessor {
  const compress = deps.compress ?? compressPhoto;
  const randomId = deps.randomId ?? (() => crypto.randomUUID());

  return async (job, update) => {
    const mem = job.state as JobMemory;
    mem.key ??= randomId();

    if (!mem.compressed) {
      update({ status: "compressing", progress: 0.02 });
      mem.compressed = await compress(job.file);
    }
    const c = mem.compressed;
    const type = c.ext === "webp" ? "image/webp" : "image/jpeg";
    const path = `${deps.propertyId}/${mem.key}.${c.ext}`;
    const thumbPath = `${deps.propertyId}/${mem.key}-thumb.${c.ext}`;

    if (!mem.largeDone) {
      update({ status: "uploading", progress: 0.1 });
      await deps.uploadFile(c.large, path, type, (f) =>
        update({ status: "uploading", progress: 0.1 + f * 0.75 }),
      );
      mem.largeDone = true;
    }
    if (!mem.thumbDone) {
      update({ status: "uploading", progress: 0.86 });
      await deps.uploadFile(c.thumb, thumbPath, type, (f) =>
        update({ status: "uploading", progress: 0.86 + f * 0.09 }),
      );
      mem.thumbDone = true;
    }
    if (!mem.saved) {
      update({ status: "saving", progress: 0.97 });
      const row = await deps.savePhoto({
        property_id: deps.propertyId,
        path,
        thumb_path: thumbPath,
        width: c.width,
        height: c.height,
        position: job.position,
      });
      mem.saved = true;
      // Free the compressed copies once the photo is safely stored.
      delete mem.compressed;
      deps.onSaved(row);
    }
  };
}
