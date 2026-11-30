// main.ts
//
// The desktop app's main process: Lorahworld's client in a window of its
// own. It shows the client's static export (apps/lorahworld-client,
// `bun run build:static`) — see app/start-static-export-app.ts for how the
// pages are served and how signing in works without the site's server, and
// updates/ for how it keeps itself up to date.

import path from "node:path";
import { app, dialog, type BrowserWindow } from "electron";
import { startDevServerApp } from "./app/start-dev-server-app";
import { startStaticExportApp } from "./app/start-static-export-app";
import { parseDesktopOptions, type DesktopOptions } from "./config/desktop-options";
import { detectUpdateMode } from "./updates/detect-update-mode";
import { installApplicationMenu } from "./window/application-menu";
import {
  loadWindowState,
  resolveInitialFullscreen,
  saveWindowState,
} from "./window/window-state";

/** Where the export is: packaged beside the app, or freshly built in the client's workspace. */
function defaultWebDirectory(): string {
  return app.isPackaged
    ? path.join(process.resourcesPath, "web")
    : path.resolve(app.getAppPath(), "..", "lorahworld-client", "out");
}

async function start(): Promise<BrowserWindow> {
  const options: DesktopOptions = parseDesktopOptions({
    argv: process.argv,
    env: process.env,
    isPackaged: app.isPackaged,
  });
  const dataDirectory: string = app.getPath("userData");
  const windowOptions = {
    fullscreen: resolveInitialFullscreen(options.fullscreen, await loadWindowState(dataDirectory)),
    devTools: options.devTools,
    onFullscreenChanged: (fullscreen: boolean): void => {
      void saveWindowState(dataDirectory, { fullscreen }).catch((e: unknown): void => {
        console.warn("[lorahworld] Could not remember the window's state:", e);
      });
    },
  };
  installApplicationMenu();
  if (options.devServerUrl !== null) {
    return await startDevServerApp({ ...windowOptions, devServerUrl: options.devServerUrl });
  }
  return await startStaticExportApp({
    ...windowOptions,
    webDirectory: options.webDirectory ?? defaultWebDirectory(),
    updateMode: detectUpdateMode(options.updates),
  });
}

if (!app.requestSingleInstanceLock()) {
  // The game is already running: its window comes forward instead
  app.quit();
} else {
  let mainWindow: BrowserWindow | null = null;

  app.on("second-instance", (): void => {
    if (mainWindow !== null && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
    }
  });

  // Nothing the app shows may embed another page with privileges of its own
  app.on("web-contents-created", (_event, contents): void => {
    contents.on("will-attach-webview", (event): void => event.preventDefault());
  });

  // The game is its window: closing it quits, on a Mac too
  app.on("window-all-closed", (): void => app.quit());

  void app
    .whenReady()
    .then(start)
    .then((window: BrowserWindow): void => {
      mainWindow = window;
    })
    .catch((e: unknown): void => {
      console.error("[lorahworld] The app could not start:", e);
      dialog.showErrorBox(
        "Lorahworld could not start",
        e instanceof Error ? e.message : String(e),
      );
      app.exit(1);
    });
}
