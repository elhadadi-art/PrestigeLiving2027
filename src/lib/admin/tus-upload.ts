import * as tus from "tus-js-client";

export interface ResumableUploadOptions {
  endpoint: string;
  file: Blob;
  bucket: string;
  objectName: string;
  contentType: string;
  /** Called before every request, so a refreshed session token is always used. */
  getToken: () => Promise<string>;
  apiKey: string;
  onProgress?: (fraction: number) => void;
  /** Delays between automatic retries after a network error (ms). */
  retryDelays?: number[];
}

/** Resolves immediately when online, otherwise when the browser reconnects. */
export function waitForOnline(): Promise<void> {
  if (typeof navigator === "undefined" || navigator.onLine !== false) return Promise.resolve();
  return new Promise((resolve) =>
    window.addEventListener("online", () => resolve(), { once: true }),
  );
}

// ~2.5 minutes of patience on a flaky connection, on top of waiting for "online".
const DEFAULT_RETRY_DELAYS = [0, 1000, 3000, 5000, 10000, 15000, 20000, 30000, 30000, 30000];

export class UploadHttpError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
  }
}

/**
 * Sends one file with the TUS resumable protocol (supported by Supabase Storage).
 * If the connection drops, tus-js-client retries and resumes from the last byte the
 * server confirmed instead of starting again.
 */
export function uploadResumable(opts: ResumableUploadOptions): Promise<void> {
  return new Promise((resolve, reject) => {
    const upload = new tus.Upload(opts.file, {
      endpoint: opts.endpoint,
      retryDelays: opts.retryDelays ?? DEFAULT_RETRY_DELAYS,
      // tus-js-client gives up at once while the browser reports being offline. Retry
      // network and server errors anyway: onBeforeRequest waits for the connection.
      onShouldRetry: (err) => {
        const status = err.originalResponse?.getStatus() ?? 0;
        return status === 0 || status >= 500 || status === 409 || status === 423 || status === 429;
      },
      // Supabase requires 6 MB chunks for resumable uploads.
      chunkSize: 6 * 1024 * 1024,
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      headers: { apikey: opts.apiKey, "x-upsert": "false" },
      metadata: {
        bucketName: opts.bucket,
        objectName: opts.objectName,
        contentType: opts.contentType,
        cacheControl: "31536000",
      },
      onBeforeRequest: async (req) => {
        await waitForOnline();
        req.setHeader("authorization", `Bearer ${await opts.getToken()}`);
      },
      onProgress: (sent, total) => opts.onProgress?.(total > 0 ? sent / total : 0),
      onSuccess: () => resolve(),
      onError: (err) => {
        const status =
          err instanceof tus.DetailedError ? (err.originalResponse?.getStatus() ?? null) : null;
        reject(new UploadHttpError(err.message, status));
      },
    });
    upload.start();
  });
}

/** Network-type failures are worth retrying automatically when the connection returns. */
export function isRetryableUploadError(error: unknown): boolean {
  return (
    error instanceof UploadHttpError &&
    (error.status === null || error.status === 0 || error.status >= 500 || error.status === 429)
  );
}

/** Plain-French message for the person uploading. */
export function describeUploadError(error: unknown): string {
  if (error instanceof UploadHttpError) {
    if (error.status === 401 || error.status === 403) {
      return "Session expirée ou droits insuffisants. Reconnectez-vous puis réessayez.";
    }
    if (error.status === 413) return "Fichier trop lourd pour le stockage.";
    if (error.status === 409) return "Ce fichier existe déjà. Réessayez.";
    if (error.status === null || error.status === 0 || error.status >= 500) {
      return "Connexion interrompue. Vérifiez votre réseau puis réessayez.";
    }
    return `Envoi refusé (erreur ${error.status}).`;
  }
  if (error instanceof Error) return error.message;
  return "Erreur inconnue pendant l'envoi.";
}
