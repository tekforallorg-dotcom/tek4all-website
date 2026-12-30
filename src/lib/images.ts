/** Photo sources the site may resize. Shared by the loader and the resizer so they cannot disagree. */
export const PHOTO_SOURCES = [
  "https://sdwrkbenzexefercvdho.supabase.co/storage/v1/object/public/",
  "https://assets.zyrosite.com/",
];

export const PHOTO_WIDTHS = [128, 256, 384, 640, 828, 1200, 1920];

export const isPhoto = (src: string) => PHOTO_SOURCES.some((s) => src.startsWith(s)) && !/\/\.\.?(\/|$)|%2e/i.test(src);
