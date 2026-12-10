/**
 * Browser-side photo compression. A 12 MB phone photo becomes a ~0.5–1.5 MB WebP
 * (2400 px max) plus a ~60 KB thumbnail (720 px) for cards, before any upload.
 */

export const LARGE_MAX = 2400;
export const THUMB_MAX = 720;
/** Raw files above this size are refused (no real photo needs more). */
export const MAX_INPUT_BYTES = 60 * 1024 * 1024;

export interface CompressedPhoto {
  large: Blob;
  thumb: Blob;
  width: number;
  height: number;
  /** "webp" normally, "jpeg" on browsers that cannot encode WebP. */
  ext: "webp" | "jpeg";
}

export class PhotoError extends Error {}

/** Size of the image once its longest side is limited to `max` (never upscales). */
export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

type Source = { image: CanvasImageSource; width: number; height: number; close: () => void };

async function decode(file: Blob): Promise<Source> {
  if (typeof createImageBitmap === "function") {
    try {
      // "from-image" applies the EXIF orientation of phone photos.
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { image: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      // fall through to <img>, which some browsers decode more formats with
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return {
      image: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new PhotoError(
      "Format non pris en charge par ce navigateur (photo HEIC ?). Exportez-la en JPEG puis réessayez.",
    );
  }
}

function encode(
  src: Source,
  max: number,
  type: "image/webp" | "image/jpeg",
  quality: number,
): Promise<Blob> {
  const { width, height } = fitWithin(src.width, src.height, max);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new PhotoError("Compression impossible sur ce navigateur."));
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src.image, 0, 0, width, height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new PhotoError("Compression impossible."))),
      type,
      quality,
    ),
  );
}

export async function compressPhoto(file: File): Promise<CompressedPhoto> {
  if (file.size > MAX_INPUT_BYTES) {
    throw new PhotoError("Photo trop lourde (plus de 60 Mo).");
  }
  if (file.type && !file.type.startsWith("image/")) {
    throw new PhotoError("Ce fichier n'est pas une image.");
  }
  const src = await decode(file);
  try {
    let large = await encode(src, LARGE_MAX, "image/webp", 0.82);
    let ext: CompressedPhoto["ext"] = "webp";
    // Browsers without a WebP encoder silently return PNG: use JPEG instead.
    if (large.type !== "image/webp") {
      large = await encode(src, LARGE_MAX, "image/jpeg", 0.85);
      ext = "jpeg";
    }
    const thumb = await encode(src, THUMB_MAX, ext === "webp" ? "image/webp" : "image/jpeg", 0.78);
    const { width, height } = fitWithin(src.width, src.height, LARGE_MAX);
    return { large, thumb, width, height, ext };
  } finally {
    src.close();
  }
}
