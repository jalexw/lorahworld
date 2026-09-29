// animal-gait.ts
//
// The pure half of how the animal models move their legs: a gait phase that
// advances with how fast the animal is going (so its steps keep pace with
// the ground passing under it), and how hard it swings (nothing standing
// still, a full stride at a run). Unit tested beside it; the models just
// read the result every frame.

/** Horizontal speed (world units per second) from a velocity. */
export function horizontalSpeed(
  velocity: readonly [number, number, number] | undefined,
): number {
  if (!velocity) {
    return 0;
  }
  return Math.hypot(velocity[0], velocity[2]);
}

/**
 * Advance a gait phase (radians, wrapped into [0, 2π)) by `delta` seconds
 * at `speed`: one full cycle per `stride_length` world units travelled.
 */
export function advanceGaitPhase(
  phase: number,
  speed: number,
  delta: number,
  stride_length: number,
): number {
  if (!(stride_length > 0)) {
    throw new RangeError("'stride_length' must be positive!");
  }
  const next: number =
    phase + (Math.max(0, speed) * Math.max(0, delta) * Math.PI * 2) / stride_length;
  return next % (Math.PI * 2);
}

/**
 * How much of a full stride the legs swing through at `speed`, in [0, 1]:
 * none below a shuffle, rising to a full stride at `full_stride_speed`.
 */
export function gaitAmplitude(speed: number, full_stride_speed: number): number {
  if (!(full_stride_speed > 0)) {
    throw new RangeError("'full_stride_speed' must be positive!");
  }
  const STILL_SPEED = 0.1;
  if (speed <= STILL_SPEED) {
    return 0;
  }
  return Math.min(1, (speed - STILL_SPEED) / (full_stride_speed - STILL_SPEED));
}

/**
 * Ease `current` toward `target` over roughly `seconds` (frame-rate
 * independent), for blending poses such as lowering a head to graze.
 */
export function easeToward(
  current: number,
  target: number,
  delta: number,
  seconds: number,
): number {
  if (!(seconds > 0)) {
    return target;
  }
  const t: number = 1 - Math.exp(-Math.max(0, delta) / seconds);
  return current + (target - current) * t;
}
