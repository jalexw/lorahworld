// flock-bird-steps.ts
//
// The parts of a flock's step each bird takes on its own, besides the
// flocking: its wingbeat, bouts of flapping with glides between (on its
// own rhythm, never while climbing hard or leaving), banking into its turn,
// and — at dusk — settling into the nest once it reaches it, then
// shrinking out of sight. Pure; allocates nothing.

import type { IFlockState } from "./flock";

/** How close to its nest a roosting bird settles into it. */
export const ROOST_SETTLE_DISTANCE = 1.2 as const satisfies number;
/** How hard a bird banks for how fast it turns, and the most it banks. */
export const BANK_PER_TURN_RATE = 0.45 as const satisfies number;
export const MAX_BANK = 0.9 as const satisfies number;

export interface IGlidingBird {
  readonly seed: number;
  readonly vy: number;
}

/** Whether a bird glides at a moment: in the gliding share of its own rhythm, and not climbing hard. */
export function isBirdGliding(bird: IGlidingBird, glide_share: number, time_s: number): boolean {
  if (glide_share <= 0 || bird.vy > 1) {
    return false;
  }
  const cycle: number = 2.5 + 3 * bird.seed;
  const phase: number = (time_s / cycle + bird.seed) % 1;
  return phase < glide_share;
}

export function stepFlockBirds(flock: IFlockState, time_s: number, dt: number): void {
  const { flight } = flock.kind;
  const ease: number = Math.min(1, dt * 4);
  for (const bird of flock.birds) {
    const gliding: boolean = !flock.leaving && isBirdGliding(bird, flight.glide_share, time_s);
    bird.flap_mix += ((gliding ? 0 : 1) - bird.flap_mix) * ease;
    bird.flap_phase = (bird.flap_phase + Math.PI * 2 * flight.flap_hz * dt) % (Math.PI * 2);
    const bank_target: number = Math.max(-MAX_BANK, Math.min(MAX_BANK, -BANK_PER_TURN_RATE * bird.turn_rate));
    bird.bank += (bank_target - bird.bank) * ease;
    if (bird.settled) {
      bird.settle = Math.min(1, bird.settle + dt * 1.5);
    }
  }
}

/** Settle into the nest every bird that has reached it, once the flock is all but home. */
export function settleRoostingBirds(flock: IFlockState): void {
  if (!flock.nest || flock.roost < 0.85) {
    return;
  }
  const [nx, ny, nz] = flock.nest;
  for (const bird of flock.birds) {
    if (!bird.settled && Math.hypot(bird.x - nx, bird.y - ny - 0.4, bird.z - nz) < ROOST_SETTLE_DISTANCE) {
      bird.settled = true;
      bird.vx = bird.vy = bird.vz = 0;
    }
  }
}
