import { afterEach, describe, expect, it, vi } from "vitest";

/* Où vont les photos : chez Vercel dès que l'espace est relié, en privé, sous le nom donné, sans jamais en écraser une. */

const blob = vi.hoisted(() => ({
  put: vi.fn(async () => ({})),
  get: vi.fn(),
  head: vi.fn(),
}));
const storage = vi.hoisted(() => ({ save: vi.fn(async () => undefined) }));

vi.mock("@vercel/blob", async () => {
  class BlobNotFoundError extends Error {
    constructor(message = "") {
      super(message);
    }
  }
  return { ...blob, BlobNotFoundError };
});
vi.mock("@/lib/firebase/admin", () => ({
  adminStorage: () => ({ bucket: () => ({ file: () => ({ save: storage.save }) }) }),
}));

const { photoPlace, photosReady, readPhoto, savePhoto } = await import("./photos");
const { BlobNotFoundError } = await import("@vercel/blob");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("l'endroit des photos", () => {
  it("reste Firebase tant que Vercel n'est pas relié", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
    vi.stubEnv("BLOB_STORE_ID", "");
    expect(photoPlace()).toBe("firebase");
    await savePhoto("establishments/a/item/x-thumb.webp", Buffer.from("x"), "image/webp");
    expect(storage.save).toHaveBeenCalledOnce();
    expect(blob.put).not.toHaveBeenCalled();
  });

  it("passe chez Vercel dès que l'espace est relié : privé, sous ce nom-là, sans rien écraser", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_essai");
    expect(photoPlace()).toBe("vercel");
    await savePhoto("establishments/a/item/x-large.webp", Buffer.from("x"), "image/webp");
    expect(blob.put).toHaveBeenCalledWith("establishments/a/item/x-large.webp", expect.any(Buffer), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: false,
      contentType: "image/webp",
      cacheControlMaxAge: 365 * 24 * 60 * 60,
    });
    expect(storage.save).not.toHaveBeenCalled();
  });

  it("relit une photo de Vercel, ou dit qu'elle n'existe pas", async () => {
    vi.stubEnv("BLOB_STORE_ID", "store_essai");
    blob.get.mockResolvedValueOnce({ statusCode: 200, stream: new Response("abc").body });
    expect(Buffer.from((await readPhoto("p"))!).toString()).toBe("abc");
    blob.get.mockResolvedValueOnce(null);
    expect(await readPhoto("p")).toBeNull();
    expect(blob.get).toHaveBeenCalledWith("p", { access: "private" });
  });

  it("« introuvable » prouve que l'espace répond ; une autre erreur, non", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_essai");
    blob.head.mockRejectedValueOnce(new BlobNotFoundError());
    expect(await photosReady()).toBe(true);
    blob.head.mockRejectedValueOnce(new Error("clé refusée"));
    expect(await photosReady()).toBe(false);
  });
});
