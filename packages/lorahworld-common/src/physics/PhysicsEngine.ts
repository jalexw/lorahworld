import type { ClientControlsInput } from "@/ClientControlsInput";
import type { IPhysicsEngine } from "./IPhysicsEngine";
import { PHYSICS_FIXED_TIMESTEP } from "./PhysicsTimestep";
import {
  SPRINT_STAMINA_BASE_MAX,
  fullSprintStamina,
  resolveSprintStamina,
  sanitizeMaxSprintStamina,
  type ISprintStamina,
} from "./SprintStamina";
import {
  DEFAULT_MOVEMENT_FRICTION,
  DEFAULT_PLAYER_FRICTION_MULTIPLIER,
  sanitizeMovementFrictionCoefficient,
  type IMovementFriction,
} from "./MovementFriction";
import {
  TELEPORT_CORRECTION_DISTANCE,
  CORRECTION_RETENTION_PER_STEP,
  interpolatePosition,
  smoothedCorrectionAfterReconcile,
  type TVector3,
} from "./PredictionSmoothing";
import {
  advancePlayerPhysicsState,
  createPlayerPhysicsState,
  type PlayerPhysicsState,
} from "./PlayerPhysicsState";
import {
  resolveWorldCollision,
  type IWorldCollision,
  type TWorldCollisionSource,
} from "./collision/WorldCollision";
import {
  sanitizePlayerCollisionBody,
  type IPlayerCollisionBody,
} from "./collision/PlayerCollisionBody";
import {
  NEUTRAL_PLAYER_MOVEMENT_EFFECTS,
  sanitizePlayerMovementEffects,
  type IPlayerMovementEffects,
} from "./PlayerMovementEffects";
import {
  DEFAULT_PLAYER_MOVEMENT_MODE,
  sanitizePlayerMovementMode,
  type TPlayerMovementMode,
} from "./PlayerMovementMode";

const FIXED_TIMESTEP = PHYSICS_FIXED_TIMESTEP;

export class PhysicsEngine implements IPhysicsEngine {
  private players: Map<string, PlayerPhysicsState> = new Map();
  private accumulator: number = 0;
  private worldCollision: IWorldCollision | undefined = undefined;
  private movementFriction: IMovementFriction = { ...DEFAULT_MOVEMENT_FRICTION };

  setWorldCollision(world: TWorldCollisionSource | null): void {
    this.worldCollision = world ? resolveWorldCollision(world) : undefined;
  }

  setMovementFriction(friction: IMovementFriction): void {
    this.movementFriction = {
      ground_friction: sanitizeMovementFrictionCoefficient(
        friction.ground_friction,
        DEFAULT_MOVEMENT_FRICTION.ground_friction,
      ),
      air_friction: sanitizeMovementFrictionCoefficient(
        friction.air_friction,
        DEFAULT_MOVEMENT_FRICTION.air_friction,
      ),
    };
  }

  getMovementFriction(): IMovementFriction {
    return { ...this.movementFriction };
  }

  addPlayer(id: string, position: TVector3, velocity: TVector3): void {
    this.players.set(id, createPlayerPhysicsState(position, velocity));
  }

  removePlayer(id: string): void {
    this.players.delete(id);
  }

  hasPlayer(id: string): boolean {
    return this.players.has(id);
  }

  setPlayerInput(id: string, input: ClientControlsInput | null): void {
    const player = this.players.get(id);
    if (!player) return;
    player.input = input;
  }

  setPlayerMovementSpeedMultiplier(id: string, multiplier: number): void {
    const player = this.players.get(id);
    if (!player) return;
    player.movementSpeedMultiplier =
      Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
  }

  getPlayerMovementSpeedMultiplier(id: string): number {
    return this.players.get(id)?.movementSpeedMultiplier ?? 1;
  }

  setPlayerFrictionMultiplier(id: string, multiplier: number): void {
    const player = this.players.get(id);
    if (!player) return;
    player.frictionMultiplier =
      Number.isFinite(multiplier) && multiplier >= 0
        ? multiplier
        : DEFAULT_PLAYER_FRICTION_MULTIPLIER;
  }

  getPlayerFrictionMultiplier(id: string): number {
    return (
      this.players.get(id)?.frictionMultiplier ??
      DEFAULT_PLAYER_FRICTION_MULTIPLIER
    );
  }

  setPlayerMovementEffects(id: string, effects: IPlayerMovementEffects): void {
    const player = this.players.get(id);
    if (!player) return;
    player.movementEffects = sanitizePlayerMovementEffects(effects);
  }

  getPlayerMovementEffects(id: string): IPlayerMovementEffects {
    const effects = this.players.get(id)?.movementEffects;
    return { ...(effects ?? NEUTRAL_PLAYER_MOVEMENT_EFFECTS) };
  }

  setPlayerCollisionBody(id: string, body: IPlayerCollisionBody): void {
    const player = this.players.get(id);
    if (!player) return;
    player.body = sanitizePlayerCollisionBody(body, player.body);
  }

  getPlayerCollisionBody(id: string): IPlayerCollisionBody | undefined {
    const body = this.players.get(id)?.body;
    return body ? { ...body } : undefined;
  }

  setPlayerMovementMode(id: string, mode: TPlayerMovementMode): void {
    const player = this.players.get(id);
    if (!player) return;
    player.movementMode = sanitizePlayerMovementMode(mode);
  }

  getPlayerMovementMode(id: string): TPlayerMovementMode {
    return this.players.get(id)?.movementMode ?? DEFAULT_PLAYER_MOVEMENT_MODE;
  }

  setPlayerMaxStamina(id: string, maxStamina: number): void {
    const player = this.players.get(id);
    if (!player) return;
    player.maxStamina = sanitizeMaxSprintStamina(maxStamina);
    player.stamina = resolveSprintStamina(player.stamina, player.maxStamina);
  }

  getPlayerStamina(id: string): ISprintStamina & { max_stamina: number } {
    const player = this.players.get(id);
    if (!player) {
      return {
        ...fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
        max_stamina: SPRINT_STAMINA_BASE_MAX,
      };
    }
    return { ...player.stamina, max_stamina: player.maxStamina };
  }

  isPlayerSprinting(id: string): boolean {
    return this.players.get(id)?.sprinting ?? false;
  }

  isPlayerCrouching(id: string): boolean {
    return this.players.get(id)?.crouching ?? false;
  }

  isPlayerSwimming(id: string): boolean {
    return this.players.get(id)?.swimming ?? false;
  }

  bufferInput(id: string, input: ClientControlsInput): void {
    const player = this.players.get(id);
    if (!player) return;
    player.inputBuffer.push({ input, sequence: input.sequence });
    player.input = input;
  }

  reconcile(
    id: string,
    serverPosition: TVector3,
    serverVelocity: TVector3,
    lastProcessedSequence: number,
    serverStamina?: ISprintStamina,
  ): void {
    const player = this.players.get(id);
    if (!player) return;

    const predicted: TVector3 = [...player.position];

    // Set to server's authoritative state
    player.position = [...serverPosition];
    player.velocity = [...serverVelocity];
    if (serverStamina) {
      player.stamina = resolveSprintStamina(serverStamina, player.maxStamina);
    }

    // Discard acknowledged inputs
    player.inputBuffer = player.inputBuffer.filter(
      (entry) => entry.sequence > lastProcessedSequence,
    );

    // Replay unacknowledged inputs
    for (const entry of player.inputBuffer) {
      this.stepPlayer(player, entry.input);
    }

    // The rendered position must not jump: shift the interpolation's start
    // by the same correction and show the remainder gliding away
    const corrected: TVector3 = player.position;
    player.correction = smoothedCorrectionAfterReconcile(
      player.correction,
      predicted,
      corrected,
    );
    for (let axis = 0; axis < 3; axis++) {
      player.previousPosition[axis]! += corrected[axis]! - predicted[axis]!;
    }
  }

  private stepPlayer(
    player: PlayerPhysicsState,
    input: ClientControlsInput | null,
  ): void {
    advancePlayerPhysicsState(
      player,
      input,
      this.worldCollision,
      this.movementFriction,
    );
  }

  step(deltaTimeSeconds: number, onFixedStep?: () => void): void {
    this.accumulator += deltaTimeSeconds;

    while (this.accumulator >= FIXED_TIMESTEP) {
      this.accumulator -= FIXED_TIMESTEP;
      onFixedStep?.();

      for (const player of this.players.values()) {
        player.previousPosition = [...player.position];
        this.stepPlayer(player, player.input);
        for (let axis = 0; axis < 3; axis++) {
          player.correction[axis]! *= CORRECTION_RETENTION_PER_STEP;
        }
      }
    }
  }

  getInterpolationAlpha(): number {
    return Math.min(1, Math.max(0, this.accumulator / FIXED_TIMESTEP));
  }

  getPosition(id: string): TVector3 {
    const player = this.players.get(id);
    if (!player) throw new Error(`Player '${id}' not found in physics engine`);
    return [...player.position];
  }

  getRenderPosition(id: string): TVector3 {
    const player = this.players.get(id);
    if (!player) throw new Error(`Player '${id}' not found in physics engine`);
    const position: TVector3 = interpolatePosition(
      player.previousPosition,
      player.position,
      this.getInterpolationAlpha(),
    );
    for (let axis = 0; axis < 3; axis++) {
      position[axis]! += player.correction[axis]!;
    }
    return position;
  }

  getVelocity(id: string): TVector3 {
    const player = this.players.get(id);
    if (!player) throw new Error(`Player '${id}' not found in physics engine`);
    return [...player.velocity];
  }

  setGravity(_gravity_m_per_s: number): void {
    // Gravity is currently hardcoded in updatePlayerPosition
    // This is a placeholder for future configurability
  }

  setPlayerState(id: string, position: TVector3, velocity: TVector3): void {
    const player = this.players.get(id);
    if (!player) return;
    // A teleport: nothing to glide from, the model snaps (see
    // TELEPORT_CORRECTION_DISTANCE for how reconcile treats the same)
    player.position = [...position];
    player.previousPosition = [...position];
    player.velocity = [...velocity];
    player.correction = [0, 0, 0];
  }

  getPlayerIds(): string[] {
    return [...this.players.keys()];
  }
}

export { TELEPORT_CORRECTION_DISTANCE };
