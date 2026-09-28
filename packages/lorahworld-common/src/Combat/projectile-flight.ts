// projectile-flight.ts
//
// Where a projectile is: every projectile flies a straight line at constant
// velocity, bent into an arc by its `gravity` (downward acceleration, zero
// for the spells' orbs). The server steps it one tick at a time and the
// client extrapolates it from the spawn event; both use these, and stepping
// is exact for constant acceleration, so the two always agree.

export type TVector3 = [number, number, number];

/** Position `elapsed_seconds` after launch from `position` at `velocity`. */
export function getProjectilePositionAt(
  position: readonly [number, number, number],
  velocity: readonly [number, number, number],
  gravity: number,
  elapsed_seconds: number,
): TVector3 {
  const t: number = elapsed_seconds;
  return [
    position[0] + velocity[0] * t,
    position[1] + velocity[1] * t - 0.5 * gravity * t * t,
    position[2] + velocity[2] * t,
  ];
}

/** Velocity `elapsed_seconds` after launch (only the vertical part changes). */
export function getProjectileVelocityAt(
  velocity: readonly [number, number, number],
  gravity: number,
  elapsed_seconds: number,
): TVector3 {
  return [velocity[0], velocity[1] - gravity * elapsed_seconds, velocity[2]];
}

/** One step of `dt` seconds: where the projectile ends up, and how fast. */
export function stepProjectileFlight(
  position: readonly [number, number, number],
  velocity: readonly [number, number, number],
  gravity: number,
  dt: number,
): { position: TVector3; velocity: TVector3 } {
  return {
    position: getProjectilePositionAt(position, velocity, gravity, dt),
    velocity: getProjectileVelocityAt(velocity, gravity, dt),
  };
}
