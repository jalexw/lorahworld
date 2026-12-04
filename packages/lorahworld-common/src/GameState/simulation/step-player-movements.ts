// step-player-movements.ts
//
// One tick of every living player's movement: as many fixed physics steps as
// the tick needs, each consuming the next queued input (see
// player-input-queue.ts) and running the same `stepPlayerMovement` the
// client predicts with.

import type { ClientControlsInput } from "@/ClientControlsInput";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import { stepPlayerMovement, PHYSICS_FIXED_TIMESTEP } from "@/Physics";
import type { IPlayerCollisionBody } from "@/physics/collision";
import { DEFAULT_PLAYER_FRICTION_MULTIPLIER } from "@/physics/MovementFriction";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import { createDefaultPlayerStats } from "@/PlayerStats/PlayerStatsSchema";
import { getMovementSpeedMultiplier } from "@/PlayerStats/stat-modifiers";
import { resolvePlayerMovementEffects } from "@/StatusEffects/movement-effects";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { worldCollisionForGameState } from "../ground-sampler";
import { getPlayerGameModeDefinition } from "./apply-admin-set-game-mode";
import { getPlayerMaxStamina, getPlayerSprintStamina } from "./player-stamina";
import { takeNextPlayerInput, type TPlayerInputQueues } from "./player-input-queue";

/**
 * How many fixed physics steps tick `server_tick` runs. The physics step is
 * a fixed 1/60s slice, but the server ticks at `tickrate`: each tick runs
 * however many sub-steps keep simulated time tracking real time (40 ticks/s
 * alternates between 1 and 2). Deriving the count from the tick counter
 * keeps the cadence deterministic, and matches client-side prediction, which
 * advances one fixed step per 1/60s of real time.
 */
export function physicsSubstepsForTick(server_tick: number, tickrate: number): number {
  const substepsPerTick: number = 1 / (tickrate * PHYSICS_FIXED_TIMESTEP);
  return Math.round((server_tick + 1) * substepsPerTick) - Math.round(server_tick * substepsPerTick);
}

export interface IStepPlayerMovementsOpts {
  /** Mutated in place: positions, and the input queues the steps consume. */
  state: ILorahworldServerGameState;
  config: Pick<LorahworldServerConfig, "chunk_size" | "tickrate">;
  livingPlayers: ReadonlySet<string>;
}

/**
 * Move every living player through this tick's physics steps. Returns the
 * seconds each player spent sprinting — the stamina tree's experience, for
 * the caller to pay out once the steps are done.
 */
export function stepPlayerMovements({
  state,
  config,
  livingPlayers,
}: IStepPlayerMovementsOpts): Map<string, number> {
  const world = worldCollisionForGameState(state, config.chunk_size);
  // Each player collides as their own character's body (a taller one needs
  // a taller tunnel); measured once per tick, not per sub-step
  const bodies: Map<string, IPlayerCollisionBody> = new Map();
  for (const uid of livingPlayers) {
    bodies.set(uid, getPlayerCollisionBody(state.player_appearances[uid]));
  }
  const substeps: number = physicsSubstepsForTick(state.server_tick, config.tickrate);
  const pending: TPlayerInputQueues = state.pending_player_inputs ?? {};
  const latest: Record<string, ClientControlsInput> = state.latest_player_inputs ?? {};
  const sprintSeconds: Map<string, number> = new Map();
  for (let substep = 0; substep < substeps; substep++) {
    for (const uid of livingPlayers) {
      const movementData = state.player_positions[uid];
      if (!movementData) {
        throw new Error(`Failed to resolve movement data for player '${uid}'`);
      }
      // Each fixed step consumes the next queued input (the one the client
      // predicted this very step with), holding the last one when the queue
      // has run dry
      const lastInput: ClientControlsInput | undefined = takeNextPlayerInput(pending, uid, latest[uid]);
      if (lastInput) {
        latest[uid] = lastInput;
      }
      // A sprint only runs while the player's stamina pays for it, the Speed
      // stat scales the movement force, and the world's friction (scaled by
      // the player's own multiplier, e.g. 0 under a frictionless spell)
      // bleeds velocity away
      const step = stepPlayerMovement(
        lastInput ?? null,
        {
          position: movementData.position,
          velocity: movementData.velocity,
          stamina: getPlayerSprintStamina(state, uid),
        },
        {
          world,
          body: bodies.get(uid),
          movementSpeedMultiplier: getMovementSpeedMultiplier(
            state.player_stats[uid] ?? createDefaultPlayerStats(),
          ),
          friction: {
            ground_friction: state.ground_friction,
            air_friction: state.air_friction,
            multiplier:
              state.player_states[uid]?.friction_multiplier ?? DEFAULT_PLAYER_FRICTION_MULTIPLIER,
          },
          maxStamina: getPlayerMaxStamina(state, uid),
          // Haste, featherfall, water walking — the client predicts with the
          // same effects off playerStateUpdated
          effects: resolvePlayerMovementEffects(state.player_states[uid]?.status_effects),
          // ...and with the game mode's movement: a spectator flies through
          // everything
          movementMode: getPlayerGameModeDefinition(state, uid).movement,
        },
      );
      state.player_positions[uid] = {
        uid,
        position: step.position,
        velocity: step.velocity,
        last_input_sequence: lastInput?.sequence,
        // Held, or held down by a ceiling too low to stand up under
        crouching: step.crouching,
        // Afloat in water too deep to stand in
        swimming: step.swimming,
        sprinting: step.sprinting,
        stamina: step.stamina.stamina,
        stamina_exhausted: step.stamina.exhausted,
      };
      if (step.sprinting) {
        sprintSeconds.set(uid, (sprintSeconds.get(uid) ?? 0) + PHYSICS_FIXED_TIMESTEP);
      }
    }
  }
  state.latest_player_inputs = latest;
  state.pending_player_inputs = pending;
  return sprintSeconds;
}

export default stepPlayerMovements;
