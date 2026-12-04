import { readPhoto } from "@/lib/storage/photos";

/*
 * Sert une photo, où qu'elle soit rangée (src/lib/storage/photos.ts). Chaque fichier a un nom unique et ne
 * change jamais : le navigateur et les relais peuvent le garder un an.
 */

const PATH = /^establishments\/[A-Za-z0-9_-]+\/(item|logo|cover)\/[a-f0-9-]+-(thumb|large)\.(webp|jpg)$/;

export async function GET(_request: Request, { params }: RouteContext<"/api/photo/[...path]">) {
  const path = (await params).path.join("/");
  if (!PATH.test(path)) return new Response(null, { status: 404 });

  try {
    const content = await readPhoto(path);
    if (!content) return new Response(null, { status: 404 });
    return new Response(content, {
      headers: {
        "Content-Type": path.endsWith(".webp") ? "image/webp" : "image/jpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
        "CDN-Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
