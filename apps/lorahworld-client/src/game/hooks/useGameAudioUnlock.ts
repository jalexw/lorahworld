"use client";

import { useEffect } from "react";
import {
  isGameAudioRunning,
  resumeGameAudio,
} from "@/game/audio/GameAudioPlayer";

/**
 * Browsers refuse to produce audio until the page sees a user gesture, so
 * the shared game AudioContext may begin life "suspended". This hook resumes
 * it from the first qualifying gesture — any click or key press counts, and
 * a player always clicks to lock the pointer (and moves with the keyboard)
 * before combat can happen — so sounds are already unlocked by the time the
 * first one plays.
 */
export default function useGameAudioUnlock(): void {
  useEffect(() => {
    function unlock(): void {
      if (isGameAudioRunning()) {
        return;
      }
      resumeGameAudio();
    }

    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return function unsubscribe(): void {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);
}
