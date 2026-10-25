// noclip-flight.ts
//
// One fixed step of flying with no collision at all — a spectator's
// movement (see `@/GameModes`). The movement keys fly along the camera's
// heading like walking does, jump rises, crouch sinks and sprint flies
// faster; nothing collides, nothing falls, and water changes nothing. The
// velocity eases toward the held direction's speed by a fixed fraction each
// step (plain multiplication, so the server and every client get the same
// numbers), and the height is held inside the block lattice's range (with a
// margin) so a flier never drifts off to where no world could be.

import type { ClientControlsInput } from "@/ClientControlsInput";
import { MAX_BLOCK_Y, MIN_BLOCK_Y } from "@/Blocks/Block";
import { PHYSICS_FIXED_TIMESTEP } from "../PhysicsTimestep";
import { movementWishDirection } from "../PlayerMovementTuning";
import type { TVector3 } from "../PredictionSmoothing";

/** Flying speed, across and up or down alike (blocks per second). */
export const NOCLIP_FLIGHT_SPEED = 10 as const satisfies number;

/** Holding sprint flies this many times faster. */
export const NOCLIP_FLIGHT_SPRINT_MULTIPLIER = 2 as const satisfies number;

/**
 * The fraction of the gap between the velocity and the held direction's
 * speed closed each fixed step: up to speed (and back to a hover) in about
 * a fifth of a second.
 */
export const NOCLIP_FLIGHT_VELOCITY_BLEND = 0.2 as const satisfies number;

/** Below this speed with nothing held, a flier stops dead. */
export const NOCLIP_FLIGHT_STOP_SPEED = 0.05 as const satisfies number;

/** The lowest and highest a flier's feet can go. */
export const NOCLIP_FLIGHT_MIN_Y: number = MIN_BLOCK_Y - 16;
export const NOCLIP_FLIGHT_MAX_Y: number = MAX_BLOCK_Y + 64;

/** The camera heading, falling back like walking does for a bad value. */
function flightCameraYaw(inputs: ClientControlsInput | null): number {
  const yaw = inputs?.cameraYaw;
  return yaw !== undefined && Number.isFinite(yaw) ? yaw : Math.PI;
}

/** The velocity the held keys ask for: along the heading, up with jump, down with crouch. */
export function noclipFlightTargetVelocity(inputs: ClientControlsInput | null): TVector3 {
  const wish = movementWishDirection(inputs, flightCameraYaw(inputs));
  const speed: number =
    NOCLIP_FLIGHT_SPEED * (inputs?.sprint ? NOCLIP_FLIGHT_SPRINT_MULTIPLIER : 1);
  const vertical: number = (inputs?.jump ? 1 : 0) - (inputs?.crouch ? 1 : 0);
  return [wish.x * speed, vertical * speed, wish.z * speed];
}

/** Advance a flier by one fixed step: ease toward the held velocity and move through everything. */
export function stepNoclipFlight(
  inputs: ClientControlsInput | null,
  position: TVector3,
  velocity: TVector3,
): [position: TVector3, velocity: TVector3] {
  const target: TVector3 = noclipFlightTargetVelocity(inputs);
  let vx: number = velocity[0] + (target[0] - velocity[0]) * NOCLIP_FLIGHT_VELOCITY_BLEND;
  let vy: number = velocity[1] + (target[1] - velocity[1]) * NOCLIP_FLIGHT_VELOCITY_BLEND;
  let vz: number = velocity[2] + (target[2] - velocity[2]) * NOCLIP_FLIGHT_VELOCITY_BLEND;
  const holding: boolean = target[0] !== 0 || target[1] !== 0 || target[2] !== 0;
  if (!holding && Math.hypot(vx, vy, vz) < NOCLIP_FLIGHT_STOP_SPEED) {
    vx = 0;
    vy = 0;
    vz = 0;
  }

  let y: number = position[1] + vy * PHYSICS_FIXED_TIMESTEP;
  if (y < NOCLIP_FLIGHT_MIN_Y || y > NOCLIP_FLIGHT_MAX_Y) {
    y = Math.min(NOCLIP_FLIGHT_MAX_Y, Math.max(NOCLIP_FLIGHT_MIN_Y, y));
    vy = 0;
  }
  return [
    [position[0] + vx * PHYSICS_FIXED_TIMESTEP, y, position[2] + vz * PHYSICS_FIXED_TIMESTEP],
    [vx, vy, vz],
  ];
}
