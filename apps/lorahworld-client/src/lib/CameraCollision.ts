// CameraCollision.ts
//
// Keeps the camera out of the world. Nothing stops the camera boom by
// itself: the third-person camera hangs a set distance behind and above
// the character, and in a dungeon's narrow halls (or under a cliff, or
// backed into a hedge of stone) that spot is inside a wall, so the view
// showed the inside of the masonry — or, through its culled back faces,
// everything beyond it. The fix is the usual one: trace the boom from the
// character out to where the camera wants to be and, if a solid block or
// the terrain is in the way, pull the camera in to just in front of it.
// The first-person camera's small step forward of the head gets the same
// treatment, so pressing your face to a wall never pokes the view into it.
//
// Pure math over injected lookups (the rays are cast by CameraRaycast.ts):
// the camera feeds it the block store and the terrain sampler, tests feed
// it fixtures.

import Position from "@/lib/Position";
import {
  castCameraRay,
  type ICameraCollisionWorld,
  type Vec3,
} from "@/lib/CameraRaycast";

export type { ICameraCollisionWorld } from "@/lib/CameraRaycast";

/**
 * How far in front of whatever blocks the boom the third-person camera
 * stops: comfortably more than the near plane's half-diagonal (the default
 * 0.1 near plane at the base field of view is about 0.1 across), so no
 * corner of the view dips into the wall.
 */
export const THIRD_PERSON_CAMERA_COLLISION_MARGIN = 0.3 as const satisfies number;

/**
 * The boom is traced as a bundle of rays this far around its centre line
 * (a cheap stand-in for a sphere cast), so one grazing a block's edge
 * still sees it. The terrain — a heightfield of tiles at least a block
 * wide — is traced along the centre line alone.
 */
export const THIRD_PERSON_CAMERA_PROBE_RADIUS = 0.2 as const satisfies number;

/** The first-person camera's margin: only its near plane needs clearing. */
export const FIRST_PERSON_CAMERA_COLLISION_MARGIN = 0.15 as const satisfies number;

/**
 * Seconds the third-person camera takes to swing back out once the way
 * behind the character clears. Pulling in is instant (a frame inside a
 * wall is exactly what this prevents); easing out keeps the view from
 * popping back the moment the character steps past a doorway.
 */
export const CAMERA_BOOM_EASE_OUT_SECONDS = 0.25 as const satisfies number;

/**
 * Pulled in closer than this to the middle of the character's head (its
 * boom's anchor), the third-person camera would be looking out through
 * their own head and shoulders, so the character is hidden while it is
 * (as it is in first person).
 */
export const THIRD_PERSON_HIDE_CHARACTER_DISTANCE = 1.25 as const satisfies number;

/** Two unit vectors perpendicular to a unit direction and to each other. */
function perpendicularBasis(direction: Vec3): [Vec3, Vec3] {
  // Cross with whichever world axis is least parallel to the direction
  const [dx, dy, dz] = direction;
  const helper: Vec3 = Math.abs(dy) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let ux: number = dy * helper[2] - dz * helper[1];
  let uy: number = dz * helper[0] - dx * helper[2];
  let uz: number = dx * helper[1] - dy * helper[0];
  const uLength: number = Math.hypot(ux, uy, uz);
  ux /= uLength;
  uy /= uLength;
  uz /= uLength;
  return [
    [ux, uy, uz],
    [dy * uz - dz * uy, dz * ux - dx * uz, dx * uy - dy * ux],
  ];
}

export interface ICameraBoomClearanceOpts {
  /** Where the boom starts: a point on the character known to be in the clear. */
  anchor: Position;
  /** Where the camera would be with nothing in the way. */
  desired: Position;
  world: ICameraCollisionWorld;
  /** How far in front of an obstacle the camera stops. */
  margin: number;
  /** Radius of the ray bundle traced around the boom (0 traces one ray). */
  probe_radius?: number;
}

/**
 * How much of the boom from the anchor to the desired camera position is
 * clear, as a fraction from 0 (pull the camera all the way in to the
 * anchor) to 1 (nothing in the way: the camera goes where it wants).
 */
export function measureCameraBoomClearance({
  anchor,
  desired,
  world,
  margin,
  probe_radius = 0,
}: ICameraBoomClearanceOpts): number {
  const dx: number = desired.x - anchor.x;
  const dy: number = desired.y - anchor.y;
  const dz: number = desired.z - anchor.z;
  const length: number = Math.hypot(dx, dy, dz);
  if (!(length > 0)) {
    return 1;
  }
  const direction: Vec3 = [dx / length, dy / length, dz / length];
  const origins: Vec3[] = [[anchor.x, anchor.y, anchor.z]];
  if (probe_radius > 0) {
    const [u, v] = perpendicularBasis(direction);
    for (const axis of [u, v]) {
      for (const sign of [-1, 1]) {
        origins.push([
          anchor.x + axis[0] * probe_radius * sign,
          anchor.y + axis[1] * probe_radius * sign,
          anchor.z + axis[2] * probe_radius * sign,
        ]);
      }
    }
  }
  let nearest: number = length + margin;
  for (const [index, origin] of origins.entries()) {
    const hit: number | null = castCameraRay(origin, direction, nearest, {
      isSolidBlockAt: world.isSolidBlockAt,
      sampleTerrainHeight: index === 0 ? world.sampleTerrainHeight : undefined,
    });
    if (hit !== null && hit < nearest) {
      nearest = hit;
    }
  }
  return Math.min(1, Math.max(0, (nearest - margin) / length));
}

/** The point `fraction` of the way along the boom from the anchor. */
export function placeAlongCameraBoom(
  anchor: Position,
  desired: Position,
  fraction: number,
): Position {
  return new Position(
    anchor.x + (desired.x - anchor.x) * fraction,
    anchor.y + (desired.y - anchor.y) * fraction,
    anchor.z + (desired.z - anchor.z) * fraction,
  );
}

/**
 * The boom fraction to draw this frame, from last frame's and this
 * frame's clearance: snaps in at once when something comes between the
 * character and the camera, eases back out over
 * {@link CAMERA_BOOM_EASE_OUT_SECONDS} once it clears — never past the
 * clearance, so easing out never carries the camera into a wall.
 */
export function easeCameraBoomFraction(
  current: number | null,
  clearance: number,
  delta: number,
): number {
  if (current === null || clearance <= current) {
    return clearance;
  }
  const t: number = 1 - Math.exp(-Math.max(0, delta) / CAMERA_BOOM_EASE_OUT_SECONDS);
  return Math.min(clearance, current + (clearance - current) * t);
}
