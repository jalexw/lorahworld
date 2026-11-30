// guard-main-window.ts
//
// Keeps the game's window on the app's own pages (see navigation-policy.ts):
// the auth server opens in the sign-in window, the site's downloads page goes
// to the updater, any other web link to the player's browser, and nothing
// else at all.

import { shell, type BrowserWindow, type Session } from "electron";
import { openSignInWindow } from "../auth/sign-in-window";
import { classifyMainWindowNavigation, type NavigationOrigins } from "./navigation-policy";

export interface MainWindowGuardOptions {
  window: BrowserWindow;
  origins: NavigationOrigins;
  /** The browser session the sign-in pages get. */
  signInSession: Session;
  /** A link to the site's downloads page: the updater's to answer. */
  onDownloadsRequested: () => void;
}

export function guardMainWindow({
  window,
  origins,
  signInSession,
  onDownloadsRequested,
}: MainWindowGuardOptions): void {
  let signInWindow: BrowserWindow | null = null;

  const signIn = (url: string): void => {
    if (signInWindow !== null && !signInWindow.isDestroyed()) {
      // One sign-in at a time: the newer request takes the open window
      void signInWindow.loadURL(url).catch((): void => {});
      signInWindow.focus();
      return;
    }
    signInWindow = openSignInWindow({
      parent: window,
      session: signInSession,
      url,
      origins,
      onReturnToApp: (appUrl: string): void => {
        signInWindow = null;
        if (!window.isDestroyed()) {
          void window.loadURL(appUrl);
          window.focus();
        }
      },
      onCancelled: (): void => {
        signInWindow = null;
        // The game's window is still on the page that started the sign-in,
        // waiting for an answer that will not come: back to the title screen
        if (!window.isDestroyed()) {
          void window.loadURL(`${origins.appOrigin}/`);
        }
      },
    });
  };

  /** Sends a navigation where it belongs; true if the window itself may make it. */
  const route = (url: string): boolean => {
    switch (classifyMainWindowNavigation(url, origins)) {
      case "app":
        return true;
      case "sign-in":
        signIn(url);
        return false;
      case "downloads":
        onDownloadsRequested();
        return false;
      case "external":
        void shell.openExternal(url);
        return false;
      case "deny":
        return false;
    }
  };

  const { webContents } = window;
  webContents.on("will-navigate", (event): void => {
    if (!route(event.url)) {
      event.preventDefault();
    }
  });
  webContents.on("will-redirect", (event): void => {
    if (event.isMainFrame && !route(event.url)) {
      event.preventDefault();
    }
  });
  // The game is one window: a link that asks for a new one goes where its
  // address belongs, and an app page asking for a second copy of the app
  // (and a second connection to the game server) gets nothing
  webContents.setWindowOpenHandler(({ url }) => {
    if (classifyMainWindowNavigation(url, origins) !== "app") {
      route(url);
    }
    return { action: "deny" };
  });
}
