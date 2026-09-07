"use client";

// RainRenderer.tsx
//
// Falling rain as a cloud of short streaks around the camera. The streaks
// live in a box that follows the camera every frame (rain has no fixed
// position in the world, so it never needs to know where the player is)
// and wrap from the bottom of the box back to the top as they fall. The
// atmosphere hands in a 0..1 intensity that eases up when the weather turns
// to rain and back down when it clears; the streaks fade with it and the
// whole object is hidden at zero so a dry world costs nothing to draw.

import { useMemo, useRef, type ReactElement, type RefObject } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  LineBasicMaterial,
  LineSegments,
} from "three";

extend({ LineSegments, LineBasicMaterial });

/** How many rain streaks fall around the camera at full intensity. */
export const RAIN_STREAK_COUNT = 900 as const satisfies number;
/** Half-width of the rain box around the camera (world units). */
export const RAIN_BOX_HALF_EXTENT = 14 as const satisfies number;
/** Streaks fall from this far above the camera... */
export const RAIN_BOX_TOP = 18 as const satisfies number;
/** ...down to this far below it before wrapping back to the top. */
export const RAIN_BOX_BOTTOM = -6 as const satisfies number;
/** Fall speed in world units per second. */
export const RAIN_FALL_SPEED = 22 as const satisfies number;
/** Length of each streak (world units), stretched along the fall. */
export const RAIN_STREAK_LENGTH = 0.6 as const satisfies number;
/** Streak opacity at full intensity. */
export const RAIN_MAX_OPACITY = 0.45 as const satisfies number;
const RAIN_COLOR = "#b9cfe6" as const satisfies string;

export interface RainRendererProps {
  /** 0 = dry, 1 = full rain; eased by the atmosphere so rain fades in and out. */
  intensityRef: RefObject<number>;
}

/**
 * Seeded, deterministic offsets so the streak cloud looks the same on every
 * mount (and in tests) without pulling Math.random into render.
 */
export function seededRainOffsets(count: number): Float32Array {
  const offsets = new Float32Array(count * 3);
  let seed: number = 0x9e3779b9;
  const next = (): number => {
    // xorshift32
    seed ^= seed << 13;
    seed >>>= 0;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    seed >>>= 0;
    return seed / 0x100000000;
  };
  for (let i = 0; i < count; i++) {
    offsets[i * 3] = (next() * 2 - 1) * RAIN_BOX_HALF_EXTENT;
    offsets[i * 3 + 1] = RAIN_BOX_BOTTOM + next() * (RAIN_BOX_TOP - RAIN_BOX_BOTTOM);
    offsets[i * 3 + 2] = (next() * 2 - 1) * RAIN_BOX_HALF_EXTENT;
  }
  return offsets;
}

function RainRenderer({ intensityRef }: RainRendererProps): ReactElement {
  const linesRef = useRef<LineSegments>(null);
  const materialRef = useRef<LineBasicMaterial>(null);
  // Streak offsets relative to the camera; y is advanced every frame.
  const offsets = useMemo(() => seededRainOffsets(RAIN_STREAK_COUNT), []);
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    // Two vertices per streak: the head and the tail above it.
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(RAIN_STREAK_COUNT * 2 * 3), 3),
    );
    return g;
  }, []);

  useFrame(({ camera }, delta) => {
    const lines = linesRef.current;
    const material = materialRef.current;
    if (!lines || !material) {
      return;
    }
    const intensity: number = Math.min(1, Math.max(0, intensityRef.current ?? 0));
    if (intensity <= 0.005) {
      lines.visible = false;
      return;
    }
    lines.visible = true;
    material.opacity = RAIN_MAX_OPACITY * intensity;
    lines.position.copy(camera.position);

    // Only a share of the streaks fall while the rain is easing in/out.
    const activeCount: number = Math.ceil(RAIN_STREAK_COUNT * intensity);
    const positions = geometry.getAttribute("position") as BufferAttribute;
    const array = positions.array as Float32Array;
    const fall: number = RAIN_FALL_SPEED * delta;
    for (let i = 0; i < RAIN_STREAK_COUNT; i++) {
      let y: number = offsets[i * 3 + 1]! - fall;
      if (y < RAIN_BOX_BOTTOM) {
        y += RAIN_BOX_TOP - RAIN_BOX_BOTTOM;
      }
      offsets[i * 3 + 1] = y;
      const x: number = offsets[i * 3]!;
      const z: number = offsets[i * 3 + 2]!;
      const base: number = i * 6;
      if (i < activeCount) {
        array[base] = x;
        array[base + 1] = y;
        array[base + 2] = z;
        array[base + 3] = x;
        array[base + 4] = y + RAIN_STREAK_LENGTH;
        array[base + 5] = z;
      } else {
        // Collapse inactive streaks to a zero-length segment: nothing drawn.
        array[base] = array[base + 3] = x;
        array[base + 1] = array[base + 4] = y;
        array[base + 2] = array[base + 5] = z;
      }
    }
    positions.needsUpdate = true;
  });

  return (
    <lineSegments ref={linesRef} geometry={geometry} frustumCulled={false} visible={false}>
      <lineBasicMaterial
        ref={materialRef}
        color={RAIN_COLOR}
        transparent
        opacity={0}
        depthWrite={false}
      />
    </lineSegments>
  );
}

export { RainRenderer };
export default RainRenderer;
