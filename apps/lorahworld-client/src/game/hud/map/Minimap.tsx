"use client";

import type { ReactNode } from "react";
import { cn } from "@schemavaults/ui";
import useMediaQuery from "@/hooks/useMediaQuery";
import useActiveGamepadFamily from "@/game/controls/gamepad/useActiveGamepadFamily";
import { resolveGamepadWording } from "@/game/controls/gamepad/gamepad-wording";
import OverheadTerrainCanvas from "./OverheadTerrainCanvas";

/** Side of the square minimap, in CSS pixels. */
export const MINIMAP_SIZE_PX = 176 as const satisfies number;

/** World units shown across the minimap. */
export const MINIMAP_WORLD_SPAN = 80 as const satisfies number;

/**
 * The minimap only fits comfortably on wide viewports — Tailwind's `lg`
 * breakpoint. Below it the component does not mount at all, so no canvas is
 * repainted for a hidden panel.
 */
export const MINIMAP_MEDIA_QUERY = "(min-width: 1024px)";

/**
 * The top-right minimap: the terrain around the player from above, north
 * up. M (a gamepad's map button) opens the same view full screen
 * (MapDialog).
 */
export default function Minimap(): ReactNode {
  const wideEnough: boolean = useMediaQuery(MINIMAP_MEDIA_QUERY);
  const gamepad = useActiveGamepadFamily();

  if (!wideEnough) {
    return null;
  }

  return (
    <section
      aria-label="Minimap"
      className={cn(
        "flex flex-col items-center gap-1",
        "rounded-lg border border-gray-400/60 bg-black/30 p-1 backdrop-blur-sm",
        "pointer-events-none select-none",
      )}
    >
      <OverheadTerrainCanvas
        widthPx={MINIMAP_SIZE_PX}
        heightPx={MINIMAP_SIZE_PX}
        worldSpan={MINIMAP_WORLD_SPAN}
        className="rounded"
      />
      <p className="text-[10px] leading-none text-white/70">
        {gamepad ? resolveGamepadWording("{map} opens the map", gamepad) : "M opens the map"}
      </p>
    </section>
  );
}
