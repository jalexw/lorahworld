// static-export-build.ts
//
// Whether this build of the client is a static export, and which routes it
// has. Read from `NEXT_PUBLIC_*` variables that next.config.ts sets from the
// build's environment, so the answers are constants in both the server
// components and the browser's bundles (dead links are compiled out).

import { isRoutePrunedFromStaticExport, parseStaticExportKeep } from "./static-export-plan";

/** Whether this build is a static export (`LORAHWORLD_STATIC_EXPORT=true`). */
export function isStaticExportBuild(): boolean {
  return process.env.NEXT_PUBLIC_LORAHWORLD_STATIC_EXPORT === "true";
}

/**
 * Whether this build has a page at `href`. Every build but a static export
 * has all of them; link to a route the plan can prune only where this says
 * the route is there.
 */
export function isRouteInBuild(href: string): boolean {
  if (!isStaticExportBuild()) {
    return true;
  }
  return !isRoutePrunedFromStaticExport(
    href,
    parseStaticExportKeep(process.env.NEXT_PUBLIC_LORAHWORLD_STATIC_EXPORT_KEEP),
  );
}
