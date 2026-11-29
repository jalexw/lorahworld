import "server-only";

import { connection } from "next/server";
import { isStaticExportBuild } from "./static-export-build";

/**
 * Awaited at the top of a page or layout that reads its configuration from
 * the environment (the app id, the default game server, …): rendering waits
 * for a request, so one built image can be configured where it is deployed.
 *
 * A static export has no requests to wait for — its pages are rendered once,
 * at build time, with the build's environment — so there this does nothing
 * (`connection()` would fail the export). Call this instead of `connection()`.
 */
export default async function renderAtRequestTime(): Promise<void> {
  if (isStaticExportBuild()) {
    return;
  }
  await connection();
}
