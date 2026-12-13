import type { NextConfig } from "next";

// STATIC_EXPORT=1 (set by `npm run build:pages`) builds a static site for
// Cloudflare Pages; /api/* is then served by Pages Functions in ./functions.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  ...(process.env.STATIC_EXPORT ? { output: "export" as const, images: { unoptimized: true } } : {}),
};

export default nextConfig;
