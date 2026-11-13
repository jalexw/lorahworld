import { describe, expect, test } from "bun:test";
import {
  OFFLINE_PAGES,
  PLAY_OFFLINE_PAGE,
  buildPrecacheManifest,
  fingerprint,
} from "./precache-manifest";

describe("buildPrecacheManifest", () => {
  const manifest = buildPrecacheManifest({
    staticFiles: [
      "chunks/app-1a2b.js",
      "chunks/app-1a2b.js.map",
      "chunks/[turbopack]_runtime.js",
      "media/cinzel.woff2",
      "lorahworld-precache.json",
    ],
    publicFiles: ["items/iron_sword.png", "sw.js", ".DS_Store"],
  });

  test("lists built assets and public files by the URL they are served at", () => {
    expect(manifest.assets).toEqual([
      "/_next/static/chunks/%5Bturbopack%5D_runtime.js",
      "/_next/static/chunks/app-1a2b.js",
      "/_next/static/media/cinzel.woff2",
      "/items/iron_sword.png",
    ]);
  });

  test("leaves out source maps, dotfiles, the manifest and the service worker", () => {
    for (const asset of manifest.assets) {
      expect(asset.endsWith(".map")).toBe(false);
      expect(asset).not.toContain("sw.js");
      expect(asset).not.toContain("lorahworld-precache");
      expect(asset).not.toContain(".DS_Store");
    }
  });

  test("keeps the offline pages and falls back to the offline game", () => {
    expect(manifest.pages).toEqual(OFFLINE_PAGES);
    expect(manifest.pages).toContain(PLAY_OFFLINE_PAGE);
    expect(manifest.fallback_page).toBe(PLAY_OFFLINE_PAGE);
  });

  test("its version follows the assets, not the order they were listed in", () => {
    const reordered = buildPrecacheManifest({
      staticFiles: ["media/cinzel.woff2", "chunks/[turbopack]_runtime.js", "chunks/app-1a2b.js"],
      publicFiles: ["items/iron_sword.png"],
    });
    expect(reordered.version).toBe(manifest.version);
    const rebuilt = buildPrecacheManifest({
      staticFiles: ["media/cinzel.woff2", "chunks/app-9z8y.js"],
      publicFiles: ["items/iron_sword.png"],
    });
    expect(rebuilt.version).not.toBe(manifest.version);
  });
});

describe("fingerprint", () => {
  test("tells apart lists that join to the same text", () => {
    expect(fingerprint(["ab", "c"])).not.toBe(fingerprint(["a", "bc"]));
    expect(fingerprint(["a"])).toBe(fingerprint(["a"]));
  });
});
