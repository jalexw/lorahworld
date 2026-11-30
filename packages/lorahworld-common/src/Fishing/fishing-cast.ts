// fishing-cast.ts
//
// Where a cast can land: on open water (not ice, not under a block) deep
// enough to hold fish, within the rod's reach of the angler and with
// nothing in the way of the line from the rod's tip. The server checks
// every cast here; the client checks its aim the same way first, so it
// never asks for a cast that will be refused. Pure.

import type { IWorldCollision } from "@/physics/collision/WorldCollision";
import { floorHeightBelow, segmentSolidEntry } from "@/physics/collision/point-queries";
import {
  FISHING_CAST_BASE_FLIGHT_SECONDS,
  FISHING_CAST_FLIGHT_SECONDS_PER_BLOCK,
  FISHING_CAST_REACH,
  FISHING_MIN_WATER_DEPTH,
} from "./fishing-constants";

type TVector3 = readonly [number, number, number];

/** Why a cast is refused. */
export type TFishingCastRefusal = "no_water" | "too_far" | "too_shallow" | "blocked";

export type TFishingCastCheck =
  | {
      ok: true;
      /** Where the float lands: on the water's surface over the aimed point. */
      float_position: [number, number, number];
      /** How deep the water is there. */
      depth: number;
    }
  | { ok: false; reason: TFishingCastRefusal };

/** Just over the water's surface: where the line's sight check ends. */
const SURFACE_CLEARANCE = 0.05;

export function checkFishingCast(
  collision: IWorldCollision,
  angler_feet: TVector3,
  rod_tip: TVector3,
  target_x: number,
  target_z: number,
): TFishingCastCheck {
  if (!Number.isFinite(target_x) || !Number.isFinite(target_z)) {
    return { ok: false, reason: "no_water" };
  }
  const level: number | null = collision.sampleWaterLevel?.(target_x, target_z) ?? null;
  if (level === null) {
    return { ok: false, reason: "no_water" };
  }
  if (Math.hypot(target_x - angler_feet[0], target_z - angler_feet[2]) > FISHING_CAST_REACH) {
    return { ok: false, reason: "too_far" };
  }
  // The floor under the surface: the water's bed, or a block standing in it
  const floor: number = floorHeightBelow(collision, target_x, target_z, level + SURFACE_CLEARANCE);
  const depth: number = level - floor;
  if (depth < FISHING_MIN_WATER_DEPTH) {
    return { ok: false, reason: "too_shallow" };
  }
  const float_position: [number, number, number] = [target_x, level, target_z];
  if (segmentSolidEntry(collision, rod_tip, [target_x, level + SURFACE_CLEARANCE, target_z]) !== null) {
    return { ok: false, reason: "blocked" };
  }
  return { ok: true, float_position, depth };
}

/** How long a cast's float flies from the rod's tip to where it lands. */
export function fishingCastFlightSeconds(from: TVector3, to: TVector3): number {
  const distance: number = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return FISHING_CAST_BASE_FLIGHT_SECONDS + distance * FISHING_CAST_FLIGHT_SECONDS_PER_BLOCK;
}

/** What the HUD says when a cast would be refused. */
export const FISHING_CAST_REFUSAL_MESSAGES: Readonly<Record<TFishingCastRefusal, string>> = {
  no_water: "Aim at open water to cast",
  too_far: "Too far to cast",
  too_shallow: "Too shallow for fish",
  blocked: "Something is in the way",
};
