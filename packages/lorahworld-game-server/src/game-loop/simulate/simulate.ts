import LorahworldServerGameStateBuilder, {
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import type { TCombatLogEntry } from "@lorahworld/common/Combat";
import type { TInventoryLogEntry } from "@lorahworld/common/Inventory";
import type { TBlockEditLogEntry } from "@lorahworld/common/Blocks";
import type {
  TDungeonLogEntry,
  TSpawnPointLogEntry,
  TFishingLogEntry,
  TTutorialLogEntry,
  TQuestLogEntry,
  TNpcLogEntry,
} from "@lorahworld/common/GameState";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import { measurePerfSpan } from "@lorahworld/common/Perf";

export interface ISimulateResult {
  state: ILorahworldServerGameState;
  /**
   * Combat happenings from this tick's simulation (mob attacks, projectile
   * impacts, mob deaths), for the post-tick broadcast to turn into events.
   */
  combatLog: readonly TCombatLogEntry[];
  /**
   * Inventory happenings from this tick's simulation (drops falling and
   * landing, players collecting them, drops expiring).
   */
  inventoryLog: readonly TInventoryLogEntry[];
  /**
   * Block happenings from this tick's simulation: breaks that completed
   * (the block gave way) or were abandoned (the player walked off, died),
   * and growing blocks moving to their next stage.
   */
  blockEdits: readonly TBlockEditLogEntry[];
  /**
   * Dungeon happenings from this tick's simulation: a dungeon's progress,
   * rifts opening and closing in an overworld, lines for the chat.
   */
  dungeonLog: readonly TDungeonLogEntry[];
  /**
   * Tutorial happenings from this tick's simulation: players finishing a
   * step, lines for their chat.
   */
  tutorialLog: readonly TTutorialLogEntry[];
  /**
   * Spawn point happenings from this tick's simulation: a respawn finding
   * the player's bed gone.
   */
  spawnPointLog: readonly TSpawnPointLogEntry[];
  /**
   * Fishing happenings from this tick's simulation: bites, fish getting
   * away, lines snapped or dropped.
   */
  fishingLog: readonly TFishingLogEntry[];
  /**
   * Quest happenings from this tick's simulation: kills and dungeon clears
   * counted towards players' quests, lines for their chat.
   */
  questLog: readonly TQuestLogEntry[];
  /** NPC happenings from this tick's simulation: villagers coming and going. */
  npcLog: readonly TNpcLogEntry[];
}

function simulate(
  state: ILorahworldServerGameState,
  config: LorahworldServerConfig,
  logger: ILogger
): ILorahworldServerGameState {
  return simulateWithCombatLog(state, config, logger).state;
}

function simulateWithCombatLog(
  state: ILorahworldServerGameState,
  config: LorahworldServerConfig,
  logger: ILogger,
): ISimulateResult {
  const server_tick: number = state.server_tick;

  const newState: LorahworldServerGameStateBuilder =
    LorahworldServerGameStateBuilder.fromGameState({ state, config, logger });

  measurePerfSpan("sim.playerSpawns", (): void => {
    const { deadPlayers } = newState.gatherLivingAndDeadPlayers();

    /**
     * Clear inputs for dead players
     */
    newState.clearPlayerInputs([...deadPlayers.values()]);

    /**
     * Handle scheduling spawns for players that are dead
     */
    newState.scheduleDeadPlayerSpawns();

    /**
     * Handle initializing players for any scheduled spawns
     */
    newState.applyScheduledPlayerSpawns();
  });

  /**
   * Compute new positions for living players
   */
  measurePerfSpan("sim.players", () => newState.updatePlayerPositions());

  /**
   * Mining: one tick of progress on every block a player is breaking, from
   * where they now stand (walking out of reach abandons the break); blocks
   * that give way drop their items for the step below to fly and land.
   */
  measurePerfSpan("sim.blockBreaking", () => newState.advanceBlockBreaking());

  /**
   * Combat: let worn-off status effects lapse (and burns bite), regenerate
   * mana (quicker under clarity), pay out the health regeneration of eaten food,
   * run mob AI (wander/chase/attack), fly projectiles into whatever they
   * hit, pulse the lingering spell zones, cull mobs that have been far
   * from every player for a while, top up the mob population (despawning first, so a freed slot can be
   * refilled near whoever is actually playing), and man the structures
   * (goblin camps, wizard totems) players are approaching. Players killed
   * here are seen as dead by the next tick's spawn scheduling, reusing the
   * existing respawn flow; a killing blow (here or while processing the
   * inputs) spills the victim's pockets per the world's inventory-on-death
   * rule the moment it lands, so those drops fly and land with the others
   * below.
   */
  measurePerfSpan("sim.vitals", (): void => {
    newState.advanceStatusEffects();
    newState.regenerateMana();
    newState.regenerateHealth();
    newState.updateBreath();
  });
  measurePerfSpan("sim.mobs", () => newState.updateMobs());
  measurePerfSpan("sim.projectiles", () => newState.updateProjectiles());
  measurePerfSpan("sim.spellZones", () => newState.updateSpellZones());
  measurePerfSpan("sim.despawnMobs", () => newState.maybeDespawnDistantMobs());
  measurePerfSpan("sim.spawnMobs", () => newState.maybeSpawnMobs());
  measurePerfSpan("sim.garrisons", () => newState.maybeSpawnStructureGarrisons());
  /**
   * Villages: the people of the villages players are near come out to give
   * their quests (and go home once nobody is near).
   */
  measurePerfSpan("sim.villagers", () => newState.maybePostVillageResidents());

  /**
   * Dungeons: in a dungeon world, post its roster as adventurers arrive,
   * count the slain and open the way out once they all are; in an
   * overworld, close the rifts whose time is up and maybe open one near a
   * player (see @lorahworld/common/Dungeons). After the mobs above, so a
   * monster killed this tick is counted this tick.
   */
  measurePerfSpan("sim.dungeon", () => newState.advanceDungeon());
  measurePerfSpan("sim.dungeonPortals", () => newState.maybeSpawnDungeonPortals());

  /**
   * The tutorial: in the tutorial world, stand its training dummies up,
   * raise its rift out and move every player on through the steps they
   * have done (see @lorahworld/common/Tutorial). After the mobs above, so
   * a dummy knocked down this tick is stood back up on schedule.
   */
  measurePerfSpan("sim.tutorial", () => newState.advanceTutorial());

  /**
   * Weather: roll the current spell forward on the schedule the world's
   * atmosphere allows (a cavern never changes).
   */
  measurePerfSpan("sim.weather", () => newState.advanceWeather());

  /**
   * Farming: once a farming interval, crops grow and bee hives fill —
   * faster by water, in the rain, among flowers (see
   * @lorahworld/common/Farming). Stage changes join this tick's block edits.
   */
  measurePerfSpan("sim.farming", () => newState.advanceFarming());

  /**
   * Fishing: lines dropped with the rod or snapped by walking off, fish
   * biting when their time comes and getting away when nobody reels them
   * in (see @lorahworld/common/Fishing).
   */
  measurePerfSpan("sim.fishing", () => newState.advanceFishing());

  /**
   * Items on the ground: fly / land the drops, then let players standing
   * over collectable ones pocket them.
   */
  measurePerfSpan("sim.droppedItems", () => newState.updateDroppedItems());

  /**
   * Hands: what each player holds is re-read from their inventory after
   * everything that moves items, so a held stack used up, thrown away or
   * picked up into the held slot changes what the world sees this tick.
   */
  measurePerfSpan("sim.heldItems", () => newState.refreshHeldItems());

  return {
    state: {
      ...newState.exportState(),
      server_tick: server_tick + 1,
    },
    combatLog: newState.drainCombatLog(),
    inventoryLog: newState.drainInventoryLog(),
    blockEdits: newState.drainBlockEdits(),
    dungeonLog: newState.drainDungeonLog(),
    tutorialLog: newState.drainTutorialLog(),
    spawnPointLog: newState.drainSpawnPointLog(),
    fishingLog: newState.drainFishingLog(),
    questLog: newState.drainQuestLog(),
    npcLog: newState.drainNpcLog(),
  };
}

export { simulate, simulateWithCombatLog, simulate as default };
