// stepPlayerMovement.ts
//
// One fixed physics step of a player's movement *with* its stamina: decide
// whether the held sprint can be paid for, run `updatePlayerPosition` with
// the sprint dropped if it cannot, and advance the stamina. The server's
// simulation and client prediction both step through here, so a sprint runs
// out on the same step on both sides.

import type { ClientControlsInput } from "@/ClientControlsInput";
import { isSprintingInput } from "./PlayerMovementTuning";
import { stepSprintStamina, type ISprintStamina } from "./SprintStamina";
import {
  updatePlayerPosition,
  type IPlayerMovementFrictionOpts,
} from "./updatePlayerPosition";
import type { TVector3 } from "./PredictionSmoothing";
import type { TWorldCollisionSource } from "./collision/WorldCollision";
import type { IPlayerCollisionBody } from "./collision/PlayerCollisionBody";

export interface IPlayerMovementStepState {
  position: TVector3;
  velocity: TVector3;
  stamina: ISprintStamina;
}

export interface IPlayerMovementStepOpts {
  /** The world the player moves through (flat ground when omitted). */
  world?: TWorldCollisionSource | null;
  /** The box the player collides as (the default character's when omitted). */
  body?: IPlayerCollisionBody | null;
  /** The Speed stat's multiplier on the movement force (1 = base). */
  movementSpeedMultiplier?: number;
  friction?: IPlayerMovementFrictionOpts;
  /** The player's stamina pool (see `scaleMaxStamina`). */
  maxStamina: number;
}

export interface IPlayerMovementStepResult extends IPlayerMovementStepState {
  /** Whether the step ran as a sprint (the input asked and stamina paid). */
  sprinting: boolean;
}

/**
 * The input a step actually runs with: the sprint key is let go of when the
 * player cannot pay for a sprint. Returns the input itself otherwise.
 */
export function sprintGatedInput(
  inputs: ClientControlsInput | null,
  sprintAllowed: boolean,
): ClientControlsInput | null {
  if (!inputs?.sprint || sprintAllowed) {
    return inputs;
  }
  return { ...inputs, sprint: false };
}

export function stepPlayerMovement(
  inputs: ClientControlsInput | null,
  state: IPlayerMovementStepState,
  opts: IPlayerMovementStepOpts,
): IPlayerMovementStepResult {
  const { next: stamina, sprinting } = stepSprintStamina(
    state.stamina,
    opts.maxStamina,
    isSprintingInput(inputs),
  );
  const [position, velocity] = updatePlayerPosition(
    sprintGatedInput(inputs, sprinting),
    state.position,
    state.velocity,
    opts.world,
    opts.movementSpeedMultiplier,
    opts.friction,
    opts.body,
  );
  return { position, velocity, stamina, sprinting };
}
