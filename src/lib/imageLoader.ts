import { isPhoto } from "@/lib/images";

/**
 * Sends photos through the site's own resizer (/img). Vercel's built-in one stops
 * with an error once the plan's monthly allowance is used, which left photos blank.
 * Files in /public are already small and are served as they are.
 */
export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  return isPhoto(src) ? `/img?src=${encodeURIComponent(src)}&w=${width}` : src;
}
