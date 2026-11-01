import type { ILorahworldServerGameState } from "../game-state-schema";
import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ILogger } from "@/ILogger";
import type { PlayerStats } from "@/PlayerStats/PlayerStatsSchema";
import { createDefaultPlayerStats } from "@/PlayerStats/PlayerStatsSchema";
import { applyEquipmentStatBonuses } from "@/Equipment/equipment-stat-bonuses";
import type { PlayerSkills } from "@/SkillTrees/SkillTreeProgress";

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
  /**
   * Told the moment a mob is killed (its record already removed), with the
   * mob as it fell and who landed the killing blow — the builder drops its
   * loot here (see apply-mob-loot.ts) and counts a training dummy towards
   * its killer's tutorial (see tutorial/tutorial-steps.ts). Optional so
   * tests that only deal damage need not care.
   */
  onMobKilled?: (mob: ServerMobState, source: TCombatEntityRef) => void;
}

/**
 * The stat block the modifier formulas run on for a player: their record in
 * the state, or the default block when they have none (a uid mid-leave), so
 * damage is never scaled by a missing stat — with what they wear added on
 * (armour raises Defense, see `applyEquipmentStatBonuses`).
 */
export function getPlayerStatsForCombat(
  state: ILorahworldServerGameState,
  uid: string,
): PlayerStats {
  return applyEquipmentStatBonuses(
    state.player_stats[uid] ?? createDefaultPlayerStats(),
    state.player_equipment[uid],
  );
}

/**
 * What a player has trained, for the skill modifiers: their record in the
 * state, or nothing learned when they have none (a uid mid-leave, a player
 * who never trained).
 */
export function getPlayerSkillsForCombat(
  state: ILorahworldServerGameState,
  uid: string,
): PlayerSkills {
  return state.player_skills[uid] ?? {};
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
  /**
   * Records an inventory / dropped item happening for this tick's
   * broadcast: a shot taking an arrow out of the inventory, a missed arrow
   * left lying where it landed. Optional so combat tests that never touch
   * an inventory need not care; without it a missed arrow simply vanishes.
   */
  logInventory?: (entry: TInventoryLogEntry) => void;
  /**
   * Records a block placed by a spell (a flower field) for this tick's
   * broadcast and persistence, like a placeBlock input's. Optional so combat
   * tests that never touch the block grid need not care; without it a
   * flower field grows nothing.
   */
  logBlockEdit?: (entry: TBlockEditLogEntry) => void;
  /** Random source in [0, 1); injectable so tests can pin a roll. */
  random?: () => number;
}
