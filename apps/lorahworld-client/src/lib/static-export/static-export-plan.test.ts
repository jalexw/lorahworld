import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  STATIC_EXPORT_KEEPABLE_PATHS,
  STATIC_EXPORT_PRUNED_PATHS,
  isPathInStaticExportSource,
  isRoutePrunedFromStaticExport,
  parseStaticExportKeep,
  resolveStaticExportPrunedPaths,
} from "./static-export-plan";

const CLIENT_ROOT: string = path.resolve(import.meta.dirname, "../../..");

describe("STATIC_EXPORT_PRUNED_PATHS", () => {
  test("every pruned path is in the source: a rename must not un-prune it", () => {
    for (const entry of STATIC_EXPORT_PRUNED_PATHS) {
      // `src/app/auth` is written by the auth codegen (and git-ignored), so
      // it is only there once the app has been built or run
      if (entry.path.startsWith("src/app/auth/")) {
        continue;
      }
      expect({ path: entry.path, exists: existsSync(path.join(CLIENT_ROOT, entry.path)) }).toEqual({
        path: entry.path,
        exists: true,
      });
    }
  });

  test("paths are relative, normalized and listed once", () => {
    const paths: string[] = STATIC_EXPORT_PRUNED_PATHS.map((entry) => entry.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const entry of STATIC_EXPORT_PRUNED_PATHS) {
      expect(entry.path).toMatch(/^(src|public)\/[^\\]*[^/\\]$/);
      expect(entry.reason.length).toBeGreaterThan(0);
      for (const route of entry.routes) {
        expect(route).toMatch(/^\/[^/].*[^/]$/);
      }
    }
  });

  test("what needs a server can never be kept", () => {
    expect(STATIC_EXPORT_KEEPABLE_PATHS).not.toContain("src/app/auth/session");
    expect(STATIC_EXPORT_KEEPABLE_PATHS).toContain("src/app/docs");
  });

  // In the desktop app, a link to /downloads is the updater's
  test("the downloads page is never part of an export", () => {
    expect(STATIC_EXPORT_KEEPABLE_PATHS).not.toContain("src/app/downloads");
    expect(isRoutePrunedFromStaticExport("/downloads", [])).toBe(true);
  });

  test("offline play is part of every export: the packaged game plays with no server", () => {
    for (const entry of STATIC_EXPORT_PRUNED_PATHS) {
      expect(entry.path.startsWith("src/app/play-offline")).toBe(false);
      expect(entry.path.startsWith("src/offline")).toBe(false);
      expect(entry.routes).not.toContain("/play-offline");
    }
  });
});

describe("parseStaticExportKeep", () => {
  test("nothing is kept by default", () => {
    expect(parseStaticExportKeep(undefined)).toEqual([]);
    expect(parseStaticExportKeep(" , ")).toEqual([]);
  });

  test("reads a comma separated list of plan paths", () => {
    expect(
      parseStaticExportKeep(
        "src/app/docs, src/app/offline-character-appearance-editor/,src/app/docs",
      ),
    ).toEqual(["src/app/docs", "src/app/offline-character-appearance-editor"]);
  });

  test("refuses a path the export cannot keep", () => {
    expect(() => parseStaticExportKeep("src/app/auth/session")).toThrow(/cannot keep/);
    expect(() => parseStaticExportKeep("src/app/dcos")).toThrow(/cannot keep/);
    // Not in the plan at all: there is nothing to keep
    expect(() => parseStaticExportKeep("src/app/play-offline")).toThrow(/cannot keep/);
  });
});

describe("isRoutePrunedFromStaticExport", () => {
  test("the wiki and the editor sandbox are gone, with everything under them", () => {
    expect(isRoutePrunedFromStaticExport("/docs", [])).toBe(true);
    expect(isRoutePrunedFromStaticExport("/docs/items#item-iron-sword", [])).toBe(true);
    expect(isRoutePrunedFromStaticExport("/offline-character-appearance-editor?x=1", [])).toBe(
      true,
    );
  });

  test("the ways into the game stay, online and offline", () => {
    for (const href of [
      "/",
      "/connect",
      "/game/lobby",
      "/game/play",
      "/auth/login",
      "/play-offline",
      "/docsx",
    ]) {
      expect(isRoutePrunedFromStaticExport(href, [])).toBe(false);
    }
  });

  test("a kept path keeps its routes", () => {
    expect(isRoutePrunedFromStaticExport("/docs", ["src/app/docs"])).toBe(false);
    expect(
      isRoutePrunedFromStaticExport("/offline-character-appearance-editor", ["src/app/docs"]),
    ).toBe(true);
  });
});

describe("isPathInStaticExportSource", () => {
  const pruned = resolveStaticExportPrunedPaths([]);

  test("pruned paths stay behind with everything under them", () => {
    expect(isPathInStaticExportSource("src/app/docs", pruned)).toBe(false);
    expect(isPathInStaticExportSource("src/app/docs/items/page.tsx", pruned)).toBe(false);
    expect(isPathInStaticExportSource("src/app/auth/session/token/route.ts", pruned)).toBe(false);
    expect(isPathInStaticExportSource("public/sw.js", pruned)).toBe(false);
  });

  test("the rest of the source is taken, neighbours of pruned paths included", () => {
    expect(isPathInStaticExportSource("src/app/layout.tsx", pruned)).toBe(true);
    expect(isPathInStaticExportSource("src/app/play-offline/page.tsx", pruned)).toBe(true);
    expect(isPathInStaticExportSource("src/offline/local-game-server.worker.ts", pruned)).toBe(
      true,
    );
    expect(isPathInStaticExportSource("src/app/auth/login/page.tsx", pruned)).toBe(true);
    expect(isPathInStaticExportSource("src/components/docs/docs-navigation.ts", pruned)).toBe(true);
    expect(isPathInStaticExportSource("src/app/docs-extra/page.tsx", pruned)).toBe(true);
    expect(isPathInStaticExportSource("public/items/iron_sword.png", pruned)).toBe(true);
  });

  test("unit tests are never part of the build", () => {
    expect(isPathInStaticExportSource("src/lib/foo.test.ts", pruned)).toBe(false);
    expect(isPathInStaticExportSource("src/components/Foo.test.tsx", pruned)).toBe(false);
    expect(isPathInStaticExportSource("src/lib/contest.ts", pruned)).toBe(true);
  });

  test("a kept path is taken", () => {
    const keptWiki = resolveStaticExportPrunedPaths(["src/app/docs"]);
    expect(isPathInStaticExportSource("src/app/docs/page.tsx", keptWiki)).toBe(true);
    expect(
      isPathInStaticExportSource(
        "src/app/offline-character-appearance-editor/page.tsx",
        keptWiki,
      ),
    ).toBe(false);
  });
});
