"use client";

import type { ReactNode } from "react";
import useDungeonStatusStore from "@/stores/useDungeonStatusStore";
import { describeDungeonStatus } from "./dungeon-status";

/**
 * Top-centre banner while the player is in a dungeon: its name, who must
 * die when that is not everyone (a boss), and how far along its objective
 * is, turning gold once the rift out has opened. Nothing outside dungeons.
 */
export function DungeonStatusPanel(): ReactNode {
  const status = useDungeonStatusStore((state) => state.status);
  if (!status) {
    return null;
  }
  const view = describeDungeonStatus(status);
  return (
    <div
      className="absolute top-3 left-1/2 -translate-x-1/2 flex w-64 flex-col items-center gap-1 rounded bg-black/60 px-3 py-2 text-white pointer-events-none select-none"
      aria-live="polite"
    >
      <p className="text-sm font-bold tracking-wide">{view.title}</p>
      {view.objective_label && (
        <p className="text-xs font-semibold text-red-300">{view.objective_label}</p>
      )}
      <div
        role="progressbar"
        aria-label={view.objective_label ?? "Monsters slain"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(view.fraction * 100)}
        className="h-2 w-full overflow-hidden rounded-full border border-gray-400/60 bg-black/40"
      >
        <div
          className={
            view.cleared
              ? "h-full rounded-full bg-amber-400 transition-[width] duration-300"
              : "h-full rounded-full bg-red-600 transition-[width] duration-300"
          }
          style={{ width: `${view.fraction * 100}%` }}
        />
      </div>
      <p className={view.cleared ? "text-xs text-amber-300" : "text-xs text-white/80"}>
        {view.progress_label}
      </p>
    </div>
  );
}

export default DungeonStatusPanel;
