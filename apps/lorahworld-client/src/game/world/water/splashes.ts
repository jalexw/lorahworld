// splashes.ts
//
// Where bodies break the water's surface, frame by frame: a *plunge* when
// one drops in from above fast enough, a *wade* every so often while one
// moves through water shallow enough that it is not wholly under, and a
// *stroke* every so often while a swimmer swims along at the surface. The
// splash effects (spray, ripples, the sound) are spawned from what this
// reports. Pure: the caller hands in each body's position this frame and
// the water sampler, and keeps the tracker between frames.

import type { TWaterLevelSampler } from "@lorahworld/common/TerrainGeometry";

/** How fast a body must be falling as it reaches the water to plunge in. */
export const SPLASH_PLUNGE_MIN_SPEED = 2.5 as const satisfies number;

/** A body wading leaves a splash this often, while it keeps moving. */
export const SPLASH_WADE_INTERVAL_SECONDS = 0.32 as const satisfies number;

/** How fast a body must move across the water to splash as it wades. */
export const SPLASH_WADE_MIN_SPEED = 1.2 as const satisfies number;

/** Water deeper than this over a body's feet hides its wading (it is under, not wading). */
export const SPLASH_WADE_MAX_DEPTH = 2 as const satisfies number;

/** A swimmer swimming along strokes this often (about twice a breaststroke). */
export const SPLASH_STROKE_INTERVAL_SECONDS = 0.55 as const satisfies number;

/** How fast a swimmer must move to splash with its strokes. */
export const SPLASH_STROKE_MIN_SPEED = 0.8 as const satisfies number;

/** A swimmer whose feet are deeper than this under the surface is diving: no strokes break it. */
export const SPLASH_STROKE_MAX_DEPTH = 2.6 as const satisfies number;

export type SplashKind = "plunge" | "wade" | "stroke";

export interface ISplash {
  /** Which body made it (the caller's id). */
  id: string;
  kind: SplashKind;
  x: number;
  z: number;
  /** The water's surface height there. */
  level: number;
  /** 0..1: how hard the body hit the water. */
  strength: number;
}

export interface ISplashBody {
  id: string;
  position: readonly [number, number, number];
  /** Whether the body swims (a player afloat): its strokes splash, it never wades. */
  swimming?: boolean;
}

interface ITrackedBody {
  x: number;
  y: number;
  z: number;
  last_wade: number;
}

export type TSplashTracker = Map<string, ITrackedBody>;

export function createSplashTracker(): TSplashTracker {
  return new Map<string, ITrackedBody>();
}

/**
 * The splashes the bodies made since the previous frame (`delta_seconds`
 * ago; `now` is the effects' clock). Bodies not seen this frame are
 * forgotten, so one reappearing does not splash for the jump.
 */
export function trackSplashes(
  tracker: TSplashTracker,
  bodies: Iterable<ISplashBody>,
  sampleWater: TWaterLevelSampler,
  now: number,
  delta_seconds: number,
): ISplash[] {
  const splashes: ISplash[] = [];
  const seen = new Set<string>();
  const dt = Math.max(delta_seconds, 1e-3);
  for (const { id, position, swimming } of bodies) {
    const [x, y, z] = position;
    seen.add(id);
    const previous = tracker.get(id);
    tracker.set(id, { x, y, z, last_wade: previous?.last_wade ?? -Infinity });
    if (!previous) {
      continue;
    }
    const level = sampleWater(x, z);
    if (level === null || y >= level) {
      continue; // dry, or above the water
    }
    const fall_speed = (previous.y - y) / dt;
    if (previous.y >= level && fall_speed >= SPLASH_PLUNGE_MIN_SPEED) {
      splashes.push({
        id,
        kind: "plunge",
        x,
        z,
        level,
        strength: Math.min(1, fall_speed / (SPLASH_PLUNGE_MIN_SPEED * 3)),
      });
      tracker.get(id)!.last_wade = now;
      continue;
    }
    const speed = Math.hypot(x - previous.x, z - previous.z) / dt;
    if (swimming) {
      if (
        level - y <= SPLASH_STROKE_MAX_DEPTH &&
        speed >= SPLASH_STROKE_MIN_SPEED &&
        now - previous.last_wade >= SPLASH_STROKE_INTERVAL_SECONDS
      ) {
        splashes.push({ id, kind: "stroke", x, z, level, strength: Math.min(1, speed / 6) * 0.7 });
        tracker.get(id)!.last_wade = now;
      }
      continue;
    }
    if (
      level - y <= SPLASH_WADE_MAX_DEPTH &&
      speed >= SPLASH_WADE_MIN_SPEED &&
      now - previous.last_wade >= SPLASH_WADE_INTERVAL_SECONDS
    ) {
      splashes.push({
        id,
        kind: "wade",
        x,
        z,
        level,
        strength: Math.min(1, speed / 8) * 0.6,
      });
      tracker.get(id)!.last_wade = now;
    }
  }
  for (const id of [...tracker.keys()]) {
    if (!seen.has(id)) {
      tracker.delete(id);
    }
  }
  return splashes;
}
