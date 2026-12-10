import { describe, expect, it, vi } from "vitest";
import { createPhotoProcessor } from "@/lib/admin/photo-processor";
import { UploadQueue, type UploadJob } from "@/lib/admin/upload-queue";
import type { CompressedPhoto } from "@/lib/admin/image";
import type { PhotoRow } from "@/lib/listings";

const file = (name: string) => new File(["x"], name, { type: "image/jpeg" });
const until = async (check: () => boolean) => {
  for (let i = 0; i < 200 && !check(); i++) await new Promise((r) => setTimeout(r, 5));
  expect(check()).toBe(true);
};

describe("UploadQueue", () => {
  it("runs at most 3 jobs at a time and finishes all 15", async () => {
    let running = 0;
    let peak = 0;
    let jobs: UploadJob[] = [];
    const queue = new UploadQueue({
      concurrency: 3,
      onChange: (j) => (jobs = j),
      process: async () => {
        running++;
        peak = Math.max(peak, running);
        await new Promise((r) => setTimeout(r, 10));
        running--;
      },
    });
    queue.add(
      Array.from({ length: 15 }, (_, i) => file(`p${i}.jpg`)),
      0,
    );
    await until(() => jobs.every((j) => j.status === "done"));
    expect(peak).toBe(3);
    expect(jobs.map((j) => j.position)).toEqual([...Array(15).keys()]);
  });

  it("keeps other photos going when one fails, and retries it", async () => {
    let jobs: UploadJob[] = [];
    let failOnce = true;
    const queue = new UploadQueue({
      onChange: (j) => (jobs = j),
      describeError: (e) => (e instanceof Error ? e.message : "?"),
      process: async (job) => {
        if (job.name === "bad.jpg" && failOnce) {
          failOnce = false;
          throw new Error("Connexion interrompue");
        }
      },
    });
    queue.add([file("a.jpg"), file("bad.jpg"), file("c.jpg")], 0);
    await until(() => !queue.busy);
    expect(jobs.map((j) => j.status)).toEqual(["done", "error", "done"]);
    expect(jobs[1]?.error).toBe("Connexion interrompue");

    queue.retryAllFailed();
    await until(() => jobs.every((j) => j.status === "done"));
  });
});

describe("photo processor", () => {
  const compressed: CompressedPhoto = {
    large: new Blob(["L"]),
    thumb: new Blob(["T"]),
    width: 2400,
    height: 1600,
    ext: "webp",
  };

  it("resumes at the failed step without re-sending finished files", async () => {
    const compress = vi.fn(async () => compressed);
    const sent: string[] = [];
    let thumbFailures = 1;
    const uploadFile = vi.fn(async (_b: Blob, name: string) => {
      if (name.endsWith("-thumb.webp") && thumbFailures-- > 0) throw new Error("réseau");
      sent.push(name);
    });
    const saved: PhotoRow[] = [];
    const process = createPhotoProcessor({
      propertyId: "prop-1",
      uploadFile,
      compress,
      randomId: () => "uuid-1",
      savePhoto: async (p) => ({ ...p, id: "photo-1" }),
      onSaved: (row) => saved.push(row),
    });

    let jobs: UploadJob[] = [];
    const queue = new UploadQueue({ onChange: (j) => (jobs = j), process });
    queue.add([file("villa.jpg")], 4);
    await until(() => !queue.busy);
    expect(jobs[0]?.status).toBe("error");

    queue.retryAllFailed();
    await until(() => jobs[0]?.status === "done");

    expect(compress).toHaveBeenCalledTimes(1);
    expect(sent).toEqual(["prop-1/uuid-1.webp", "prop-1/uuid-1-thumb.webp"]);
    expect(saved).toEqual([
      {
        id: "photo-1",
        property_id: "prop-1",
        path: "prop-1/uuid-1.webp",
        thumb_path: "prop-1/uuid-1-thumb.webp",
        width: 2400,
        height: 1600,
        position: 4,
      },
    ]);
  });
});
