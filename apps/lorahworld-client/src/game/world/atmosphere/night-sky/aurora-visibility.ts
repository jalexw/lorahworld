// aurora-visibility.ts
//
// When the aurora shows: on clear nights (it shines through wherever the
// stars do) over cold ground — the snowfields and the ice. Walking onto
// the snow brings it up over a few seconds rather than at a step
// (`advanceAuroraColdness`, eased by the renderer), and walking off lets it
// fade. How lively it is changes from night to night (`getAuroraActivity`,
// rolled from the world's seed and the night, so players together see the
// same sky). Pure.

import type { TerrainType } from "@lorahworld/common/Terrain";
import { atmosphereHash01 } from "../atmosphere-hash";
import { SNOWY_GROUND_TYPES } from "../snow-fraction";
import { getNightIndex } from "./night-index";

/** Ground the aurora shows over: the same that turns rain to snow. */
export const AURORA_GROUND_TYPES: ReadonlySet<TerrainType> = SNOWY_GROUND_TYPES;

/** How fast the cold of the ground underfoot comes and goes (per second). */
export const AURORA_COLDNESS_EASE_PER_SECOND = 0.35 as const satisfies number;

/** The weakest and strongest a night's aurora can be. */
export const AURORA_MIN_ACTIVITY = 0.55 as const satisfies number;
export const AURORA_MAX_ACTIVITY = 1 as const satisfies number;

const AURORA_ACTIVITY_SALT = 0x4a07a1 as const satisfies number;

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

/** Whether the ground under the camera brings the aurora out. */
export function isAuroraGround(ground: TerrainType | null): boolean {
  return ground !== null && AURORA_GROUND_TYPES.has(ground);
}

/** Ease the camera's coldness, in [0, 1], toward the ground it is over. */
export function advanceAuroraColdness(coldness: number, ground: TerrainType | null, delta: number): number {
  const target: number = isAuroraGround(ground) ? 1 : 0;
  const t: number = 1 - Math.exp(-AURORA_COLDNESS_EASE_PER_SECOND * Math.max(0, delta));
  return coldness + (target - coldness) * t;
}

/** How lively tonight's aurora is, in [AURORA_MIN_ACTIVITY, AURORA_MAX_ACTIVITY]. */
export function getAuroraActivity(world_time_ms: number, day_length_ms: number, seed: number): number {
  const night: number = getNightIndex(world_time_ms, day_length_ms);
  const roll: number = atmosphereHash01(seed, night, AURORA_ACTIVITY_SALT);
  return AURORA_MIN_ACTIVITY + (AURORA_MAX_ACTIVITY - AURORA_MIN_ACTIVITY) * roll;
}

/**
 * How strongly the aurora shows, in [0, 1]: as strongly as the stars do
 * (a clear night), times the cold underfoot, times what of the sky the
 * camera can see, times tonight's activity.
 */
export function getAuroraVisibility(
  star_visibility: number,
  coldness: number,
  sky_occlusion: number,
  activity: number,
): number {
  return clamp01(star_visibility) * clamp01(coldness) * (1 - clamp01(sky_occlusion)) * clamp01(activity);
}
