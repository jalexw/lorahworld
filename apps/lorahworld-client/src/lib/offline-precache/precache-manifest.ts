// precache-manifest.ts
//
// What the service worker (`public/sw.js`) downloads when it installs, so
// the game opens and plays with no connection: every built asset, the files
// in `public/`, and the HTML of the pages that work offline. The list is
// written into the build output by `scripts/write-offline-precache-manifest.ts`
// right after `next build`; building it is pure, so it is tested here.

/** Where the built client serves the manifest (a file inside `.next/static`). */
export const PRECACHE_MANIFEST_URL = "/_next/static/lorahworld-precache.json" as const;
export const PRECACHE_MANIFEST_FILE = "lorahworld-precache.json" as const;

/** The page the offline game lives on: what a navigation falls back to with no connection. */
export const PLAY_OFFLINE_PAGE = "/play-offline" as const;

/**
 * The pages kept for offline use. Each renders the same for every visitor
 * and needs no game server; pages behind the sign in are never cached.
 */
export const OFFLINE_PAGES: readonly string[] = [
  "/",
  PLAY_OFFLINE_PAGE,
  "/offline-character-appearance-editor",
];

/** Files the app generates rather than keeps in `public/`: kept when they can be fetched. */
export const OFFLINE_EXTRAS: readonly string[] = [
  "/manifest.webmanifest",
  "/icon.png",
  "/apple-icon",
  "/maskable-icon.png",
  "/favicon.ico",
];

export interface PrecacheManifest {
  /** Changes whenever the assets do: names the caches of one build. */
  version: string;
  /** Immutable files, all of which must be cached for the install to succeed. */
  assets: readonly string[];
  /** Pages kept as HTML, served when a navigation cannot reach the network. */
  pages: readonly string[];
  /** Where a navigation to any other page goes with no connection. */
  fallback_page: string;
  /** Files kept if they can be fetched; the install does not depend on them. */
  extras: readonly string[];
}

export interface PrecacheManifestInput {
  /** Paths of the files under `.next/static`, relative to it, `/`-separated. */
  staticFiles: readonly string[];
  /** Paths of the files under `public/`, relative to it, `/`-separated. */
  publicFiles: readonly string[];
}

/** Files that are never fetched by a page: nothing to keep. */
function isPrecachedFile(path: string): boolean {
  return !path.endsWith(".map") && !path.split("/").some((part) => part.startsWith("."));
}

function encodePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

/** A short, stable fingerprint of a list of strings (FNV-1a, 32 bits, twice over). */
export function fingerprint(values: readonly string[]): string {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (const value of values) {
    for (let i = 0; i <= value.length; i++) {
      // The terminator keeps ["ab", "c"] apart from ["a", "bc"]
      const code: number = i < value.length ? value.charCodeAt(i) : 0x1f;
      a = Math.imul(a ^ code, 0x01000193) >>> 0;
      b = Math.imul(b ^ code, 0x811c9dc5) >>> 0;
    }
  }
  return a.toString(36) + b.toString(36);
}

export function buildPrecacheManifest({
  staticFiles,
  publicFiles,
}: PrecacheManifestInput): PrecacheManifest {
  const assets: string[] = [
    ...staticFiles
      .filter((path) => isPrecachedFile(path) && path !== PRECACHE_MANIFEST_FILE)
      .map((path) => `/_next/static/${encodePath(path)}`),
    ...publicFiles
      // The service worker does not cache itself
      .filter((path) => isPrecachedFile(path) && path !== "sw.js")
      .map((path) => `/${encodePath(path)}`),
  ].sort();
  return {
    // Built assets carry their content's hash in their names, so the list
    // of names changes exactly when the build does
    version: fingerprint(assets),
    assets,
    pages: OFFLINE_PAGES,
    fallback_page: PLAY_OFFLINE_PAGE,
    extras: OFFLINE_EXTRAS,
  };
}
