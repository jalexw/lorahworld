// PlayerPhysicsState.ts
//
// What the prediction engine (PhysicsEngine.ts) tracks per player, and the
// one fixed step it advances a player by — the same `stepPlayerMovement`
// the server simulates with.

import type { ClientControlsInput } from "@/ClientControlsInput";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import {
  DEFAULT_PLAYER_FRICTION_MULTIPLIER,
  type IMovementFriction,
} from "./MovementFriction";
import type { TVector3 } from "./PredictionSmoothing";
import {
  SPRINT_STAMINA_BASE_MAX,
  fullSprintStamina,
  type ISprintStamina,
} from "./SprintStamina";
import { stepPlayerMovement } from "./stepPlayerMovement";
import type { IWorldCollision } from "./collision/WorldCollision";
import type { IPlayerCollisionBody } from "./collision/PlayerCollisionBody";
import {
  NEUTRAL_PLAYER_MOVEMENT_EFFECTS,
  type IPlayerMovementEffects,
} from "./PlayerMovementEffects";
import {
  DEFAULT_PLAYER_MOVEMENT_MODE,
  type TPlayerMovementMode,
} from "./PlayerMovementMode";

export interface PlayerPhysicsState {
  position: TVector3;
  /** Where the player was before the latest fixed step, for interpolation. */
  previousPosition: TVector3;
  velocity: TVector3;
  input: ClientControlsInput | null;
  inputBuffer: Array<{ input: ClientControlsInput; sequence: number }>;
  movementSpeedMultiplier: number;
  frictionMultiplier: number;
  /** What the player's status effects do to their movement (haste, water walking). */
  movementEffects: IPlayerMovementEffects;
  /** The box the player collides as: must match what the server simulates. */
  body: IPlayerCollisionBody;
  /** Walking, or flying through everything (a spectator): the server's mode for them. */
  movementMode: TPlayerMovementMode;
  /** Sprint stamina left, advanced every step like the velocity. */
  stamina: ISprintStamina;
  /** The pool size the server announces (scaled by the Stamina stat). */
  maxStamina: number;
  /** Whether the latest step ran as a sprint (the input asked, stamina paid). */
  sprinting: boolean;
  /**
   * Whether the latest step ran crouched: the input asked, or a ceiling too
   * low to stand under held the player down.
   */
  crouching: boolean;
  /**
   * Whether the latest step ran swimming: in open water too deep to stand
   * in (see water/swimming.ts).
   */
  swimming: boolean;
  /**
   * What is still shown of the last reconciliation's correction: added to
   * the rendered position and bled away over the following steps so a small
   * misprediction glides away instead of popping.
   */
  correction: TVector3;
}

/**
 * A player at rest at the neutral speed and friction with full stamina,
 * colliding as the default character.
 */
export function createPlayerPhysicsState(
  position: TVector3,
  velocity: TVector3,
): PlayerPhysicsState {
  return {
    position: [...position],
    previousPosition: [...position],
    velocity: [...velocity],
    input: null,
    inputBuffer: [],
    movementSpeedMultiplier: 1,
    frictionMultiplier: DEFAULT_PLAYER_FRICTION_MULTIPLIER,
    movementEffects: { ...NEUTRAL_PLAYER_MOVEMENT_EFFECTS },
    body: getPlayerCollisionBody(null),
    movementMode: DEFAULT_PLAYER_MOVEMENT_MODE,
    stamina: fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
    maxStamina: SPRINT_STAMINA_BASE_MAX,
    sprinting: false,
    crouching: false,
    swimming: false,
    correction: [0, 0, 0],
  };
}

/** Advance the player by one fixed step with `input`, in place. */
export function advancePlayerPhysicsState(
  player: PlayerPhysicsState,
  input: ClientControlsInput | null,
  world: IWorldCollision | undefined,
  movementFriction: IMovementFriction,
): void {
  const step = stepPlayerMovement(
    input,
    {
      position: player.position,
      velocity: player.velocity,
      stamina: player.stamina,
    },
    {
      world,
      body: player.body,
      movementSpeedMultiplier: player.movementSpeedMultiplier,
      friction: {
        ground_friction: movementFriction.ground_friction,
        air_friction: movementFriction.air_friction,
        multiplier: player.frictionMultiplier,
      },
      effects: player.movementEffects,
      maxStamina: player.maxStamina,
      movementMode: player.movementMode,
    },
  );
  player.position = step.position;
  player.velocity = step.velocity;
  player.stamina = step.stamina;
  player.sprinting = step.sprinting;
  player.crouching = step.crouching;
  player.swimming = step.swimming;
}
