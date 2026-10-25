// smoke-sources.ts
//
// Which campfires smoke: the nearest few within sight, picked by the
// campfire lights' own selection (`world/blocks/campfire-lights.ts`, which
// filters each chunk's campfires once), each with a seed hashed from its
// cell so neighbouring fires never puff in step. Pure.

import {
  CAMPFIRE_LIGHT_HEIGHT,
  type ICampfireLightPlacement,
} from "@/game/world/blocks/campfire-lights";
import { atmosphereHash } from "@/game/world/atmosphere/atmosphere-hash";

/** Campfires further than this (world units) do not smoke... */
export const SMOKE_VIEW_DISTANCE = 48 as const satisfies number;
/** ...and at most this many do at once, the nearest. */
export const MAX_SMOKE_SOURCES = 4 as const satisfies number;

export interface ISmokeSource {
  /** The campfire's cell key, stable across selections. */
  readonly key: string;
  /** The middle of the campfire's cell at its floor (world units). */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly seed: number;
}

/** The smoking fires among the campfire light placements, nearest first, within `view_distance` of `viewer`. */
export function smokeSourcesOf(
  placements: readonly ICampfireLightPlacement[],
  viewer: readonly [number, number, number],
  view_distance: number = SMOKE_VIEW_DISTANCE,
  limit: number = MAX_SMOKE_SOURCES,
): ISmokeSource[] {
  const sources: ISmokeSource[] = [];
  for (const { key, position } of placements) {
    if (sources.length >= limit) {
      break;
    }
    const [x, light_y, z] = position;
    const y: number = light_y - CAMPFIRE_LIGHT_HEIGHT;
    if (Math.hypot(x - viewer[0], y - viewer[1], z - viewer[2]) > view_distance) {
      continue;
    }
    sources.push({ key, x, y, z, seed: atmosphereHash(Math.floor(x), Math.round(y), Math.floor(z), 0x736d6f6b) });
  }
  return sources;
}
