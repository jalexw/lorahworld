"use client";

import { useSyncExternalStore } from "react";
import { isDesktopAppUserAgent } from "@/lib/desktop-app";

function subscribeToNothing(): () => void {
  return (): void => undefined;
}

function readIsDesktopApp(): boolean {
  return typeof navigator !== "undefined" && isDesktopAppUserAgent(navigator.userAgent);
}

function notOnTheServer(): boolean {
  return false;
}

/**
 * Whether the page runs inside the desktop app (see lib/desktop-app.ts).
 * False during server rendering and before hydration: the same pages are
 * also the website's.
 */
export default function useIsDesktopApp(): boolean {
  // The user agent never changes while the page lives
  return useSyncExternalStore(subscribeToNothing, readIsDesktopApp, notOnTheServer);
}
