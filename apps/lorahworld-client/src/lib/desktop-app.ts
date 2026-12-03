// desktop-app.ts
//
// Whether the page runs inside the desktop app (apps/lorahworld-desktop): an
// Electron window names itself in the browser's user agent. The app gives
// its pages nothing else — no bridge, no extra globals — so this is all a
// page can tell, and all it needs: a few things only make sense where the
// game is its own window (a way to quit it, a way to update it).

/** Whether a user agent string is the desktop app's. */
export function isDesktopAppUserAgent(userAgent: string | undefined): boolean {
  return typeof userAgent === "string" && /\bElectron\/\d/.test(userAgent);
}

/**
 * Where a desktop app player gets a newer version: the site's downloads page.
 * The app never shows that page itself — its export leaves it out — and
 * answers a link to it with its updater: a restart into the update it has
 * downloaded, or the page in the player's browser
 * (apps/lorahworld-desktop/src/navigation/navigation-policy.ts).
 */
export const DESKTOP_APP_DOWNLOAD_URL = "/downloads" as const satisfies string;
