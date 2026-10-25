// take-off-flight.ts
//
// A bird bursting up off the ground and away — scared off by a player,
// driven off by the rain, or leaving when its time on the ground is up:
// it springs up steeply on hard wingbeats, then levels into a quickening
// climb away, shrinking out of sight once it is well off. Landing is the
// same flight run backwards (gliding down onto its spot, fading in from
// afar). A pure function of the time since it took off, so it needs no
// state beyond where it started and which way it fled.

import type { IBirdKindDefinition } from "../bird-kinds";
import { aimBirdPose, type IBirdPose } from "../bird-pose";
import { smoothstep } from "../bird-math";

/** How long a take-off is seen for, and the fade at its end. */
export const TAKE_OFF_SECONDS = 5 as const satisfies number;
export const TAKE_OFF_FADE_SECONDS = 1.5 as const satisfies number;
/** How long a landing takes. */
export const LANDING_SECONDS = 3 as const satisfies number;
/** How hard a fleeing bird beats its wings, against its cruising wingbeat. */
const TAKE_OFF_FLAP_SCALE = 1.4;

export interface ITakeOffFlight {
  readonly from_x: number;
  readonly from_y: number;
  readonly from_z: number;
  /** The way it flees, a unit vector on the ground plane (each bird veers off it a little). */
  readonly dir_x: number;
  readonly dir_z: number;
  /** A fraction of its own, for its veer and its wingbeat. */
  readonly seed: number;
}

/** How far each bird veers off the way it flees, at most, in radians. */
const TAKE_OFF_VEER = 0.6;

/** The bird `tau` seconds into its take-off, written into `out`; false once it is gone. */
export function takeOffPose(
  flight: ITakeOffFlight,
  kind: IBirdKindDefinition,
  tau: number,
  out: IBirdPose,
): boolean {
  if (tau < 0 || tau >= TAKE_OFF_SECONDS) {
    return false;
  }
  const veer: number = (flight.seed - 0.5) * 2 * TAKE_OFF_VEER;
  const dx: number = flight.dir_x * Math.cos(veer) + flight.dir_z * Math.sin(veer);
  const dz: number = flight.dir_z * Math.cos(veer) - flight.dir_x * Math.sin(veer);
  const distance: number = 2.5 * tau + 1.2 * tau * tau;
  const speed: number = 2.5 + 2.4 * tau;
  const height: number = 5 * (1 - Math.exp(-tau / 0.9)) + tau;
  const climb: number = (5 / 0.9) * Math.exp(-tau / 0.9) + 1;
  out.x = flight.from_x + dx * distance;
  out.y = flight.from_y + height;
  out.z = flight.from_z + dz * distance;
  aimBirdPose(out, dx * speed, climb, dz * speed, 0.9);
  out.roll = 0;
  const { flap_amplitude, flap_hz } = kind.flight;
  out.flap = flap_amplitude * Math.sin(Math.PI * 2 * flap_hz * TAKE_OFF_FLAP_SCALE * tau + flight.seed * 6.28);
  out.fold = 0;
  out.scale = 1 - smoothstep(TAKE_OFF_SECONDS - TAKE_OFF_FADE_SECONDS, TAKE_OFF_SECONDS, tau);
  return true;
}

/**
 * The bird `tau` seconds into landing on (from_x, from_y, from_z), coming
 * in from the way `dir` points; false once it is down (draw it standing).
 */
export function landingPose(
  flight: ITakeOffFlight,
  kind: IBirdKindDefinition,
  tau: number,
  out: IBirdPose,
): boolean {
  if (tau >= LANDING_SECONDS || !takeOffPose(flight, kind, LANDING_SECONDS - tau, out)) {
    return false;
  }
  // Flying the other way, nose down
  out.yaw += Math.PI;
  out.pitch = -out.pitch;
  out.scale = smoothstep(0, 1, tau);
  return true;
}
