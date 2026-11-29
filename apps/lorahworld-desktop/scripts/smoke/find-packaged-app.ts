// find-packaged-app.ts
//
// Where electron-builder leaves the unpacked app of each platform under
// `release/` (`bun run package` or `package:dir`), so the smoke test can
// start the very binary that ships.

import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

/**
 * The executables to look for, relative to the release directory, given the
 * names of the directories in it. A Mac's is named after its architecture
 * (`mac`, `mac-arm64`, `mac-universal`).
 */
export function packagedExecutableCandidates(
  platform: string,
  releaseEntries: readonly string[],
): string[] {
  switch (platform) {
    case "win32":
      return releaseEntries
        .filter((entry: string): boolean => /^win(-\w+)?-unpacked$/.test(entry))
        .map((entry: string): string => `${entry}/Lorahworld.exe`);
    case "darwin":
      return releaseEntries
        .filter((entry: string): boolean => /^mac(-\w+)?$/.test(entry))
        .map((entry: string): string => `${entry}/Lorahworld.app/Contents/MacOS/Lorahworld`);
    default:
      return releaseEntries
        .filter((entry: string): boolean => /^linux(-\w+)?-unpacked$/.test(entry))
        .map((entry: string): string => `${entry}/lorahworld`);
  }
}

/** The packaged app's executable. Throws, saying how to make one, when there is none. */
export function findPackagedApp(releaseDirectory: string, platform: string = process.platform): string {
  const entries: string[] = existsSync(releaseDirectory) ? readdirSync(releaseDirectory) : [];
  for (const candidate of packagedExecutableCandidates(platform, entries)) {
    const executable: string = path.join(releaseDirectory, candidate);
    if (existsSync(executable)) {
      return executable;
    }
  }
  throw new Error(
    `No packaged app under '${releaseDirectory}'. Package one with \`bun run package:dir\` first.`,
  );
}
