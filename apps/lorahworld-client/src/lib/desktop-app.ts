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
