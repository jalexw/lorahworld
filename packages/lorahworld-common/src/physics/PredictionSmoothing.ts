// PredictionSmoothing.ts
//
// How the client turns its fixed-step prediction into a smooth picture: the
// rendered position is interpolated between the last two fixed steps by how
// far the frame sits between them, and a reconciliation's correction is
// shown gliding away over the next few steps instead of as a pop.
// Pure helpers over plain tuples, so they are unit-tested without an engine.

export type TVector3 = [number, number, number];

/**
 * A reconciliation that moves the predicted position by more than this is a
 * teleport (a respawn, a world change, an admin move): the model snaps to
 * it instead of gliding across the map. Kept in step with the character
 * placement policy's own snap distance on the client.
 */
export const TELEPORT_CORRECTION_DISTANCE = 8 as const satisfies number;

/**
 * The fraction of a pending correction still shown after each fixed step:
 * about a tenth of a second to glide most of a misprediction away, short
 * enough to never feel like lag, long enough to hide a step's worth of
 * network jitter.
 */
export const CORRECTION_RETENTION_PER_STEP = 0.85 as const satisfies number;

/**
 * Where to draw a player who was at `previous` before the latest fixed step
 * and is at `current` after it, `alpha` (0..1) of the way into the next
 * step.
 */
export function interpolatePosition(
  previous: readonly [number, number, number],
  current: readonly [number, number, number],
  alpha: number,
): TVector3 {
  const t: number = Math.min(1, Math.max(0, alpha));
  return [
    previous[0] + (current[0] - previous[0]) * t,
    previous[1] + (current[1] - previous[1]) * t,
    previous[2] + (current[2] - previous[2]) * t,
  ];
}

/**
 * The correction to keep showing after a reconciliation moved the predicted
 * position from `predicted` to `corrected`: whatever was still pending plus
 * the new difference, so the rendered position stays exactly where it was
 * this frame and the change is bled away by later steps. A teleport-sized
 * change clears it, so the model snaps.
 */
export function smoothedCorrectionAfterReconcile(
  pending: readonly [number, number, number],
  predicted: readonly [number, number, number],
  corrected: readonly [number, number, number],
): TVector3 {
  const dx: number = predicted[0] - corrected[0];
  const dy: number = predicted[1] - corrected[1];
  const dz: number = predicted[2] - corrected[2];
  if (
    dx * dx + dy * dy + dz * dz >
    TELEPORT_CORRECTION_DISTANCE * TELEPORT_CORRECTION_DISTANCE
  ) {
    return [0, 0, 0];
  }
  return [pending[0] + dx, pending[1] + dy, pending[2] + dz];
}
