import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  transpilePackages: [
    "@schemavaults/ui",
    "@schemavaults/theme",
    "three"
  ]
}

export default nextConfig;
