// lens-flare-visibility.ts
//
// The sun's visibility from the camera, kept from frame to frame: the rays
// of `lens-flare-occlusion.ts` are traced a couple a frame, round robin,
// and the share that get through is eased, so the flare swells and dies
// smoothly as the sun crosses an edge and the tracing costs the same every
// frame. The first frame the sun is in view again traces every ray at once
// and takes the answer outright — turning toward a hidden sun must not
// flash a flare that is not there.

import type { Vec3 } from "@/lib/CameraRaycast";
import {
  SUN_SAMPLE_OFFSETS,
  sunRayTransmittance,
  sunSampleDirection,
  type ILensFlareWorld,
} from "./lens-flare-occlusion";

/** Rays traced per frame once every sample is known. */
export const LENS_FLARE_RAYS_PER_FRAME = 2 as const satisfies number;
/** How fast the eased visibility follows the rays (per second). */
export const LENS_FLARE_EASE_PER_SECOND = 10 as const satisfies number;

export interface ILensFlareVisibility {
  /** What each ray last let through, in [0, 1]. */
  readonly samples: Float32Array;
  /** The next ray to trace. */
  next: number;
  /** Whether every sample has been traced since the sun came into view. */
  primed: boolean;
  /** The eased visibility, in [0, 1]. */
  value: number;
}

export function createLensFlareVisibility(): ILensFlareVisibility {
  return { samples: new Float32Array(SUN_SAMPLE_OFFSETS.length), next: 0, primed: false, value: 0 };
}

/** Forget the samples: the sun is out of view, and the next look starts afresh. */
export function resetLensFlareVisibility(state: ILensFlareVisibility): void {
  state.primed = false;
  state.value = 0;
}

const direction: [number, number, number] = [0, 0, 0];

function mean(samples: Float32Array): number {
  let sum: number = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i]!;
  }
  return sum / samples.length;
}

/**
 * Trace this frame's rays from `origin` toward the sun (unit vector `sun`,
 * its disc `angular_radius` radians in radius) and ease the visibility
 * over `delta` seconds. Returns it.
 */
export function advanceLensFlareVisibility(
  state: ILensFlareVisibility,
  origin: Vec3,
  sun: Vec3,
  angular_radius: number,
  world: ILensFlareWorld,
  delta: number,
): number {
  const count: number = state.samples.length;
  const rays: number = state.primed ? Math.min(LENS_FLARE_RAYS_PER_FRAME, count) : count;
  for (let i = 0; i < rays; i++) {
    const index: number = state.next % count;
    state.samples[index] = sunRayTransmittance(
      origin,
      sunSampleDirection(sun, index, angular_radius, direction),
      world,
    );
    state.next = (index + 1) % count;
  }
  const target: number = mean(state.samples);
  if (!state.primed) {
    state.primed = true;
    state.value = target;
    return target;
  }
  const blend: number = 1 - Math.exp(-LENS_FLARE_EASE_PER_SECOND * Math.max(0, delta));
  state.value += (target - state.value) * blend;
  return state.value;
}
