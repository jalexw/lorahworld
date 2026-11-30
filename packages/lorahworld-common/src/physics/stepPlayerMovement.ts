// stepPlayerMovement.ts
//
// One fixed physics step of a player's movement *with* its stamina and its
// crouch: decide whether the player swims (in water too deep to stand in —
// where the crouch key dives instead), whether they crouch (held, or held
// down by a low ceiling) and whether the held sprint can be paid for, run
// `updatePlayerPosition` with the input adjusted to match, and advance the
// stamina. The server's simulation and client prediction both step through
// here, so a sprint runs out — and a ceiling holds a crouch — on the same
// step on both sides. A player in no-clip flight (a spectator) flies instead
// (`flight/noclip-flight.ts`), touching nothing, while their stamina refills.

import type { ClientControlsInput } from "@/ClientControlsInput";
import { isSprintingInput } from "./PlayerMovementTuning";
import { stepSprintStamina, type ISprintStamina } from "./SprintStamina";
import {
  DEFAULT_PLAYER_COLLISION_BODY,
  updatePlayerPosition,
  type IPlayerMovementFrictionOpts,
} from "./updatePlayerPosition";
import type { TVector3 } from "./PredictionSmoothing";
import {
  resolveWorldCollision,
  type TWorldCollisionSource,
} from "./collision/WorldCollision";
import {
  playerCollisionBox,
  sanitizePlayerCollisionBody,
  type IPlayerCollisionBody,
} from "./collision/PlayerCollisionBody";
import { resolvePlayerCrouch } from "./collision/player-crouch";
import {
  sanitizePlayerMovementEffects,
  type IPlayerMovementEffects,
} from "./PlayerMovementEffects";
import { waterWalkingCollision } from "./water/water-walking";
import { resolveSwimState } from "./water/swimming";
import type { TPlayerMovementMode } from "./PlayerMovementMode";
import { stepNoclipFlight } from "./flight/noclip-flight";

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
  /**
   * What the player's status effects do to their movement (haste,
   * featherfall, water walking); none when omitted.
   */
  effects?: IPlayerMovementEffects | null;
  /** The player's stamina pool (see `scaleMaxStamina`). */
  maxStamina: number;
  /**
   * How the body moves (see `PlayerMovementMode.ts`): walking when omitted,
   * or no-clip flight, which ignores the world, the body and the effects.
   */
  movementMode?: TPlayerMovementMode;
}

export interface IPlayerMovementStepResult extends IPlayerMovementStepState {
  /** Whether the step ran as a sprint (the input asked and stamina paid). */
  sprinting: boolean;
  /**
   * Whether the step ran crouched: the input asked, or the standing body
   * did not fit under the ceiling (see `collision/player-crouch.ts`).
   */
  crouching: boolean;
  /**
   * Whether the step ran swimming: in open water too deep to stand in (see
   * `water/swimming.ts`), where holding crouch dives rather than crouches.
   */
  swimming: boolean;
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

/**
 * The input a step actually runs with when the player is crouching: the
 * crouch key held down for them under a ceiling too low to stand up in.
 * Returns the input itself otherwise (and null, an idle player, as null:
 * `updatePlayerPosition` crouches the body of an idle player on its own).
 */
export function crouchGatedInput(
  inputs: ClientControlsInput | null,
  crouching: boolean,
): ClientControlsInput | null {
  if (!inputs || !crouching || inputs.crouch) {
    return inputs;
  }
  return { ...inputs, crouch: true };
}

export function stepPlayerMovement(
  inputs: ClientControlsInput | null,
  state: IPlayerMovementStepState,
  opts: IPlayerMovementStepOpts,
): IPlayerMovementStepResult {
  if (opts.movementMode === "noclip_flight") {
    const [position, velocity] = stepNoclipFlight(inputs, state.position, state.velocity);
    // Nobody runs in the air: never a sprint (so no stamina training) and
    // the pool refills as if standing still
    const { next: stamina } = stepSprintStamina(state.stamina, opts.maxStamina, false);
    return { position, velocity, stamina, sprinting: false, crouching: false, swimming: false };
  }
  const body = sanitizePlayerCollisionBody(
    opts.body,
    DEFAULT_PLAYER_COLLISION_BODY,
  );
  const effects: IPlayerMovementEffects = sanitizePlayerMovementEffects(opts.effects);
  // A water walker meets open water as ground (see water/water-walking.ts)
  const world = effects.water_walking
    ? waterWalkingCollision(resolveWorldCollision(opts.world))
    : opts.world;
  const collision = resolveWorldCollision(world);
  // A swimmer's crouch key dives (see water/swimming.ts): only a ceiling
  // too low to stand under crouches one
  const swimming: boolean = resolveSwimState(
    collision,
    state.position[0],
    state.position[2],
    state.position[1],
    playerCollisionBox(body, false),
  ).swimming;
  // A crouch forced by a low ceiling is a crouch in every respect: it
  // creeps, and it cannot sprint
  const crouching: boolean = resolvePlayerCrouch(
    collision,
    state.position,
    body,
    !swimming && !!inputs?.crouch,
  );
  const crouchedInputs = crouchGatedInput(inputs, crouching);
  const { next: stamina, sprinting } = stepSprintStamina(
    state.stamina,
    opts.maxStamina,
    isSprintingInput(crouchedInputs),
  );
  const [position, velocity] = updatePlayerPosition(
    sprintGatedInput(crouchedInputs, sprinting),
    state.position,
    state.velocity,
    collision,
    opts.movementSpeedMultiplier,
    opts.friction,
    body,
    effects,
  );
  return { position, velocity, stamina, sprinting, crouching, swimming };
}
