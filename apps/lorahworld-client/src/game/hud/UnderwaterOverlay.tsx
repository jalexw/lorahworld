"use client";

import type { ReactElement } from "react";
import useUnderwaterStore from "@/game/stores/useUnderwaterStore";

/**
 * Tints the view blue-green, darkening towards the edges, while the camera
 * is under the water (the water effects track that per frame).
 */
export function UnderwaterOverlay(): ReactElement | null {
  const underwater: boolean = useUnderwaterStore((state) => state.underwater);
  if (!underwater) {
    return null;
  }
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          "radial-gradient(ellipse at center, rgba(30, 140, 170, 0.32) 0%, rgba(8, 48, 96, 0.62) 100%)",
      }}
    />
  );
}

export default UnderwaterOverlay;
