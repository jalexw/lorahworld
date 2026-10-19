"use client";

import { useLayoutEffect, useRef, type ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import { useShallow } from "zustand/react/shallow";
import usePlayerMovementsStore, {
  type PlayerMovementsStoreItem,
} from "@/stores/usePlayerMovementsStore";
import { getStaminaBarReadout, staminaBarColorClassName } from "./stamina-bar";

interface StaminaBarProps {
  /** Whose stamina to draw (the controlled player's). */
  uid: string;
}

/**
 * The player's sprint stamina: drains while they sprint, refills otherwise.
 * It rides on the server's movement broadcast (the client predicts it for
 * movement, but a bar lagging a tick behind is indistinguishable). While a
 * sprint drains it the stamina changes on every broadcast — 40 a second —
 * so the fill and its readout are written straight to the DOM from a store
 * subscription, and only when their rounded values change; the component
 * re-renders only when the bar appears or its colour (exhaustion) flips.
 */
export function StaminaBar({ uid }: StaminaBarProps): ReactElement {
  const { known, exhausted } = usePlayerMovementsStore(
    useShallow((state) => {
      const current = state.player_positions[uid];
      return {
        known: current?.stamina !== undefined && current.max_stamina !== undefined,
        exhausted: current?.stamina_exhausted ?? false,
      };
    }),
  );
  const barRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    let shown: string | null = null;
    const show = (current: PlayerMovementsStoreItem | undefined): void => {
      const bar = barRef.current;
      if (!bar || current?.stamina === undefined || current.max_stamina === undefined) {
        return;
      }
      const readout = getStaminaBarReadout(
        current.stamina,
        current.max_stamina,
        current.stamina_exhausted ?? false,
      );
      const key = `${readout.width_percent}|${readout.valuetext}`;
      if (key === shown) {
        return;
      }
      shown = key;
      bar.setAttribute("aria-valuemax", String(current.max_stamina));
      bar.setAttribute("aria-valuenow", String(Math.round(current.stamina)));
      bar.setAttribute("aria-valuetext", readout.valuetext);
      if (fillRef.current) {
        fillRef.current.style.width = `${readout.width_percent}%`;
      }
    };
    show(usePlayerMovementsStore.getState().player_positions[uid]);
    return usePlayerMovementsStore.subscribe((state) => state.player_positions[uid], show);
  }, [uid, known, exhausted]);

  return (
    <div
      ref={barRef}
      role="progressbar"
      aria-label="Stamina"
      aria-valuemin={0}
      title={exhausted ? "Exhausted: recovering before you can sprint again" : "Stamina"}
      className={cn(
        "h-1.5 w-40 overflow-hidden rounded-full",
        "border border-gray-400/60 bg-black/40",
      )}
    >
      {known && (
        <div
          ref={fillRef}
          className={cn(
            "h-full rounded-full transition-[width] duration-200",
            staminaBarColorClassName(exhausted),
          )}
        />
      )}
    </div>
  );
}

export default StaminaBar;
