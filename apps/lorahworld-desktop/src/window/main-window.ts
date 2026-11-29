// main-window.ts
//
// The game's window: one sandboxed page with no access to Node or to the
// app's own process, opened fullscreen (or as the player last left it).

import { BrowserWindow, type Session } from "electron";
import { isFullscreenToggle } from "./fullscreen-shortcut";

/** The client's page background (`LORAHWORLD_DARK_PALETTE.background`), shown until the first paint. */
export const WINDOW_BACKGROUND_COLOR = "#0b0e1a" as const;

export interface MainWindowOptions {
  /** The browser session the game's pages live in. */
  session: Session;
  fullscreen: boolean;
  /** Whether the developer tools may be opened. */
  devTools: boolean;
  /** Told whenever the window enters or leaves fullscreen. */
  onFullscreenChanged: (fullscreen: boolean) => void;
}

export function createMainWindow({
  session,
  fullscreen,
  devTools,
  onFullscreenChanged,
}: MainWindowOptions): BrowserWindow {
  const window = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 640,
    minHeight: 400,
    show: false,
    fullscreen,
    title: "Lorahworld",
    backgroundColor: WINDOW_BACKGROUND_COLOR,
    autoHideMenuBar: true,
    webPreferences: {
      session,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: false,
      devTools,
    },
  });

  window.once("ready-to-show", (): void => {
    window.show();
  });

  window.webContents.on("before-input-event", (event, input): void => {
    if (isFullscreenToggle(input, process.platform)) {
      event.preventDefault();
      window.setFullScreen(!window.isFullScreen());
    }
  });
  window.on("enter-full-screen", (): void => onFullscreenChanged(true));
  window.on("leave-full-screen", (): void => onFullscreenChanged(false));

  if (devTools) {
    window.webContents.openDevTools({ mode: "detach" });
  }
  return window;
}
