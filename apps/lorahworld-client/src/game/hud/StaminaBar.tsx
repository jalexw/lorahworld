"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import { useShallow } from "zustand/react/shallow";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import { getStaminaBarFill, type StaminaBarFill } from "./stamina-bar";

interface StaminaBarProps {
  /** Whose stamina to draw (the controlled player's). */
  uid: string;
}

/**
 * The player's sprint stamina: drains while they sprint, refills otherwise.
 * It rides on the server's movement broadcast (the client predicts it for
 * movement, but a bar lagging a tick behind is indistinguishable), so the
 * bar only re-renders when the stamina actually changes.
 */
export function StaminaBar({ uid }: StaminaBarProps): ReactElement {
  const { stamina, max_stamina, stamina_exhausted } = usePlayerMovementsStore(
    useShallow((state) => {
      const current = state.player_positions[uid];
      return {
        stamina: current?.stamina,
        max_stamina: current?.max_stamina,
        stamina_exhausted: current?.stamina_exhausted ?? false,
      };
    }),
  );
  const fill: StaminaBarFill | null =
    stamina !== undefined && max_stamina !== undefined
      ? getStaminaBarFill(stamina, max_stamina, stamina_exhausted)
      : null;
  const label: string | null =
    stamina !== undefined && max_stamina !== undefined
      ? `${Math.round(stamina)} / ${Math.round(max_stamina)}`
      : null;

  return (
    <div
      role="progressbar"
      aria-label="Stamina"
      aria-valuemin={0}
      aria-valuemax={max_stamina}
      aria-valuenow={stamina}
      aria-valuetext={
        label ? (stamina_exhausted ? `${label}, exhausted` : label) : undefined
      }
      title={stamina_exhausted ? "Exhausted: recovering before you can sprint again" : "Stamina"}
      className={cn(
        "h-1.5 w-40 overflow-hidden rounded-full",
        "border border-gray-400/60 bg-black/40",
      )}
    >
      {fill && (
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-200",
            fill.colorClassName,
          )}
          style={{ width: `${fill.fraction * 100}%` }}
        />
      )}
    </div>
  );
}

export default StaminaBar;
