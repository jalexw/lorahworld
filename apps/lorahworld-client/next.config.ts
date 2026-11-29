import type { NextConfig } from "next";
import clientPackage from "./package.json";

// One id per build, named in the service worker's URL so a new build
// installs a new worker with fresh caches (see public/sw.js). Kept in the
// environment so the build's worker processes, which load this file again,
// agree on it.
process.env.LORAHWORLD_BUILD_ID ??=
  process.env.VERCEL_GIT_COMMIT_SHA ?? Date.now().toString(36);

// A static export (`bun run build:static`, see scripts/build-static-export.ts
// and src/lib/static-export/): the client as plain files in `out/`, with no
// Next server behind them, for a host that serves them itself — the desktop
// app (apps/lorahworld-desktop). The script builds a pruned copy of the
// source with this set; it is not meant to be set on the app's own tree,
// where the routes an export cannot hold would fail the build.
const isStaticExport: boolean = process.env.LORAHWORLD_STATIC_EXPORT === "true";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_LORAHWORLD_BUILD_ID: process.env.LORAHWORLD_BUILD_ID,
    // The client's version, presented to game servers in every handshake
    // (src/lib/client-version.ts) — they may refuse versions they do not
    // accept
    NEXT_PUBLIC_LORAHWORLD_CLIENT_VERSION: clientPackage.version,
    // Where the desktop app's player downloads a newer version
    // (src/lib/desktop-app.ts); unset, the repository's latest release
    NEXT_PUBLIC_LORAHWORLD_DESKTOP_DOWNLOAD_URL: process.env.LORAHWORLD_DESKTOP_DOWNLOAD_URL ?? "",
    // What the pages read to know which build they are in
    // (src/lib/static-export/static-export-build.ts)
    NEXT_PUBLIC_LORAHWORLD_STATIC_EXPORT: isStaticExport ? "true" : "false",
    NEXT_PUBLIC_LORAHWORLD_STATIC_EXPORT_KEEP: isStaticExport
      ? (process.env.LORAHWORLD_STATIC_EXPORT_KEEP ?? "")
      : "",
  },
  reactStrictMode: false,
  transpilePackages: ["@schemavaults/ui", "@schemavaults/theme", "three"],
  // Emit a self-contained server bundle (.next/standalone) so the Docker image
  // can ship a minimal runtime without the full monorepo node_modules.
  ...(process.env.NEXT_STANDALONE_DOCKER_BUILD === "true"
    ? { output: "standalone" as const }
    : {}),
  ...(isStaticExport
    ? {
        output: "export" as const,
        // No server to resize images on request
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
