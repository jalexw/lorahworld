// harden-session.ts
//
// Limits what the pages of a browser session may do: the permissions they
// may have (see permissions.ts — Electron would grant them all) and whether
// they may save files. The sign-in session, which shows pages the app did
// not ship, gets neither.

import type { Session } from "electron";
import { isPermissionAllowed } from "./permissions";

export interface SessionHardening {
  /** Which permissions the session's pages get (default: none). */
  allowPermission?: (permission: string) => boolean;
  /** Whether the session's pages may save files to the player's disk (default: no). */
  allowDownloads?: boolean;
}

export function hardenSession(
  session: Session,
  { allowPermission = (): boolean => false, allowDownloads = false }: SessionHardening = {},
): void {
  session.setPermissionRequestHandler((_webContents, permission, callback): void => {
    callback(allowPermission(permission));
  });
  session.setPermissionCheckHandler((_webContents, permission): boolean =>
    allowPermission(permission),
  );
  if (!allowDownloads) {
    session.on("will-download", (event): void => event.preventDefault());
  }
}

/**
 * The game's session: the mouse and the screen, nothing else — and saving a
 * file the player asked for (an exported character appearance).
 */
export function hardenGameSession(session: Session): void {
  hardenSession(session, { allowPermission: isPermissionAllowed, allowDownloads: true });
}
