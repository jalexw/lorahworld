// flock-pose.ts
//
// One flying bird of a flock as it is drawn this frame: carried on from its
// last simulated step by its velocity (the simulation steps at 20 Hz, the
// frames run faster), heading where it flies, banking into its turn, its
// wings mid-beat or held out in a glide, and as much of it showing as the
// flock's presence leaves (and none once settled into its nest). Pure.

import type { IBirdPose } from "../bird-pose";
import { aimBirdPose } from "../bird-pose";
import { FLOCK_STEP_SECONDS, type IFlockState } from "./flock";

/** Writes bird `index`'s pose into `out`; false when it does not show at all. */
export function flockBirdPose(flock: IFlockState, index: number, now_s: number, out: IBirdPose): boolean {
  const bird = flock.birds[index];
  if (!bird) {
    return false;
  }
  const scale: number = flock.presence * (1 - bird.settle);
  if (scale <= 0.01) {
    return false;
  }
  const ahead: number = Math.min(FLOCK_STEP_SECONDS, Math.max(0, now_s - flock.sim_time));
  out.x = bird.x + bird.vx * ahead;
  out.y = bird.y + bird.vy * ahead;
  out.z = bird.z + bird.vz * ahead;
  aimBirdPose(out, bird.vx, bird.vy, bird.vz);
  out.roll = bird.bank;
  const { flap_amplitude, flap_hz, glide_dihedral } = flock.kind.flight;
  const beat: number = Math.sin(bird.flap_phase + Math.PI * 2 * flap_hz * ahead);
  out.flap = bird.flap_mix * flap_amplitude * beat + (1 - bird.flap_mix) * glide_dihedral;
  out.fold = 0;
  out.scale = scale;
  return true;
}
