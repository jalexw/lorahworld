"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import { useShallow } from "zustand/react/shallow";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import { getBreathBubbles, type BreathBubble } from "./breath-bubbles";

interface BreathBarProps {
  /** Whose breath to draw (the controlled player's). */
  uid: string;
}

const BUBBLE_CLASS_NAMES: Record<BreathBubble, string> = {
  full: "border-sky-100 bg-sky-300/80",
  popping: "scale-75 border-sky-100/80 bg-sky-200/40",
  burst: "scale-50 border-sky-100/25 bg-transparent",
};

/**
 * The player's breath while their head is under water: a row of bubbles,
 * one per second, bursting as the breath runs out (see `breath-bubbles.ts`).
 * Hidden while the breath is full — it only rides on the state broadcast
 * while the player is holding (or getting back) their breath.
 */
export function BreathBar({ uid }: BreathBarProps): ReactElement | null {
  // The breath drains on every broadcast under water: re-render when a
  // bubble changes (or the whole seconds announced to screen readers), not
  // 40 times a second — the bubbles are compared one by one
  const bubbles: BreathBubble[] | null = usePlayerStatesStore(
    useShallow((state) => getBreathBubbles(state.player_states[uid]?.breath)),
  );
  const seconds: number | undefined = usePlayerStatesStore((state) => {
    const breath = state.player_states[uid]?.breath;
    return breath === undefined ? undefined : Math.ceil(breath);
  });
  if (!bubbles) {
    return null;
  }
  return (
    <div
      role="meter"
      aria-label="Breath"
      aria-valuemin={0}
      aria-valuenow={seconds}
      title="Breath: surface before it runs out, or you will drown"
      className="flex h-2.5 w-40 flex-row items-center gap-0.5"
    >
      {bubbles.map((bubble, index) => (
        <span
          key={index}
          className={cn(
            "size-2.5 rounded-full border transition-transform duration-200",
            BUBBLE_CLASS_NAMES[bubble],
          )}
        />
      ))}
    </div>
  );
}

export default BreathBar;
