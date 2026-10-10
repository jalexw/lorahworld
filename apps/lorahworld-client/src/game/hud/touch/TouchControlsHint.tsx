"use client";

import type { ReactNode } from "react";
import useTouchInputStore from "@/stores/useTouchInputStore";

/**
 * One line on how the touch controls work, shown until the player first
 * pushes the stick or drags the view (the counterpart of the mouse-look
 * hint shown until the pointer is locked).
 */
export default function TouchControlsHint(): ReactNode {
  const interacted: boolean = useTouchInputStore((state) => state.interacted);
  if (interacted) {
    return null;
  }
  return (
    <div className="pointer-events-none absolute left-1/2 top-[max(10rem,calc(env(safe-area-inset-top)+10rem))] sm:top-[max(6.5rem,calc(env(safe-area-inset-top)+6.5rem))] z-10 -translate-x-1/2 select-none rounded bg-black/50 px-3 py-1 text-center text-xs text-white/90">
      Drag the view to look around · the stick walks (push to the rim to run) · Attack uses your item, Use places or opens
    </div>
  );
}
