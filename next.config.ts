import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  output: "standalone",
  async redirects() {
    return [
      // Banners saved in admin may still point at the old "/products" listing.
      { source: "/products", destination: "/shop", permanent: false },
    ];
  },
  turbopack: {
    root: path.resolve(__dirname),
  },
  images: {
    // Locally, browsers load photos straight from storage. The dev server would
    // otherwise download each one first and give up after 7 s on the slow
    // r2.dev address ("TimeoutError ... _next/image 500"). Production unchanged.
    unoptimized: process.env.NODE_ENV === "development",
    qualities: [75],
    remotePatterns: [
      ...(process.env.R2_PUBLIC_URL
        ? [
            {
              protocol: "https" as const,
              hostname: new URL(process.env.R2_PUBLIC_URL).hostname,
              pathname: "/**",
            },
          ]
        : []),
      {
        protocol: "https" as const,
        hostname: "*.googleusercontent.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
