// load-static-export.ts
//
// Finds the client's static export on disk and reads its manifest.

import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  STATIC_EXPORT_MANIFEST_FILE,
  parseStaticExportManifest,
  type StaticExportManifest,
} from "@lorahworld/common/StaticExport";

export interface LoadedStaticExport {
  /** The export's root directory. */
  root: string;
  manifest: StaticExportManifest;
}

/** Reads the export at `root`. Throws, saying how to build one, when there is none. */
export async function loadStaticExport(root: string): Promise<LoadedStaticExport> {
  const manifestPath: string = path.join(root, STATIC_EXPORT_MANIFEST_FILE);
  let json: string;
  try {
    json = await readFile(manifestPath, "utf8");
  } catch (e: unknown) {
    throw new Error(
      `No static export of the client at '${root}' (${STATIC_EXPORT_MANIFEST_FILE} is missing). ` +
        "Build one with `bun run build:static` in apps/lorahworld-client.",
      { cause: e },
    );
  }
  return { root, manifest: parseStaticExportManifest(json) };
}
