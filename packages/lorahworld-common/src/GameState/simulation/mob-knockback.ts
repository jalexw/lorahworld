// mob-knockback.ts
//
// Throwing a mob back from a point (a gust of wind), or dragging it in
// towards one (a gravity well): it is carried through the world as it
// walks — in short steps of its own footing rules, so a wall or a rise it
// could not climb stops it, and it never ends up inside anything. A mob
// standing right on the point is thrown the way it faces; a pull leaves it
// just short of the point.

import { getMobTypeDefinition } from "@/Combat/MobType";
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { IWorldCollision } from "@/physics/collision/WorldCollision";
import { mobStandingHeight, moveAlongTerrain } from "./mob-movement";

/** How far each step of a knockback carries the mob. */
export const KNOCKBACK_STEP_LENGTH = 0.25 as const satisfies number;

/**
 * Carry a mob `distance` blocks along the unit heading (`dx`, `dz`) through
 * the world as it walks; returns how far it went.
 */
function carryMob(
  world: IWorldCollision,
  mob: ServerMobState,
  dx: number,
  dz: number,
  distance: number,
): number {
  const height: number = mobStandingHeight(getMobTypeDefinition(mob.mob_type_id));
  const steps: number = Math.max(1, Math.ceil(distance / KNOCKBACK_STEP_LENGTH));
  const step: number = distance / steps;
  let travelled = 0;
  for (let i = 0; i < steps; i++) {
    const before = mob.position;
    const next = moveAlongTerrain(before, dx * step, dz * step, world, height);
    const moved: number = Math.hypot(next[0] - before[0], next[2] - before[2]);
    mob.position = next;
    travelled += moved;
    if (moved < step * 0.5) {
      break; // up against something
    }
  }
  return travelled;
}

/** Throw a mob `distance` blocks away from `from` (horizontally); returns how far it went. */
export function knockMobBack(
  world: IWorldCollision,
  mob: ServerMobState,
  from: readonly [number, number, number],
  distance: number,
): number {
  const definition = getMobTypeDefinition(mob.mob_type_id);
  // A training dummy is staked to the ground
  if (!(distance > 0) || definition.stationary) {
    return 0;
  }
  let dx: number = mob.position[0] - from[0];
  let dz: number = mob.position[2] - from[2];
  const length: number = Math.hypot(dx, dz);
  if (length < 1e-6) {
    dx = Math.sin(mob.facing_yaw);
    dz = Math.cos(mob.facing_yaw);
  } else {
    dx /= length;
    dz /= length;
  }
  return carryMob(world, mob, dx, dz, distance);
}

/** How close to the point a pull leaves a mob (it is never dragged through it). */
export const PULL_STOP_DISTANCE = 0.5 as const satisfies number;

/**
 * Drag a mob up to `distance` blocks in towards `to` (horizontally), never
 * nearer than {@link PULL_STOP_DISTANCE} — a gravity well — through the
 * world as it walks, so a wall between holds it back. Returns how far it went.
 */
export function pullMobTowards(
  world: IWorldCollision,
  mob: ServerMobState,
  to: readonly [number, number, number],
  distance: number,
): number {
  const definition = getMobTypeDefinition(mob.mob_type_id);
  if (!(distance > 0) || definition.stationary) {
    return 0;
  }
  const dx: number = to[0] - mob.position[0];
  const dz: number = to[2] - mob.position[2];
  const length: number = Math.hypot(dx, dz);
  const reach: number = Math.min(distance, length - PULL_STOP_DISTANCE);
  if (!(reach > 0)) {
    return 0;
  }
  return carryMob(world, mob, dx / length, dz / length, reach);
}
