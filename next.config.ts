import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  output: "standalone",
  async redirects() {
    return [
      // Banners saved in admin may still point at the old "/products" listing.
      { source: "/products", destination: "/shop", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ]
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 80, 90],
    minimumCacheTTL: 2678400,
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920, 2560],
    remotePatterns: [
      { protocol: "https", hostname: "pub-37131dddd8a34110bc9502c1574eb713.r2.dev", pathname: "/**" },
      { protocol: "https", hostname: "cdn.suosindia.com", pathname: "/**" },
      ...(process.env.NEXT_PUBLIC_CDN_URL
        ? [{ protocol: "https" as const, hostname: new URL(process.env.NEXT_PUBLIC_CDN_URL).hostname, pathname: "/**" }]
        : []),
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
