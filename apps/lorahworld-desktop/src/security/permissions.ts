// permissions.ts
//
// What the game's pages may ask the browser for. Electron grants every
// permission by default; a game needs the mouse and the screen, and nothing
// that reaches the player's camera, microphone, location or devices.

/** Electron's names for the permissions the game uses. */
export const ALLOWED_PERMISSIONS: readonly string[] = [
  // Mouse look
  "pointerLock",
  // The game menu's fullscreen toggle (and F11)
  "fullscreen",
  // Copying text out of the app (the performance overlay's report)
  "clipboard-sanitized-write",
];

/** Whether a page of the app may be granted `permission`. */
export function isPermissionAllowed(permission: string): boolean {
  return ALLOWED_PERMISSIONS.includes(permission);
}
