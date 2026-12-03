// start-dev-server-app.ts
//
// For working on the app: the game's window onto a running `bun run dev`
// client instead of an export — hot reload, and the insecure dev auth a
// local game server takes. The dev server answers everything itself, so
// nothing is put in front of the session; signing in with the auth server
// is the packaged app's business (start-static-export-app.ts).

import { session as electronSession, shell, type BrowserWindow } from "electron";
import { guardMainWindow } from "../navigation/guard-main-window";
import { DOWNLOADS_PATH } from "../navigation/navigation-policy";
import { hardenGameSession } from "../security/harden-session";
import { createMainWindow, type MainWindowOptions } from "../window/main-window";

/** Kept apart from the packaged app's session: another origin, another build. */
export const DEV_SERVER_SESSION_PARTITION = "persist:lorahworld-dev" as const;

export interface DevServerAppOptions extends Omit<MainWindowOptions, "session"> {
  /** The dev server's origin. */
  devServerUrl: string;
}

export async function startDevServerApp({
  devServerUrl,
  ...windowOptions
}: DevServerAppOptions): Promise<BrowserWindow> {
  const session = electronSession.fromPartition(DEV_SERVER_SESSION_PARTITION);
  hardenGameSession(session);
  const window = createMainWindow({ ...windowOptions, session });
  guardMainWindow({
    window,
    origins: { appOrigin: devServerUrl, authOrigin: null },
    signInSession: session,
    // Nothing to update from source: the dev server's page, in the browser
    onDownloadsRequested: (): void => {
      shell.openExternal(`${devServerUrl}${DOWNLOADS_PATH}`).catch((): void => {});
    },
  });
  await window.loadURL(`${devServerUrl}/`);
  return window;
}
