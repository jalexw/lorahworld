// sign-in-window.ts
//
// The window the player signs in with. Signing in happens on the auth
// server's own pages, which the game's window never loads: they open here,
// in a browser session of their own that shares nothing with the game's (no
// page of another site ever runs beside the player's session). The moment
// the auth server sends the player back to one of the app's pages — the
// `/auth/authorize` callback carrying the authorization code — the window
// closes and hands that address to the game's window.

import { BrowserWindow, dialog, type Session } from "electron";
import {
  classifySignInWindowNavigation,
  type NavigationOrigins,
} from "../navigation/navigation-policy";
import { WINDOW_BACKGROUND_COLOR } from "../window/main-window";

export interface SignInWindowOptions {
  /** The game's window, which the sign-in window sits over. */
  parent: BrowserWindow;
  /** The browser session of the sign-in pages (not the game's). */
  session: Session;
  /** The auth server address the game's page asked to open. */
  url: string;
  origins: NavigationOrigins;
  /** The auth server sent the player to this page of the app. */
  onReturnToApp: (url: string) => void;
  /** The window was closed, or the sign-in page could not be reached. */
  onCancelled: () => void;
}

/** Chromium's error code for a load given up on purpose (a navigation the guard stopped). */
const ERR_ABORTED = -3 as const;

export function openSignInWindow({
  parent,
  session,
  url,
  origins,
  onReturnToApp,
  onCancelled,
}: SignInWindowOptions): BrowserWindow {
  const window = new BrowserWindow({
    parent,
    // A sheet on a Mac would hang from a fullscreen game window's top edge
    modal: process.platform !== "darwin",
    width: 520,
    height: 760,
    minWidth: 360,
    minHeight: 480,
    title: "Sign in — Lorahworld",
    backgroundColor: WINDOW_BACKGROUND_COLOR,
    autoHideMenuBar: true,
    webPreferences: {
      session,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      devTools: false,
    },
  });

  let finished = false;
  const returnToApp = (appUrl: string): void => {
    if (finished) {
      return;
    }
    finished = true;
    onReturnToApp(appUrl);
    window.destroy();
  };

  /** Lets a navigation of the sign-in through, or stops it — ending the sign-in if it is back at the app. */
  const guard = (target: string, stop: () => void): void => {
    const navigation = classifySignInWindowNavigation(target, origins);
    if (navigation === "continue") {
      return;
    }
    stop();
    if (navigation === "return-to-app") {
      returnToApp(target);
    }
  };
  const { webContents } = window;
  webContents.on("will-navigate", (event): void => {
    guard(event.url, (): void => event.preventDefault());
  });
  webContents.on("will-redirect", (event): void => {
    if (event.isMainFrame) {
      guard(event.url, (): void => event.preventDefault());
    }
  });
  // There are no popups: a page of the sign-in opening another (an identity
  // provider's) continues in this window
  webContents.setWindowOpenHandler(({ url: target }) => {
    const navigation = classifySignInWindowNavigation(target, origins);
    if (navigation === "return-to-app") {
      returnToApp(target);
    } else if (navigation === "continue") {
      void window.loadURL(target).catch((): void => {});
    }
    return { action: "deny" };
  });

  webContents.on(
    "did-fail-load",
    (_event, errorCode, errorDescription, _validatedUrl, isMainFrame): void => {
      if (!isMainFrame || errorCode === ERR_ABORTED || finished) {
        return;
      }
      // Electron shows a blank page for a failed load; say what happened
      finished = true;
      window.destroy();
      void dialog
        .showMessageBox(parent, {
          type: "error",
          title: "Lorahworld",
          message: "The sign-in page could not be reached.",
          detail: `${errorDescription} (${errorCode}). Check your connection and try again.`,
        })
        .finally(onCancelled);
    },
  );

  window.on("closed", (): void => {
    if (!finished) {
      finished = true;
      onCancelled();
    }
  });

  void window.loadURL(url).catch((): void => {
    // Reported by did-fail-load; a navigation the guard stopped also lands here
  });
  return window;
}
