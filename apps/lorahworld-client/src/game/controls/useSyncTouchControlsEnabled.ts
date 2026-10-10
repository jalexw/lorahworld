"use client";

import { useEffect } from "react";
import useMediaQuery from "@/hooks/useMediaQuery";
import {
  COARSE_POINTER_MEDIA_QUERY,
  resolveTouchControlsEnabled,
} from "@/lib/InputDevice";
import useTouchControlsPreferenceStore from "@/stores/useTouchControlsPreferenceStore";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import useTouchInputStore from "@/stores/useTouchInputStore";

/**
 * Keeps `useTouchControlsStore.enabled` — what the controls and the HUD
 * read — in step with the player's preference and the device's primary
 * pointer (a coarse one is a finger). Mounted once, by the HUD. Turning the
 * touch controls off lets go of anything they held, and so does losing the
 * page (a finger lifted while the tab was hidden never reports its lift),
 * the way the keyboard releases its keys.
 */
export default function useSyncTouchControlsEnabled(): boolean {
  const preference = useTouchControlsPreferenceStore((state) => state.preference);
  const coarsePointer: boolean = useMediaQuery(COARSE_POINTER_MEDIA_QUERY);
  const enabled: boolean = resolveTouchControlsEnabled(preference, coarsePointer);
  const setEnabled = useTouchControlsStore((state) => state.setEnabled);

  useEffect(() => {
    setEnabled(enabled);
    if (!enabled) {
      useTouchInputStore.getState().release();
    }
  }, [enabled, setEnabled]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    function release(): void {
      useTouchInputStore.getState().release();
    }
    function handleVisibilityChange(): void {
      if (document.visibilityState === "hidden") {
        release();
      }
    }
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      release();
    };
  }, [enabled]);

  useEffect(
    () => (): void => {
      setEnabled(false);
    },
    [setEnabled],
  );

  return enabled;
}
