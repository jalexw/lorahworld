import {
  MAX_PLAYER_STEP_UP_HEIGHT,
  type TGroundHeightSampler,
} from "@/Terrain/TerrainGeometry";

/**
 * Ground-locked movement for mobs: step horizontally, refusing (or sliding
 * along) rises taller than a player could step up — the same wall rule
 * player movement uses — and snap to the ground height at the destination.
 */
export function moveAlongTerrain(
  position: readonly [number, number, number],
  stepX: number,
  stepZ: number,
  sampleGroundHeight: TGroundHeightSampler,
): [number, number, number] {
  const isBlocked = (atX: number, atZ: number): boolean =>
    sampleGroundHeight(atX, atZ) - position[1] > MAX_PLAYER_STEP_UP_HEIGHT;
  let x: number = position[0] + stepX;
  let z: number = position[2] + stepZ;
  if (isBlocked(x, z)) {
    if (!isBlocked(x, position[2])) {
      z = position[2];
    } else if (!isBlocked(position[0], z)) {
      x = position[0];
    } else {
      x = position[0];
      z = position[2];
    }
  }
  return [x, sampleGroundHeight(x, z), z];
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
