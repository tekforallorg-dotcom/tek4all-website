import type { NextConfig } from "next";

const LINKS_HOST = "links.tekforall.org";

const nextConfig: NextConfig = {
  images: {
    loader: "custom",
    loaderFile: "./src/lib/imageLoader.ts",
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [128, 256, 384],
  },
  async rewrites() {
    // links.tekforall.org opens the links page.
    return { beforeFiles: [{ source: "/", has: [{ type: "host", value: LINKS_HOST }], destination: "/links" }], afterFiles: [], fallback: [] };
  },
  async redirects() {
    // The quest is unfinished, so the live site sends it home. Previews still show it.
    const unfinished =
      process.env.VERCEL_ENV === "production"
        ? [{ source: "/quest/:path*", destination: "/", permanent: false }]
        : [];
    return [
      // Any other address there goes to the same page on the main site.
      { source: "/:path((?!_next/|api/|images/|links$|favicon\\.ico$|apple-touch-icon\\.png$).+)", has: [{ type: "host", value: LINKS_HOST }], destination: "https://www.tekforall.org/:path", permanent: false },
      ...unfinished,
      { source: "/our-intiatives", destination: "/programmes", permanent: true },
      { source: "/our-initiatives", destination: "/programmes", permanent: true },
      { source: "/blog-list", destination: "/blog", permanent: true },
      { source: "/programs", destination: "/programmes", permanent: true },
      { source: "/partnership", destination: "/partnerships", permanent: true },
      { source: "/volunteer", destination: "/work-with-us#volunteer", permanent: false },
      { source: "/moondesk", destination: "https://moondesk.tekforall.org", permanent: false },
      { source: "/corporate-training", destination: "/funding", permanent: true },
      { source: "/sabitek", destination: "https://sabitek.app", permanent: false },
    ];
  },
};

export default nextConfig;
