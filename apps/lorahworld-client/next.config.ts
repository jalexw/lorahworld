import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  transpilePackages: ["@schemavaults/ui", "@schemavaults/theme", "three"],
  // Emit a self-contained server bundle (.next/standalone) so the Docker image
  // can ship a minimal runtime without the full monorepo node_modules.
  ...(process.env.NEXT_STANDALONE_DOCKER_BUILD === "true"
    ? { output: "standalone" as const }
    : {}),
};

export default nextConfig;
