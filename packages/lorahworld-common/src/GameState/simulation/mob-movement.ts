import { MAX_PLAYER_STEP_UP_HEIGHT } from "@/Terrain/TerrainGeometry";
import {
  resolveWorldCollision,
  type IWorldCollision,
  type TWorldCollisionSource,
} from "@/physics/collision/WorldCollision";
import {
  ceilingHeightAbove,
  floorHeightBelow,
} from "@/physics/collision/point-queries";
import type { MobTypeDefinition } from "@/Combat/MobType";

/**
 * The deepest open water a mob wades into. Mobs keep to the shallows: they
 * never step from shallower water into deeper water than this (but always
 * back out of it, should they find themselves there).
 */
export const MOB_MAX_WADING_DEPTH = 0.5 as const satisfies number;

/** How tall a mob stands, for the headroom it needs: twice its hitbox centre. */
export function mobStandingHeight(
  definition: Pick<MobTypeDefinition, "hitbox_center_height">,
): number {
  return 2 * definition.hitbox_center_height;
}

/**
 * Where a mob of `height` with its feet at `feet_y` stands at (x, z): the
 * floor there within a step of its feet — going down any distance — or
 * null when it cannot go there (a rise taller than a player could step up,
 * less headroom over the floor than the mob is tall, or water deeper than
 * the shallows and deeper than where it stands now). Floors and ceilings
 * are the world's at that point, so a mob walks under a gate's lintel,
 * along a tunnel or beneath a bridge.
 */
export function mobFootingAt(
  world: IWorldCollision,
  x: number,
  z: number,
  feet_y: number,
  height: number,
): number | null {
  const floor: number = floorHeightBelow(world, x, z, feet_y + MAX_PLAYER_STEP_UP_HEIGHT);
  if (floor - feet_y > MAX_PLAYER_STEP_UP_HEIGHT + 1e-6) {
    return null; // terrain rising too steeply
  }
  if (ceilingHeightAbove(world, x, z, floor) < floor + height) {
    return null;
  }
  const water: number | null = world.sampleWaterLevel?.(x, z) ?? null;
  if (water !== null) {
    const depth: number = water - floor;
    if (depth > MOB_MAX_WADING_DEPTH && depth > water - feet_y + 1e-6) {
      return null; // wading out of its depth
    }
  }
  return floor;
}

/**
 * Ground-locked movement for mobs: step horizontally, refusing (or sliding
 * along) rises taller than a player could step up and gaps too low to
 * stand in — the same wall rule player movement uses — and settle on the
 * floor at the destination.
 */
export function moveAlongTerrain(
  position: readonly [number, number, number],
  stepX: number,
  stepZ: number,
  source: TWorldCollisionSource,
  height: number = 0,
): [number, number, number] {
  const world: IWorldCollision = resolveWorldCollision(source);
  const footing = (atX: number, atZ: number): number | null =>
    mobFootingAt(world, atX, atZ, position[1], height);
  let x: number = position[0] + stepX;
  let z: number = position[2] + stepZ;
  if (footing(x, z) === null) {
    if (footing(x, position[2]) !== null) {
      z = position[2];
    } else if (footing(position[0], z) !== null) {
      x = position[0];
    } else {
      x = position[0];
      z = position[2];
    }
  }
  return [x, settleMobHeight(world, x, z, position[1], height), z];
}

/**
 * The height a mob comes to rest at on (x, z): its footing there, or —
 * should the world have closed in on it (a block placed where it stands) —
 * on top of whatever fills that spot.
 */
export function settleMobHeight(
  source: TWorldCollisionSource,
  x: number,
  z: number,
  feet_y: number,
  height: number = 0,
): number {
  const world: IWorldCollision = resolveWorldCollision(source);
  return mobFootingAt(world, x, z, feet_y, height) ?? floorHeightBelow(world, x, z, Infinity);
}

/** Horizontal distance between two positions. */
export function horizontalDistance(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  return Math.hypot(a[0] - b[0], a[2] - b[2]);
}

/** The yaw that faces from `from` towards `to` (forward = (sin, 0, cos)). */
export function yawTowards(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
): number {
  return Math.atan2(to[0] - from[0], to[2] - from[2]);
}
