"use client";

// WorldArrivalDirector.tsx
//
// Runs the arrival into the world (see `arrival-timeline.ts`). Mounted with
// the game view, under the loading screen: it holds the arrival at its
// start there (the camera at the high shot, the mist and the iris closed,
// the HUD and the soundscape held back, the audio graph made ready for the
// chime), starts its clock the moment the
// loading screen begins to fade off the drawn world (the `worldView`
// loading flag, `world-view/`) with the arrival chime and the soundscape
// swelling up, then, while it runs, lets the HUD in and settles on cue —
// and rushes the rest when the player presses something or is hit. A
// world swap remounts the game view, so every world entered is arrived in.
// Renders nothing; the camera, the atmosphere and the HUD read the store.

import { useEffect, useLayoutEffect } from "react";
import useGameLoadingState from "@/hooks/useGameLoadingState";
import useWorldArrivalStore, { getWorldArrivalLook } from "@/stores/useWorldArrivalStore";
import useLocalPlayerCombatStore from "@/stores/useLocalPlayerCombatStore";
import { playSoundEffectNow, prepareGameAudio } from "@/game/audio/GameAudioPlayer";
import {
  holdAmbienceForArrival,
  releaseAmbienceFromArrival,
  swellAmbienceOnArrival,
} from "@/game/audio/game-audio-graph";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

function rushArrival(): void {
  useWorldArrivalStore.getState().rush(performance.now());
}

/** A fresh press (not a held key repeating — the player walking on through a portal) rushes the arrival. */
function rushOnKey(event: KeyboardEvent): void {
  if (!event.repeat) {
    rushArrival();
  }
}

export default function WorldArrivalDirector(): null {
  const viewShown: boolean = useGameLoadingState().worldView;
  const phase = useWorldArrivalStore((store) => store.phase);

  // Under the loading screen: hold everything at the start
  useLayoutEffect(() => {
    useWorldArrivalStore.getState().prepare(prefersReducedMotion());
    holdAmbienceForArrival();
    return (): void => {
      useWorldArrivalStore.getState().settle();
      releaseAmbienceFromArrival();
    };
  }, []);

  // Still under the loading screen: make the audio graph (and, as its
  // buffers fill, the soundscape and the music, held silent) now, rather
  // than have the arrival's chime make it in the swoop's first frames
  useEffect(() => {
    prepareGameAudio();
  }, []);

  // The loading screen began to fade off the drawn world: arrive
  useEffect(() => {
    if (!viewShown || useWorldArrivalStore.getState().phase !== "pending") {
      return;
    }
    useWorldArrivalStore.getState().begin(performance.now());
    swellAmbienceOnArrival();
    playSoundEffectNow("world_arrival");
  }, [viewShown]);

  // While arriving: the HUD in and the end on cue, rushed by a press or a hit
  useEffect(() => {
    if (phase !== "arriving") {
      return;
    }
    let frame: number = 0;
    const follow = (): void => {
      const look = getWorldArrivalLook();
      const store = useWorldArrivalStore.getState();
      if (look.hud) {
        store.revealHud();
      }
      if (look.done) {
        store.settle();
        return;
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    window.addEventListener("keydown", rushOnKey);
    window.addEventListener("pointerdown", rushArrival);
    const stopWatchingHits = useLocalPlayerCombatStore.subscribe((state, previous) => {
      if (state.lastDamagedAtMs !== previous.lastDamagedAtMs) {
        rushArrival();
      }
    });
    return (): void => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", rushOnKey);
      window.removeEventListener("pointerdown", rushArrival);
      stopWatchingHits();
    };
  }, [phase]);

  return null;
}
