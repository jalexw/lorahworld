// static-export-plan.ts
//
// What a static export of the client (`bun run build:static`, see
// scripts/build-static-export.ts) leaves out, as data. The export is the
// client as plain files — no Next server behind it — for a host that serves
// them itself, such as the desktop app (apps/lorahworld-desktop). Two kinds
// of things go:
//
//   - what cannot exist without a server (route handlers answering POSTs);
//   - what a packaged game does not need (the wiki, the PWA's pieces, the
//     search engine files), to keep the bundle small.
//
// Everything else stays — offline play (`/play-offline`) included: the game
// server it runs in a Web Worker is plain files too, and it is what lets the
// packaged game be played with no account and no connection.
//
// The build script walks this list to prune its copy of the source, and the
// pages walk it (`static-export-build.ts`) to leave out their links to
// routes that are gone — one list, so the two cannot disagree.

export interface StaticExportPrunedPath {
  /** A file or directory, relative to the client app's root. */
  path: string;
  /** The route prefixes that stop existing with it (none: not a page). */
  routes: readonly string[];
  /**
   * Whether `LORAHWORLD_STATIC_EXPORT_KEEP` may bring it back: only what
   * renders to plain files can be kept.
   */
  keepable: boolean;
  /** Why the export leaves it out. */
  reason: string;
}

export const STATIC_EXPORT_PRUNED_PATHS: readonly StaticExportPrunedPath[] = [
  {
    path: "src/app/docs",
    routes: ["/docs"],
    keepable: true,
    reason: "The wiki: not needed to play, and the larger share of the pages.",
  },
  {
    path: "src/app/offline-character-appearance-editor",
    routes: ["/offline-character-appearance-editor"],
    keepable: true,
    reason: "The standalone editor sandbox: the lobby's character editor is the one a player uses.",
  },
  {
    path: "src/app/downloads",
    routes: ["/downloads"],
    keepable: false,
    reason:
      "The site's downloads page asks GitHub for the latest release at request time; in the desktop app a link to it is the updater's (apps/lorahworld-desktop/src/updates).",
  },
  {
    path: "src/app/auth/session",
    routes: [],
    keepable: false,
    reason: "POST route handlers need a server: the export's host answers the session routes itself.",
  },
  {
    path: "src/app/manifest.ts",
    routes: [],
    keepable: false,
    reason: "The web app manifest is for installing the site from a browser.",
  },
  {
    path: "src/app/maskable-icon.png",
    routes: [],
    keepable: false,
    reason: "The manifest's icon.",
  },
  {
    path: "src/app/apple-icon.tsx",
    routes: [],
    keepable: false,
    reason: "The home screen icon of the site on iOS.",
  },
  {
    path: "src/app/opengraph-image.tsx",
    routes: [],
    keepable: false,
    reason: "The link preview of the site.",
  },
  {
    path: "src/app/robots.ts",
    routes: [],
    keepable: false,
    reason: "Search engines never see an export.",
  },
  {
    path: "src/app/sitemap.ts",
    routes: [],
    keepable: false,
    reason: "Search engines never see an export.",
  },
  {
    path: "public/sw.js",
    routes: [],
    keepable: false,
    reason: "The service worker keeps the site on a device; an export's host already has the files.",
  },
];

/** The entries a build may keep after all, by path. */
export const STATIC_EXPORT_KEEPABLE_PATHS: readonly string[] = STATIC_EXPORT_PRUNED_PATHS.filter(
  (entry: StaticExportPrunedPath): boolean => entry.keepable,
).map((entry: StaticExportPrunedPath): string => entry.path);

/**
 * The paths named by `LORAHWORLD_STATIC_EXPORT_KEEP` (comma separated, as in
 * the plan above, e.g. `src/app/docs`). Throws on a path the plan
 * does not list as keepable, so a typo cannot silently drop a page.
 */
export function parseStaticExportKeep(value: string | undefined): string[] {
  const kept: string[] = (value ?? "")
    .split(",")
    .map((path: string): string => path.trim().replace(/\/+$/, ""))
    .filter((path: string): boolean => path.length > 0);
  for (const path of kept) {
    if (!STATIC_EXPORT_KEEPABLE_PATHS.includes(path)) {
      throw new TypeError(
        `LORAHWORLD_STATIC_EXPORT_KEEP names '${path}', which a static export cannot keep. Keepable: ${STATIC_EXPORT_KEEPABLE_PATHS.join(", ")}.`,
      );
    }
  }
  return [...new Set(kept)];
}

/** What a static export with these paths kept leaves out. */
export function resolveStaticExportPrunedPaths(kept: readonly string[]): StaticExportPrunedPath[] {
  return STATIC_EXPORT_PRUNED_PATHS.filter(
    (entry: StaticExportPrunedPath): boolean => !kept.includes(entry.path),
  );
}

/** Whether `href` (a root-relative link, with or without a query or hash) is under `route`. */
function isHrefUnderRoute(href: string, route: string): boolean {
  const pathname: string = href.split(/[?#]/, 1)[0] ?? "";
  return pathname === route || pathname.startsWith(`${route}/`);
}

/** Whether a static export with these paths kept has no page at `href`. */
export function isRoutePrunedFromStaticExport(href: string, kept: readonly string[]): boolean {
  return resolveStaticExportPrunedPaths(kept).some((entry: StaticExportPrunedPath): boolean =>
    entry.routes.some((route: string): boolean => isHrefUnderRoute(href, route)),
  );
}

/**
 * Whether the build's copy of the source takes the file or directory at
 * `relativePath` (`/`-separated, relative to the client app's root). Pruned
 * paths stay behind with everything under them, and so do the unit tests:
 * the build does not run them, and some import what was pruned.
 */
export function isPathInStaticExportSource(
  relativePath: string,
  pruned: readonly StaticExportPrunedPath[],
): boolean {
  if (/\.test\.tsx?$/.test(relativePath)) {
    return false;
  }
  return !pruned.some(
    (entry: StaticExportPrunedPath): boolean =>
      relativePath === entry.path || relativePath.startsWith(`${entry.path}/`),
  );
}
