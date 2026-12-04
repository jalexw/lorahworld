// GameStateBuilderMovement.ts
//
// The players' bodies, tick by tick: the movement inputs queued for them, the
// physics steps those inputs drive, and the vitals that run on their own —
// mana, food-driven health, breath and status effects.

import type { ClientControlsInput } from "@/ClientControlsInput";
import { enqueuePlayerInputs } from "../simulation/player-input-queue";
import { advanceStatusEffects } from "../simulation/status-effects";
import {
  applyDrowning,
  regeneratePlayerHealth,
  regeneratePlayerMana,
  stepPlayerMovements,
  trainSprintStamina,
} from "../simulation";
import GameStateBuilderPlayers from "./GameStateBuilderPlayers";

export abstract class GameStateBuilderMovement extends GameStateBuilderPlayers {
  /**
   * Set the input players' next physics steps run with directly, bypassing
   * the queue (tests and harnesses driving the simulation by hand). Live
   * inputs go through `queuePlayerInputs`.
   */
  public setLatestPlayerInputs(latest_updates: Map<string, ClientControlsInput>): void {
    const latest_player_inputs = this.state.latest_player_inputs ?? {};
    for (const update of latest_updates.values()) {
      latest_player_inputs[update.uid] = update;
    }
    this.state = { ...this.state, latest_player_inputs };
  }

  /**
   * Queue movement inputs that arrived this tick, in arrival order, for the
   * players' upcoming physics steps (one input per fixed step; see
   * `simulation/player-input-queue.ts` for the jitter-buffer rules).
   */
  public queuePlayerInputs(arrivals: ReadonlyMap<string, readonly ClientControlsInput[]>): void {
    this.state = {
      ...this.state,
      pending_player_inputs: enqueuePlayerInputs(this.state.pending_player_inputs ?? {}, arrivals),
    };
  }

  public clearPlayerInputs(players: string | readonly string[]): void {
    const playersToClear: readonly string[] = Array.isArray(players) ? players : [players];
    const { latest_player_inputs, pending_player_inputs } = this.state;
    for (const uid of playersToClear) {
      if (typeof uid !== "string") {
        throw new TypeError(
          "Expected a string representing a player uid, but received non-string!",
        );
      }
      if (latest_player_inputs && uid in latest_player_inputs) {
        delete latest_player_inputs[uid];
      }
      if (pending_player_inputs && uid in pending_player_inputs) {
        delete pending_player_inputs[uid];
      }
    }
  }

  /**
   * Run this tick's physics steps for every living player (see
   * simulation/step-player-movements.ts), then pay out the stamina tree's
   * experience for the time they spent sprinting.
   */
  public updatePlayerPositions(): void {
    const sprintSeconds: Map<string, number> = stepPlayerMovements({
      state: this.state,
      config: this.config,
      livingPlayers: this.livingPlayers,
    });
    if (sprintSeconds.size > 0) {
      const opts = this.combatSimulationOpts();
      for (const [uid, seconds] of sprintSeconds) {
        trainSprintStamina(opts, uid, seconds);
      }
    }
  }

  /** One tick of mana flowing back (see simulation/mana-regen.ts). */
  public regenerateMana(): void {
    regeneratePlayerMana(this.state, this.livingPlayers, this.config.tickrate);
  }

  /** Pay out one tick of every living player's food-driven health regen. */
  public regenerateHealth(): void {
    regeneratePlayerHealth(this.state, [...this.livingPlayers]);
  }

  /**
   * One tick of breath for every living player: held under water, drowned
   * once it runs out, refilled above it (see `simulation/apply-drowning.ts`).
   */
  public updateBreath(): void {
    applyDrowning(
      this.combatSimulationOpts(),
      this.tangiblePlayers,
      this.config.chunk_size,
      1 / this.config.tickrate,
    );
  }

  /**
   * Drop the status effects that have worn off and let burns bite (see
   * simulation/status-effects/).
   */
  public advanceStatusEffects(): void {
    advanceStatusEffects(this.combatSimulationOpts());
  }
}

export default GameStateBuilderMovement;
