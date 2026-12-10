/**
 * Upload queue for photos: a fixed number of jobs run at once, the rest wait.
 * Each job remembers which steps already succeeded, so "Réessayer" resumes from the
 * failed step instead of starting over. Framework-agnostic so it can be tested alone.
 */

export type JobStatus = "queued" | "compressing" | "uploading" | "saving" | "done" | "error";

export interface UploadJob {
  id: string;
  file: File;
  name: string;
  /** Final position in the gallery, fixed when the photo is selected. */
  position: number;
  status: JobStatus;
  /** True when the failure was network-related and can be retried automatically. */
  retryable: boolean;
  /** 0 to 1 */
  progress: number;
  error: string | null;
  /** Free-form memory for the processor (compressed blobs, uploaded paths…). */
  state: Record<string, unknown>;
}

export type JobProcessor = (
  job: UploadJob,
  update: (patch: Partial<Pick<UploadJob, "status" | "progress">>) => void,
) => Promise<void>;

export interface QueueOptions {
  concurrency?: number;
  process: JobProcessor;
  onChange: (jobs: UploadJob[]) => void;
  /** Turns any thrown error into a message for the user. */
  describeError?: (error: unknown) => string;
  /** Network-type errors, retried by retryRetryable() when the connection comes back. */
  isRetryable?: (error: unknown) => boolean;
  /** Awaited before each job starts (e.g. wait until the browser is back online). */
  waitUntilReady?: () => Promise<void>;
}

let counter = 0;
const nextId = () => `job-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export class UploadQueue {
  private jobs: UploadJob[] = [];
  private running = 0;
  private readonly concurrency: number;

  constructor(private readonly opts: QueueOptions) {
    this.concurrency = Math.max(1, opts.concurrency ?? 3);
  }

  get snapshot(): UploadJob[] {
    return this.jobs;
  }

  /** True while at least one photo is waiting or being sent. */
  get busy(): boolean {
    return this.jobs.some((j) => j.status !== "done" && j.status !== "error");
  }

  add(files: File[], firstPosition: number): UploadJob[] {
    const added = files.map<UploadJob>((file, i) => ({
      id: nextId(),
      file,
      name: file.name,
      position: firstPosition + i,
      status: "queued",
      retryable: false,
      progress: 0,
      error: null,
      state: {},
    }));
    this.jobs = [...this.jobs, ...added];
    this.emit();
    this.pump();
    return added;
  }

  retry(id: string): void {
    this.patch(id, { status: "queued", error: null });
    this.pump();
  }

  /** Re-queues jobs that failed for network reasons only. */
  retryRetryable(): void {
    if (!this.jobs.some((j) => j.status === "error" && j.retryable)) return;
    this.jobs = this.jobs.map((j) =>
      j.status === "error" && j.retryable ? { ...j, status: "queued" as const, error: null } : j,
    );
    this.emit();
    this.pump();
  }

  retryAllFailed(): void {
    this.jobs = this.jobs.map((j) =>
      j.status === "error" ? { ...j, status: "queued" as const, error: null } : j,
    );
    this.emit();
    this.pump();
  }

  /** Removes a finished or failed job from the list. Running jobs are kept. */
  dismiss(id: string): void {
    this.jobs = this.jobs.filter(
      (j) => j.id !== id || (j.status !== "done" && j.status !== "error" && j.status !== "queued"),
    );
    this.emit();
  }

  clearDone(): void {
    this.jobs = this.jobs.filter((j) => j.status !== "done");
    this.emit();
  }

  private patch(id: string, patch: Partial<UploadJob>): void {
    this.jobs = this.jobs.map((j) => (j.id === id ? { ...j, ...patch } : j));
    this.emit();
  }

  private emit(): void {
    this.opts.onChange(this.jobs);
  }

  private pump(): void {
    while (this.running < this.concurrency) {
      const next = this.jobs.find((j) => j.status === "queued");
      if (!next) return;
      this.running++;
      this.patch(next.id, { status: "compressing" });
      void this.run(next.id);
    }
  }

  private async run(id: string): Promise<void> {
    const job = this.jobs.find((j) => j.id === id);
    try {
      if (!job) return;
      await this.opts.waitUntilReady?.();
      await this.opts.process(job, (patch) => this.patch(id, patch));
      this.patch(id, { status: "done", progress: 1 });
    } catch (error) {
      const message = this.opts.describeError?.(error) ?? String(error);
      const retryable = this.opts.isRetryable?.(error) ?? false;
      this.patch(id, { status: "error", error: message, retryable });
    } finally {
      this.running--;
      this.pump();
    }
  }
}
