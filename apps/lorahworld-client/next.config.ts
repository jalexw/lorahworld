import type { NextConfig } from "next";

// One id per build, named in the service worker's URL so a new build
// installs a new worker with fresh caches (see public/sw.js). Kept in the
// environment so the build's worker processes, which load this file again,
// agree on it.
process.env.LORAHWORLD_BUILD_ID ??=
  process.env.VERCEL_GIT_COMMIT_SHA ?? Date.now().toString(36);

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_LORAHWORLD_BUILD_ID: process.env.LORAHWORLD_BUILD_ID,
  },
  reactStrictMode: false,
  transpilePackages: ["@schemavaults/ui", "@schemavaults/theme", "three"],
  // Emit a self-contained server bundle (.next/standalone) so the Docker image
  // can ship a minimal runtime without the full monorepo node_modules.
  ...(process.env.NEXT_STANDALONE_DOCKER_BUILD === "true"
    ? { output: "standalone" as const }
    : {}),
};

export default nextConfig;
