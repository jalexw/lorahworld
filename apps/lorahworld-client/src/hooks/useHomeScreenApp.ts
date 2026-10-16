"use client";

import { useSyncExternalStore } from "react";
import useMediaQuery from "@/hooks/useMediaQuery";
import {
  HOME_SCREEN_APP_DISPLAY_MODE_MEDIA_QUERY,
  isHomeScreenApp,
} from "@/lib/home-screen-app";

function subscribeToNothing(): () => void {
  return (): void => undefined;
}

function readNavigatorStandalone(): boolean | undefined {
  if (typeof navigator === "undefined") {
    return undefined;
  }
  return (navigator as Navigator & { standalone?: boolean }).standalone;
}

function unknownOnTheServer(): undefined {
  return undefined;
}

/**
 * Whether the game was opened from its home screen icon (see
 * lib/home-screen-app.ts). False during server rendering and before
 * hydration, like the phone-size query the offers also wait on.
 */
export default function useHomeScreenApp(): boolean {
  const displayModeMatches: boolean = useMediaQuery(
    HOME_SCREEN_APP_DISPLAY_MODE_MEDIA_QUERY,
  );
  // The flag never changes while the page lives
  const navigatorStandalone: boolean | undefined = useSyncExternalStore(
    subscribeToNothing,
    readNavigatorStandalone,
    unknownOnTheServer,
  );
  return isHomeScreenApp({ navigatorStandalone, displayModeMatches });
}
