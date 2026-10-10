"use client";

import type { ReactNode } from "react";
import { useAimEngaged } from "@/game/controls/aim-engaged";

/**
 * A minimal center-screen crosshair, shown only while the aim is engaged —
 * the pointer locked, or the touch controls on (see aim-engaged.ts) — when
 * clicks and the action buttons swing the equipped weapon or cast at
 * what's under the dot.
 * Both view modes aim through it: the third-person camera looks down the
 * character's aim ray rather than at the character, so screen centre is what
 * a cast flies at there too.
 */
export default function Crosshair(): ReactNode {
  const engaged: boolean = useAimEngaged();

  if (!engaged) {
    return null;
  }

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none"
    >
      <div className="h-1.5 w-1.5 rounded-full bg-white/80 shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
    </div>
  );
}
