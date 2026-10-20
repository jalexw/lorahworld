// projectile-flight-transform.ts
//
// Where a spell's projectile model is drawn this frame: extrapolated from
// its spawn event along its exact flight — a straight line, or an arc for a
// projectile with gravity (a tossed boulder), the same integration the
// server steps (`getProjectilePositionAt`) — at the size its spell draws it
// (an ember is a small fireball, a meteor a huge one).

import { Quaternion, Vector3, type Object3D } from "three";
import {
  getProjectilePositionAt,
  getProjectileVelocityAt,
} from "@lorahworld/common/Combat";
import type { ProjectilesStoreItem } from "@/stores/useProjectilesStore";

type TProjectileFlight = Pick<
  ProjectilesStoreItem,
  "position" | "velocity" | "gravity" | "scale" | "server_timestamp"
>;

/** Where the projectile is `nowMs` into its flight. */
export function getProjectileFlightPosition(
  projectile: TProjectileFlight,
  nowMs: number = Date.now(),
): [number, number, number] {
  const elapsedSecs: number = Math.max(0, (nowMs - projectile.server_timestamp) / 1000);
  return getProjectilePositionAt(
    projectile.position,
    projectile.velocity,
    projectile.gravity ?? 0,
    elapsedSecs,
  );
}

/** How fast (and which way) the projectile is flying `nowMs` into its flight. */
export function getProjectileFlightVelocity(
  projectile: Pick<TProjectileFlight, "velocity" | "gravity" | "server_timestamp">,
  nowMs: number = Date.now(),
): [number, number, number] {
  const elapsedSecs: number = Math.max(0, (nowMs - projectile.server_timestamp) / 1000);
  return getProjectileVelocityAt(projectile.velocity, projectile.gravity ?? 0, elapsedSecs);
}

/** How big the projectile type's model is drawn for this projectile. */
export function getProjectileModelScale(projectile: Pick<ProjectilesStoreItem, "scale">): number {
  return projectile.scale ?? 1;
}

/**
 * Move a projectile model's group to where the flight has it now; returns
 * the scale to draw the model at (times whatever pulse the model adds).
 */
export function placeProjectileGroup(
  group: Object3D,
  projectile: TProjectileFlight,
  nowMs: number = Date.now(),
): number {
  group.position.set(...getProjectileFlightPosition(projectile, nowMs));
  return getProjectileModelScale(projectile);
}

/** Reused by {@link orientProjectileGroup}, so turning a model allocates nothing. */
const FLIGHT_DIRECTION = new Vector3();
const FLIGHT_HEADING = new Quaternion();

/**
 * Turn a projectile model's group so its `axis` (the way the model was
 * authored to point) lies along the projectile's current velocity — a lance
 * or an arrow noses over as it arcs. A projectile standing still (the shader
 * warm-up's stand-in) keeps its rest orientation.
 */
export function orientProjectileGroup(
  group: Object3D,
  projectile: Pick<TProjectileFlight, "velocity" | "gravity" | "server_timestamp">,
  axis: Vector3,
  nowMs: number = Date.now(),
): void {
  FLIGHT_DIRECTION.set(...getProjectileFlightVelocity(projectile, nowMs));
  if (FLIGHT_DIRECTION.lengthSq() === 0) return;
  group.quaternion.copy(
    FLIGHT_HEADING.setFromUnitVectors(axis, FLIGHT_DIRECTION.normalize()),
  );
}
