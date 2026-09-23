import type { ILorahworldServerGameState } from "../game-state-schema";
import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ILogger } from "@/ILogger";
import type { PlayerStats } from "@/PlayerStats/PlayerStatsSchema";
import { createDefaultPlayerStats } from "@/PlayerStats/PlayerStatsSchema";

/** What the damage helpers need: the state to mutate and somewhere to log. */
export interface IApplyDamageOpts {
  /** Mutated in place — damage lands directly on the live game state. */
  state: ILorahworldServerGameState;
  /**
   * Records a combat happening for this tick's broadcast. Entries carry only
   * what the simulation knows; the world id, tick, and wall-clock timestamp
   * are stamped by the post-tick broadcast.
   */
  log: (entry: TCombatLogEntry) => void;
  /**
   * Told the moment a player's killing blow lands, whatever dealt it, with
   * the body still where it fell and before any respawn — the builder
   * spills the player's inventory here per the world's inventory-on-death
   * rule (see apply-death-drops.ts). Optional so tests that only deal
   * damage need not care.
   */
  onPlayerKilled?: (uid: string) => void;
}

/**
 * The stat block the modifier formulas run on for a player: their record in
 * the state, or the default block when they have none (a uid mid-leave), so
 * damage is never scaled by a missing stat.
 */
export function getPlayerStatsForCombat(
  state: ILorahworldServerGameState,
  uid: string,
): PlayerStats {
  return state.player_stats[uid] ?? createDefaultPlayerStats();
}

/**
 * Everything a per-tick combat simulation step operates on. Passing this
 * explicitly (rather than reaching into the state builder) keeps each step a
 * plain function that is easy to read and to test on its own.
 */
export interface ICombatSimulationOpts extends IApplyDamageOpts {
  config: LorahworldServerConfig;
  logger: ILogger;
  /**
   * Players alive at the start of this step, snapshotted once by the caller.
   * A player killed part-way through a step therefore still counts as a
   * target for the rest of it, which is what the simulation did before these
   * steps were split out of the builder.
   */
  livingPlayers: readonly string[];
}
