// start-static-export-app.ts
//
// The app as it ships: the client's static export, shown in the game's
// window under the site's own origin, with the main process answering what
// the site's server would (see protocol/ and auth/), keeping itself up to
// date (updates/).

import { session as electronSession, type BrowserWindow } from "electron";
import { createAuthSessionRouter } from "../auth/auth-session-routes";
import { createElectronSessionCookieStore } from "../auth/electron-session-cookie-store";
import { createElectronUpstreamFetch } from "../auth/electron-upstream-fetch";
import { guardMainWindow } from "../navigation/guard-main-window";
import { DOWNLOADS_PATH } from "../navigation/navigation-policy";
import { installAppProtocol } from "../protocol/install-app-protocol";
import { buildContentSecurityPolicy } from "../security/content-security-policy";
import { hardenGameSession, hardenSession } from "../security/harden-session";
import { loadStaticExport } from "../static-export/load-static-export";
import { createStaticExportServer } from "../static-export/serve-static-export";
import { startAutoUpdates } from "../updates/start-auto-updates";
import type { UpdateMode } from "../updates/update-mode";
import { createMainWindow, type MainWindowOptions } from "../window/main-window";

/** The game's pages, their storage and the session cookie. */
export const GAME_SESSION_PARTITION = "persist:lorahworld" as const;
/** The auth server's pages: the player's sign-in there, kept apart from the game. */
export const SIGN_IN_SESSION_PARTITION = "persist:lorahworld-sign-in" as const;

export interface StaticExportAppOptions extends Omit<MainWindowOptions, "session"> {
  /** The directory holding the export. */
  webDirectory: string;
  /** How this copy keeps up with new releases. */
  updateMode: UpdateMode;
}

export async function startStaticExportApp({
  webDirectory,
  updateMode,
  ...windowOptions
}: StaticExportAppOptions): Promise<BrowserWindow> {
  const { root, manifest } = await loadStaticExport(webDirectory);
  const appOrigin: string = manifest.site_origin;

  const gameSession = electronSession.fromPartition(GAME_SESSION_PARTITION);
  const signInSession = electronSession.fromPartition(SIGN_IN_SESSION_PARTITION);
  hardenGameSession(gameSession);
  hardenSession(signInSession);

  installAppProtocol({
    session: gameSession,
    appOrigin,
    serveStatic: createStaticExportServer({
      root,
      contentSecurityPolicy: buildContentSecurityPolicy(),
    }),
    routeAuthSession: createAuthSessionRouter({
      manifest,
      cookies: createElectronSessionCookieStore(gameSession, appOrigin),
      // From a session of its own: no handler of ours in the way, and none
      // of the player's cookies on the request
      upstreamFetch: createElectronUpstreamFetch(electronSession.defaultSession),
      // Signing out of the game signs out of the auth server's pages too:
      // the next sign-in asks who is playing instead of resuming silently
      onLoggedOut: async (): Promise<void> => {
        await signInSession.clearStorageData();
      },
    }),
  });

  const window = createMainWindow({ ...windowOptions, session: gameSession });
  const updates = startAutoUpdates({
    window,
    mode: updateMode,
    // The site's own page, on the origin the export was built for
    downloadsPageUrl: `${appOrigin}${DOWNLOADS_PATH}`,
  });
  guardMainWindow({
    window,
    origins: { appOrigin, authOrigin: new URL(manifest.auth.auth_server_url).origin },
    signInSession,
    onDownloadsRequested: updates.handleDownloadsRequest,
  });
  await window.loadURL(`${appOrigin}/`);
  return window;
}
