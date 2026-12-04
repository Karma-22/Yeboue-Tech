import "server-only";

import { BlobNotFoundError, get, head, put } from "@vercel/blob";
import { adminStorage } from "@/lib/firebase/admin";

/*
 * Où sont rangées les photos (ARCHITECTURE.md §17) : chez Vercel (Vercel Blob)
 * tant qu'il n'y a pas de carte bancaire pour Firebase, chez Firebase Storage
 * ensuite, et toujours en local sur l'émulateur.
 *
 * Les pages ne connaissent jamais cet endroit : une photo a l'adresse du site,
 * `/api/photo/…`, et c'est le serveur qui va la chercher. Changer d'endroit ne
 * change donc aucune adresse : il suffit de recopier les fichiers sous les mêmes noms.
 */

export type PhotoPlace = "vercel" | "firebase";

/** Vercel Blob dès que l'espace est relié au projet ; sinon Firebase Storage. */
export function photoPlace(): PhotoPlace {
  return process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID ? "vercel" : "firebase";
}

/** L'espace de Vercel est privé : personne ne lit une photo sans passer par le site. */
const ACCESS = "private";
const YEAR_S = 365 * 24 * 60 * 60;

/** Range une photo. Un nom ne sert qu'une fois : il contient un identifiant tiré au hasard. */
export async function savePhoto(path: string, bytes: Buffer, contentType: string): Promise<void> {
  if (photoPlace() === "vercel") {
    await put(path, bytes, { access: ACCESS, addRandomSuffix: false, allowOverwrite: false, contentType, cacheControlMaxAge: YEAR_S });
    return;
  }
  await adminStorage().bucket().file(path).save(bytes, { contentType, resumable: false });
}

/** Relit une photo, ou `null` si elle n'existe pas. */
export async function readPhoto(path: string): Promise<Uint8Array<ArrayBuffer> | null> {
  if (photoPlace() === "vercel") {
    const found = await get(path, { access: ACCESS });
    if (!found || found.statusCode !== 200 || !found.stream) return null;
    return new Uint8Array(await new Response(found.stream).arrayBuffer());
  }
  try {
    const [content] = await adminStorage().bucket().file(path).download();
    return new Uint8Array(content.buffer.slice(content.byteOffset, content.byteOffset + content.byteLength) as ArrayBuffer);
  } catch {
    return null;
  }
}

/**
 * L'endroit répond-il ? Pour Vercel, on demande la fiche d'une photo qui n'existe
 * pas : « introuvable » prouve que l'espace et sa clé marchent, sans rien coûter
 * de ce qui est compté chaque mois.
 */
export async function photosReady(): Promise<boolean> {
  if (photoPlace() === "vercel") {
    try {
      await head("sante/essai.txt");
      return true;
    } catch (error) {
      return error instanceof BlobNotFoundError;
    }
  }
  try {
    await adminStorage().bucket().getFiles({ maxResults: 1, autoPaginate: false });
    return true;
  } catch {
    return false;
  }
}

/** Ce que Vercel donne chaque mois sans carte (vercel.com/docs/vercel-blob/usage-and-pricing). Au-delà, il bloque 30 jours. */
export const VERCEL_FREE = {
  /** 1 Go rangé. */
  bytes: 1_000_000_000,
  /** 2 000 envois par mois, et une photo en fait deux (petite et grande). */
  photosPerMonth: 1_000,
};
