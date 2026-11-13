// write-offline-precache-manifest.ts
//
// Run right after `next build` (see the `build` script): lists everything
// the build produced under `.next/static`, and the files in `public/`, into
// `.next/static/lorahworld-precache.json` — the list the service worker
// (`public/sw.js`) downloads on install so the game opens and plays with no
// connection. It is written inside `.next/static` so it ships wherever the
// build's own assets do (the Docker image copies that directory, Vercel
// uploads it), and is served at `/_next/static/lorahworld-precache.json`.

import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  PRECACHE_MANIFEST_FILE,
  buildPrecacheManifest,
  type PrecacheManifest,
} from "../src/lib/offline-precache/precache-manifest";

const CLIENT_ROOT: string = path.resolve(import.meta.dirname, "..");
const STATIC_DIRECTORY: string = path.join(CLIENT_ROOT, ".next", "static");
const PUBLIC_DIRECTORY: string = path.join(CLIENT_ROOT, "public");

/** Every file under a directory, as `/`-separated paths relative to it. */
async function listFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path
        .relative(directory, path.join(entry.parentPath, entry.name))
        .split(path.sep)
        .join("/"),
    );
}

const manifest: PrecacheManifest = buildPrecacheManifest({
  staticFiles: await listFiles(STATIC_DIRECTORY),
  publicFiles: await listFiles(PUBLIC_DIRECTORY),
});

await mkdir(STATIC_DIRECTORY, { recursive: true });
await writeFile(
  path.join(STATIC_DIRECTORY, PRECACHE_MANIFEST_FILE),
  JSON.stringify(manifest),
);

console.log(
  `Wrote the offline precache manifest: ${manifest.assets.length} assets, ${manifest.pages.length} pages (version ${manifest.version}).`,
);
