// atmosphere-fog.ts
//
// Where an atmosphere's fog sits right now: its fixed fog (world units) and
// its view fog (a share of how far the client streams the world), the nearer
// of the two, pulled in by the weather and, around sunrise, by a morning
// mist. Pure, so it is unit-testable.

import type { IAtmosphereFog, IAtmosphereLook } from "./AtmosphereType";
import { clamp01, smoothstep } from "./sky-color";

/**
 * The phases (0 sunrise, 0.25 noon, 0.75 midnight) the morning mist spans:
 * it gathers from a little before dawn, is thickest from sunrise to just
 * after, and has burned off by mid-morning.
 */
export const DAWN_MIST_GATHERS_FROM_PHASE = -0.06 as const satisfies number;
export const DAWN_MIST_THICKEST_UNTIL_PHASE = 0.02 as const satisfies number;
export const DAWN_MIST_GONE_BY_PHASE = 0.12 as const satisfies number;

/** How thick the morning mist is at a time-of-day phase, in [0, 1]. */
export function getDawnMistFactor(phase: number): number {
  if (!Number.isFinite(phase)) {
    return 0;
  }
  const wrapped: number = ((phase % 1) + 1) % 1;
  // Signed distance from sunrise: negative before it, positive after
  const fromSunrise: number = wrapped > 0.5 ? wrapped - 1 : wrapped;
  if (fromSunrise < 0) {
    return smoothstep(DAWN_MIST_GATHERS_FROM_PHASE, 0, fromSunrise);
  }
  return 1 - smoothstep(DAWN_MIST_THICKEST_UNTIL_PHASE, DAWN_MIST_GONE_BY_PHASE, fromSunrise);
}

export interface IResolveAtmosphereFogOpts {
  look: IAtmosphereLook;
  /** The weather's multiplier on fog distances. */
  fog_distance_multiplier: number;
  /** How far the client sees (world units), or undefined to ignore view fog. */
  view_distance?: number;
  /** The morning mist's share in [0, 1] (the look's `dawn_mist` × the mist factor). */
  mist: number;
}

/** The fog to draw, in world units, or null for none. */
export function resolveAtmosphereFog(opts: IResolveAtmosphereFogOpts): IAtmosphereFog | null {
  const { look } = opts;
  const candidates: IAtmosphereFog[] = [];
  if (look.fog) {
    candidates.push(look.fog);
  }
  const view: number | undefined = opts.view_distance;
  if (look.view_fog && typeof view === "number" && Number.isFinite(view) && view > 0) {
    candidates.push({
      near: look.view_fog.near_fraction * view,
      far: Math.min(1, look.view_fog.far_fraction) * view,
    });
  }
  if (candidates.length === 0) {
    return null;
  }
  const nearest: IAtmosphereFog = candidates.reduce((a, b) => (b.far < a.far ? b : a));
  const scale: number = opts.fog_distance_multiplier * (1 - clamp01(opts.mist));
  return { near: nearest.near * scale, far: nearest.far * scale };
}
