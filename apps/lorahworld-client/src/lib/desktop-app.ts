// desktop-app.ts
//
// Whether the page runs inside the desktop app (apps/lorahworld-desktop): an
// Electron window names itself in the browser's user agent. The app gives
// its pages nothing else — no bridge, no extra globals — so this is all a
// page can tell, and all it needs: a few things only make sense where the
// game is its own window (a way to quit it).

/** Whether a user agent string is the desktop app's. */
export function isDesktopAppUserAgent(userAgent: string | undefined): boolean {
  return typeof userAgent === "string" && /\bElectron\/\d/.test(userAgent);
}

/** Where the desktop app's releases are published (.github/workflows/desktop.yml). */
export const DEFAULT_DESKTOP_APP_DOWNLOAD_URL =
  "https://github.com/jalexw/lorahworld/releases/latest" as const satisfies string;

/**
 * Where a desktop app player gets a newer version: the build's
 * `LORAHWORLD_DESKTOP_DOWNLOAD_URL`, else the latest release.
 */
export const DESKTOP_APP_DOWNLOAD_URL: string =
  process.env.NEXT_PUBLIC_LORAHWORLD_DESKTOP_DOWNLOAD_URL || DEFAULT_DESKTOP_APP_DOWNLOAD_URL;

