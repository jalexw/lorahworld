import type { ClientControlsInput } from "@/ClientControlsInput";
import type { IPhysicsEngine } from "./IPhysicsEngine";
import {
  updatePlayerPosition,
  PHYSICS_FIXED_TIMESTEP,
  type IPlayerMovementFrictionOpts,
} from "./updatePlayerPosition";
import {
  DEFAULT_MOVEMENT_FRICTION,
  DEFAULT_PLAYER_FRICTION_MULTIPLIER,
  sanitizeMovementFrictionCoefficient,
  type IMovementFriction,
} from "./MovementFriction";
import type { TGroundHeightSampler } from "@/Terrain/TerrainGeometry";

interface PlayerPhysicsState {
  position: [number, number, number];
  velocity: [number, number, number];
  input: ClientControlsInput | null;
  inputBuffer: Array<{ input: ClientControlsInput; sequence: number }>;
  movementSpeedMultiplier: number;
  frictionMultiplier: number;
}

const FIXED_TIMESTEP = PHYSICS_FIXED_TIMESTEP;

export class PhysicsEngine implements IPhysicsEngine {
  private players: Map<string, PlayerPhysicsState> = new Map();
  private accumulator: number = 0;
  private groundHeightSampler: TGroundHeightSampler | undefined = undefined;
  private movementFriction: IMovementFriction = { ...DEFAULT_MOVEMENT_FRICTION };

  setGroundHeightSampler(sampler: TGroundHeightSampler | null): void {
    this.groundHeightSampler = sampler ?? undefined;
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

  private frictionFor(player: PlayerPhysicsState): IPlayerMovementFrictionOpts {
    return {
      ground_friction: this.movementFriction.ground_friction,
      air_friction: this.movementFriction.air_friction,
      multiplier: player.frictionMultiplier,
    };
  }

  addPlayer(id: string, position: [number, number, number], velocity: [number, number, number]): void {
    this.players.set(id, {
      position: [...position],
      velocity: [...velocity],
      input: null,
      inputBuffer: [],
      movementSpeedMultiplier: 1,
      frictionMultiplier: DEFAULT_PLAYER_FRICTION_MULTIPLIER,
    });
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

  bufferInput(id: string, input: ClientControlsInput): void {
    const player = this.players.get(id);
    if (!player) return;
    player.inputBuffer.push({ input, sequence: input.sequence });
    player.input = input;
  }

  reconcile(
    id: string,
    serverPosition: [number, number, number],
    serverVelocity: [number, number, number],
    lastProcessedSequence: number,
  ): void {
    const player = this.players.get(id);
    if (!player) return;

    // Set to server's authoritative state
    player.position = [...serverPosition];
    player.velocity = [...serverVelocity];

    // Discard acknowledged inputs
    player.inputBuffer = player.inputBuffer.filter(
      (entry) => entry.sequence > lastProcessedSequence,
    );

    // Replay unacknowledged inputs
    for (const entry of player.inputBuffer) {
      const [newPos, newVel] = updatePlayerPosition(
        entry.input,
        player.position,
        player.velocity,
        this.groundHeightSampler,
        player.movementSpeedMultiplier,
        this.frictionFor(player),
      );
      player.position = newPos;
      player.velocity = newVel;
    }
  }

  step(deltaTimeSeconds: number): void {
    this.accumulator += deltaTimeSeconds;

    while (this.accumulator >= FIXED_TIMESTEP) {
      this.accumulator -= FIXED_TIMESTEP;

      for (const player of this.players.values()) {
        const [newPos, newVel] = updatePlayerPosition(
          player.input,
          player.position,
          player.velocity,
          this.groundHeightSampler,
          player.movementSpeedMultiplier,
          this.frictionFor(player),
        );
        player.position = newPos;
        player.velocity = newVel;
      }
    }
  }

  getPosition(id: string): [number, number, number] {
    const player = this.players.get(id);
    if (!player) throw new Error(`Player '${id}' not found in physics engine`);
    return [...player.position];
  }

  getVelocity(id: string): [number, number, number] {
    const player = this.players.get(id);
    if (!player) throw new Error(`Player '${id}' not found in physics engine`);
    return [...player.velocity];
  }

  setGravity(_gravity_m_per_s: number): void {
    // Gravity is currently hardcoded in updatePlayerPosition
    // This is a placeholder for future configurability
  }

  setPlayerState(id: string, position: [number, number, number], velocity: [number, number, number]): void {
    const player = this.players.get(id);
    if (!player) return;
    player.position = [...position];
    player.velocity = [...velocity];
  }

  getPlayerIds(): string[] {
    return [...this.players.keys()];
  }
}
