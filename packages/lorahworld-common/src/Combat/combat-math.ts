// Pure geometry helpers shared by melee hit resolution and projectile
// collision. Positions are [x, y, z] tuples; yaw follows the character model
// convention where forward = (sin(yaw), 0, cos(yaw)).

export interface IMeleeArcTestOpts {
  attacker_position: readonly [number, number, number];
  /** Horizontal facing of the swing (forward = (sin(yaw), 0, cos(yaw))). */
  attack_yaw: number;
  target_position: readonly [number, number, number];
  /** Collision radius of the target (mob hit radius / player hitbox radius). */
  target_radius: number;
  /** How far the swing reaches from the attacker. */
  range: number;
  /** Total width of the swing arc, centred on attack_yaw. */
  arc_radians: number;
  /** Maximum |Δy| between attacker and target for the swing to connect. */
  vertical_reach: number;
}

/**
 * Whether a melee swing from the attacker hits a target: the target must be
 * within range (plus its own radius), within the vertical reach, and inside
 * the horizontal arc centred on the attack yaw. A target the attacker is
 * standing inside of is always hit regardless of facing.
 */
export function isTargetInMeleeArc({
  attacker_position,
  attack_yaw,
  target_position,
  target_radius,
  range,
  arc_radians,
  vertical_reach,
}: IMeleeArcTestOpts): boolean {
  const dx = target_position[0] - attacker_position[0];
  const dy = target_position[1] - attacker_position[1];
  const dz = target_position[2] - attacker_position[2];

  if (Math.abs(dy) > vertical_reach) {
    return false;
  }

  const horizontalDistance = Math.hypot(dx, dz);
  if (horizontalDistance > range + target_radius) {
    return false;
  }
  // Point-blank: the attacker overlaps the target, facing is irrelevant.
  if (horizontalDistance <= target_radius) {
    return true;
  }

  const angleToTarget = Math.atan2(dx, dz);
  const delta = smallestAngleDelta(angleToTarget, attack_yaw);
  return Math.abs(delta) <= arc_radians / 2;
}

/** Signed smallest difference between two angles, in [-PI, PI]. */
export function smallestAngleDelta(a: number, b: number): number {
  const TWO_PI = Math.PI * 2;
  let delta = (a - b) % TWO_PI;
  if (delta > Math.PI) {
    delta -= TWO_PI;
  } else if (delta < -Math.PI) {
    delta += TWO_PI;
  }
  return delta;
}

/**
 * Distance from a point to the closest point on the line segment [a, b],
 * along with the segment parameter t of that closest point (0 at a, 1 at b).
 * Used to sweep a projectile's per-tick travel against sphere hitboxes so
 * fast projectiles cannot tunnel through a target between ticks.
 */
export function distancePointToSegment(
  point: readonly [number, number, number],
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): { distance: number; t: number } {
  const abX = b[0] - a[0];
  const abY = b[1] - a[1];
  const abZ = b[2] - a[2];
  const apX = point[0] - a[0];
  const apY = point[1] - a[1];
  const apZ = point[2] - a[2];

  const abLengthSquared = abX * abX + abY * abY + abZ * abZ;
  const t =
    abLengthSquared === 0
      ? 0
      : Math.min(
          1,
          Math.max(0, (apX * abX + apY * abY + apZ * abZ) / abLengthSquared),
        );

  const closestX = a[0] + abX * t;
  const closestY = a[1] + abY * t;
  const closestZ = a[2] + abZ * t;
  const distance = Math.hypot(
    point[0] - closestX,
    point[1] - closestY,
    point[2] - closestZ,
  );
  return { distance, t };
}

/**
 * Aim direction for a cast: unit vector from yaw + pitch, matching the
 * camera's look direction convention (pitch > 0 looks up).
 */
export function aimDirection(
  yaw: number,
  pitch: number,
): [number, number, number] {
  const cosPitch = Math.cos(pitch);
  return [
    Math.sin(yaw) * cosPitch,
    Math.sin(pitch),
    Math.cos(yaw) * cosPitch,
  ];
}

/**
 * The yaw offset of each projectile of a fan: `count` of them spread
 * evenly across `spread_radians`, centred on the aim (one projectile, or no
 * spread, flies straight down it).
 */
export function getFanYawOffsets(count: number, spread_radians: number = 0): number[] {
  const total: number = Math.max(1, Math.floor(count));
  if (total === 1 || !(spread_radians > 0)) {
    return Array.from({ length: total }, () => 0);
  }
  const step: number = spread_radians / (total - 1);
  return Array.from(
    { length: total },
    (_, index) => (index - (total - 1) / 2) * step,
  );
}
