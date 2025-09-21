import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@schemavaults/ui",
    "@schemavaults/theme",
    "three"
  ]
}

export default nextConfig;
