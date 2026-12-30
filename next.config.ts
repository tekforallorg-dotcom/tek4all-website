import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    loader: "custom",
    loaderFile: "./src/lib/imageLoader.ts",
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [128, 256, 384],
  },
  async redirects() {
    // The quest is unfinished, so the live site sends it home. Previews still show it.
    const unfinished =
      process.env.VERCEL_ENV === "production"
        ? [{ source: "/quest/:path*", destination: "/", permanent: false }]
        : [];
    return [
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
