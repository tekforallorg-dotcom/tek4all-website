import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    qualities: [75, 85],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "sdwrkbenzexefercvdho.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "assets.zyrosite.com",
        pathname: "/**",
      },
    ],
  },
  async redirects() {
    return [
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
