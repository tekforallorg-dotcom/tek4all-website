import sharp from "sharp";
import { isPhoto, PHOTO_WIDTHS } from "@/lib/images";

export const maxDuration = 30;

const MAX_BYTES = 25_000_000;
const KEEP = "public, max-age=31536000, s-maxage=31536000, immutable";

/** Resizes a photo from an allowed source to WebP. The CDN keeps each size for a year, so this rarely runs. */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const src = query.get("src") ?? "";
  const width = Number(query.get("w"));
  // Exactly these two values, so extra ones cannot be used to dodge the cache.
  if ([...query.keys()].length !== 2 || !isPhoto(src) || !PHOTO_WIDTHS.includes(width)) return new Response("Not found", { status: 404 });

  try {
    const res = await fetch(src, { redirect: "error", signal: AbortSignal.timeout(15_000), cache: "no-store" });
    if (!res.ok) return new Response("Not found", { status: res.status === 404 ? 404 : 502, headers: { "Cache-Control": "public, s-maxage=60" } });
    if (Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) throw new Error("too large");
    const original = Buffer.from(await res.arrayBuffer());
    if (original.length > MAX_BYTES) throw new Error("too large");
    const photo = await sharp(original, { limitInputPixels: 60_000_000 }).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    return new Response(new Uint8Array(photo), { headers: { "Content-Type": "image/webp", "Cache-Control": KEEP, "X-Content-Type-Options": "nosniff" } });
  } catch (err) {
    console.error("[img] failed", { src: src.slice(0, 200), reason: err instanceof Error ? err.message : "unknown" });
    return new Response("Image unavailable", { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
