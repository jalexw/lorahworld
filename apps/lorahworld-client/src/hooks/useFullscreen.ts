"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  enterGameFullscreen,
  exitGameFullscreen,
  isFullscreenActive,
  isFullscreenSupported,
  subscribeToFullscreenChanges,
} from "@/lib/fullscreen";

export interface IFullscreenControls {
  /** Whether this browser can show the page fullscreen (false on iPhones and during SSR). */
  supported: boolean;
  /** Whether the page is fullscreen right now. */
  active: boolean;
  /** Go fullscreen (from a tap or click handler — browsers need the gesture). */
  enter: () => void;
  exit: () => void;
  toggle: () => void;
}

function subscribeToNothing(): () => void {
  return (): void => undefined;
}

function unsupportedOnTheServer(): boolean {
  return false;
}

/**
 * The page's fullscreen state and the controls over it (see lib/fullscreen.ts),
 * re-rendering as the browser enters and leaves fullscreen — by the game's
 * own buttons, or by the player pressing Esc.
 */
export default function useFullscreen(): IFullscreenControls {
  const active: boolean = useSyncExternalStore(
    subscribeToFullscreenChanges,
    isFullscreenActive,
    unsupportedOnTheServer,
  );
  // Support never changes while the page lives; the server render says no
  const supported: boolean = useSyncExternalStore(
    subscribeToNothing,
    isFullscreenSupported,
    unsupportedOnTheServer,
  );
  const enter = useCallback((): void => {
    void enterGameFullscreen();
  }, []);
  const exit = useCallback((): void => {
    void exitGameFullscreen();
  }, []);
  const toggle = useCallback((): void => {
    if (isFullscreenActive()) {
      void exitGameFullscreen();
    } else {
      void enterGameFullscreen();
    }
  }, []);
  return { supported, active, enter, exit, toggle };
}
