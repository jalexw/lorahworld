"use client";

import { useEffect, useState, type PropsWithChildren, type ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import useWorldArrivalStore from "@/stores/useWorldArrivalStore";
import { ARRIVAL_HUD_FADE_MS } from "@/game/world-arrival/arrival-timeline";

/**
 * Holds the HUD back while the player arrives in the world, so the world is
 * the first thing seen, and fades it in as the camera comes down
 * (`world-arrival/`). While hidden or fading the HUD sits in a layer over
 * the view that lets every click and touch through to the canvas — taking
 * the pointer lock, and rushing the rest of the arrival; once in, the
 * wrapper is `display: contents`, so the HUD lays out and takes input
 * exactly as it would without it. The wrapper element never changes, so
 * nothing under it remounts.
 */
export default function ArrivalHudReveal({ children }: PropsWithChildren): ReactElement {
  const revealed: boolean = useWorldArrivalStore((store) => store.hud_revealed);
  const [fadedIn, setFadedIn] = useState<boolean>(revealed);
  // Held back again (a new arrival): hide at once
  if (!revealed && fadedIn) {
    setFadedIn(false);
  }

  // A timer rather than `transitionend`, which never comes with reduced motion
  useEffect(() => {
    if (!revealed || fadedIn) {
      return;
    }
    const timer = setTimeout(() => setFadedIn(true), ARRIVAL_HUD_FADE_MS);
    return (): void => clearTimeout(timer);
  }, [revealed, fadedIn]);

  return (
    <div
      className={cn(
        fadedIn
          ? "contents"
          : "pointer-events-none absolute inset-0 transition-opacity ease-out motion-reduce:transition-none",
      )}
      style={
        fadedIn ? undefined : { opacity: revealed ? 1 : 0, transitionDuration: `${ARRIVAL_HUD_FADE_MS}ms` }
      }
    >
      {children}
    </div>
  );
}
