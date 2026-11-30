import type { ClientControlsInput } from "@/ClientControlsInput";
import type { TWorldCollisionSource } from "./collision/WorldCollision";
import type { IPlayerCollisionBody } from "./collision/PlayerCollisionBody";
import type { IMovementFriction } from "./MovementFriction";
import type { ISprintStamina } from "./SprintStamina";
import type { IPlayerMovementEffects } from "./PlayerMovementEffects";
import type { TPlayerMovementMode } from "./PlayerMovementMode";

export interface IPhysicsEngine {
  // Player lifecycle
  addPlayer(uid: string, position: [number, number, number], velocity: [number, number, number]): void;
  removePlayer(uid: string): void;
  hasPlayer(uid: string): boolean;

  // Input (server-style: set current input, no buffering)
  setPlayerInput(uid: string, input: ClientControlsInput | null): void;

  // The player's Speed stat as a multiplier on their movement force (1 = the
  // base speed). Must match what the server simulates for prediction to hold.
  setPlayerMovementSpeedMultiplier(uid: string, multiplier: number): void;
  getPlayerMovementSpeedMultiplier(uid: string): number;

  // The player's own friction multiplier (1 = the world's friction, 0 =
  // frictionless, e.g. under a spell). Must match the server's
  // `friction_multiplier` for prediction to hold.
  setPlayerFrictionMultiplier(uid: string, multiplier: number): void;
  getPlayerFrictionMultiplier(uid: string): number;

  // What the player's status effects do to their movement (haste,
  // featherfall, water walking; see PlayerMovementEffects.ts). Must match
  // the effects the server simulates for prediction to hold.
  setPlayerMovementEffects(uid: string, effects: IPlayerMovementEffects): void;
  getPlayerMovementEffects(uid: string): IPlayerMovementEffects;

  // The box the player collides with the world as (its height is the
  // character's, see getPlayerCollisionBody). Must match the body the server
  // simulates the player as for prediction to hold; addPlayer starts every
  // player as the default character.
  setPlayerCollisionBody(uid: string, body: IPlayerCollisionBody): void;
  getPlayerCollisionBody(uid: string): IPlayerCollisionBody | undefined;

  // How the player moves: walking, or no-clip flight (a spectator; see
  // PlayerMovementMode.ts). Must match the mode the server steps the player
  // with for prediction to hold; addPlayer starts every player walking.
  setPlayerMovementMode(uid: string, mode: TPlayerMovementMode): void;
  getPlayerMovementMode(uid: string): TPlayerMovementMode;

  // The player's sprint stamina pool (see SprintStamina.ts); the server
  // announces it on playerMoved. Stamina itself is predicted every step
  // and reconciled like the velocity.
  setPlayerMaxStamina(uid: string, maxStamina: number): void;
  getPlayerStamina(uid: string): ISprintStamina & { max_stamina: number };
  // Whether the latest step ran as a sprint: the input asked for one and
  // the player had the stamina to pay for it.
  isPlayerSprinting(uid: string): boolean;
  // Whether the latest step ran crouched: the input asked for it, or the
  // player is under a ceiling too low for them to stand up in.
  isPlayerCrouching(uid: string): boolean;
  // Whether the latest step ran swimming: in open water too deep for the
  // player to stand in (see water/swimming.ts).
  isPlayerSwimming(uid: string): boolean;

  // Prediction (client-style: buffer inputs with sequence numbers)
  bufferInput(uid: string, input: ClientControlsInput): void;

  // Server reconciliation: adopt the server's state as of the last input it
  // simulated (stamina too, when given), then replay the rest
  reconcile(uid: string, serverPosition: [number, number, number], serverVelocity: [number, number, number], lastProcessedSequence: number, serverStamina?: ISprintStamina): void;

  // Simulation: accumulates real time and runs one fixed step per elapsed
  // PHYSICS_FIXED_TIMESTEP. `onFixedStep` runs right before each step, so
  // the client can create, send and buffer that step's input first.
  step(deltaTimeSeconds: number, onFixedStep?: () => void): void;

  // State queries
  getPosition(uid: string): [number, number, number];
  getVelocity(uid: string): [number, number, number];

  // Where to draw the player this frame: the position interpolated between
  // the last two fixed steps by how far the accumulated time sits into the
  // next one, plus whatever remains of the latest reconciliation's
  // correction gliding away (see PredictionSmoothing.ts). Never jumps on a
  // reconcile short of a teleport.
  getRenderPosition(uid: string): [number, number, number];
  // The fraction (0..1) of a fixed step accumulated since the last one ran.
  getInterpolationAlpha(): number;

  // Configuration
  setGravity(gravity_m_per_s: number): void;

  // What players collide with: the terrain and the solid blocks as 3D cells
  // (see collision/WorldCollision.ts; a bare ground height sampler counts as
  // terrain alone). Pass null to fall back to flat ground at y=0.
  setWorldCollision(world: TWorldCollisionSource | null): void;

  // The world's ground / air friction coefficients (per second; see
  // MovementFriction.ts). The server broadcasts them on every timeSync, so
  // the client predicts with exactly what the server simulates.
  setMovementFriction(friction: IMovementFriction): void;
  getMovementFriction(): IMovementFriction;

  // Bulk state management
  setPlayerState(uid: string, position: [number, number, number], velocity: [number, number, number]): void;
  getPlayerIds(): string[];
}
