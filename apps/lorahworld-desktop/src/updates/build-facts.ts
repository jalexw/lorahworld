// build-facts.ts
//
// What electron-builder.cjs writes about the build into the packaged app's
// package.json (`extraMetadata.lorahworld`), read back at start: whether the
// package was signed, which decides whether macOS may install updates over
// it (update-mode.ts).

/** The Windows installer's uninstaller, beside an installed copy's executable (NSIS: `Uninstall ${productName}.exe`). */
export const WINDOWS_UNINSTALLER_FILE = "Uninstall Lorahworld.exe" as const;

/** The update feed electron-builder writes into the package's resources when it has a `publish` provider. */
export const UPDATE_FEED_FILE = "app-update.yml" as const;

export interface BuildFacts {
  signed: boolean;
}

/** Reads the facts from the packaged package.json's text; anything unreadable counts as unsigned. */
export function parseBuildFacts(packageJsonText: string | null): BuildFacts {
  if (packageJsonText === null) {
    return { signed: false };
  }
  try {
    const parsed: unknown = JSON.parse(packageJsonText);
    const facts: unknown =
      typeof parsed === "object" && parsed !== null ? (parsed as { lorahworld?: unknown }).lorahworld : null;
    const signed: unknown =
      typeof facts === "object" && facts !== null ? (facts as { signed?: unknown }).signed : false;
    return { signed: signed === true };
  } catch {
    return { signed: false };
  }
}
