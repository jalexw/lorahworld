// projectile-flight-transform.ts
//
// Where a spell's projectile model is drawn this frame: extrapolated from
// its spawn event along its exact flight — a straight line, or an arc for a
// projectile with gravity (a tossed boulder), the same integration the
// server steps (`getProjectilePositionAt`) — at the size its spell draws it
// (an ember is a small fireball, a meteor a huge one).

import type { Object3D } from "three";
import { getProjectilePositionAt } from "@lorahworld/common/Combat";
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
