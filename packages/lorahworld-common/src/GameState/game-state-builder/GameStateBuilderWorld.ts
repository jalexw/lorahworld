// GameStateBuilderWorld.ts
//
// The world's own steps, run every tick after the players' inputs: mobs,
// projectiles and spell zones, dropped items, blocks being broken and crops
// growing, fishing lines, garrisons and villagers, the weather and the clock,
// dungeons and the tutorial.

import { normalizeDaylightCyclePhase } from "@/WorldTime";
import { advanceWeather } from "@/Atmosphere/weather-simulation";
import { refreshHeldItems } from "../simulation/apply-held-items";
import {
  advanceBlockBreaking,
  advanceDungeon,
  advanceFarming,
  advanceFishingLines,
  advanceSpellZones,
  advanceTutorial,
  collectDroppedItems,
  despawnDistantMobs,
  postVillageResidentsIfDue,
  simulateDroppedItems,
  simulateMobs,
  simulateProjectiles,
  spawnDungeonPortalsIfDue,
  spawnMobsIfDue,
  spawnStructureGarrisonsIfDue,
} from "../simulation";
import GameStateBuilderActions from "./GameStateBuilderActions";

export abstract class GameStateBuilderWorld extends GameStateBuilderActions {
  public updateMobs(): void {
    simulateMobs(this.combatSimulationOpts());
  }

  public maybeSpawnMobs(): void {
    spawnMobsIfDue(this.combatSimulationOpts());
  }

  public maybeDespawnDistantMobs(): void {
    despawnDistantMobs(this.combatSimulationOpts());
  }

  /** Post the garrisons of structures players have come near (see @/Structures). */
  public maybeSpawnStructureGarrisons(): void {
    spawnStructureGarrisonsIfDue(this.combatSimulationOpts());
  }

  /**
   * Bring out the people of the villages players are near, and send those
   * of villages nobody is near home (see simulation/villages/).
   */
  public maybePostVillageResidents(): void {
    postVillageResidentsIfDue({ state: this.state, config: this.config, log: this.logs.to("npc") });
  }

  public updateProjectiles(): void {
    simulateProjectiles(this.combatSimulationOpts());
  }

  /**
   * Pulse the lingering spell zones that are due (wildfire, quicksand, a
   * sacred grove) and drop the ones whose time is up (see
   * `simulation/spell-zones.ts`).
   */
  public updateSpellZones(): void {
    advanceSpellZones(this.combatSimulationOpts());
  }

  /** Fly / land dropped items, then hand collectable ones to nearby players. */
  public updateDroppedItems(): void {
    simulateDroppedItems(this.droppedItemSimulationOpts());
    collectDroppedItems(this.droppedItemSimulationOpts());
  }

  /** Re-read every player's hand from their inventory (end of the tick). */
  public refreshHeldItems(): void {
    refreshHeldItems(this.heldItemsOpts());
  }

  /** One tick of mining for every player mid-break; completed breaks are logged. */
  public advanceBlockBreaking(): void {
    advanceBlockBreaking(this.blockEditSimulationOpts());
  }

  /** Grow crops and fill hives (see simulation/advance-farming.ts). */
  public advanceFarming(): void {
    advanceFarming({ state: this.state, config: this.config, log: this.logs.to("blockEdit") });
  }

  /** Bites, fish getting away, lines snapped or dropped (simulation/fishing/advance-fishing-lines.ts). */
  public advanceFishing(): void {
    advanceFishingLines(this.fishingSimulationOpts());
  }

  /** Roll the world's weather forward one tick (see Atmosphere/weather-simulation.ts). */
  public advanceWeather(): void {
    const result = advanceWeather({ state: this.state, tickrate: this.config.tickrate });
    if (result.changed) {
      this.logger.verbose(
        `Weather in world '${this.world_id}' changed from ${result.changed.from} to ${result.changed.to}.`,
      );
    }
  }

  /**
   * Stamp the world's time of day onto the state (the game loop reads it off
   * the world's clock before simulating each tick), so the simulation knows
   * how dark the world is — see Atmosphere/world-light.ts.
   */
  public setDaylightCycle(daylight_cycle: number): void {
    this.state.daylight_cycle = normalizeDaylightCyclePhase(daylight_cycle);
  }

  /**
   * Stamp the world's clock onto the state beside its time of day, so the
   * simulation knows tonight's moon — a blood moon brings out more monsters
   * (see simulation/moon-monster-spawns.ts).
   */
  public setWorldTime(world_time_ms: number): void {
    if (!Number.isFinite(world_time_ms)) {
      throw new RangeError("'world_time_ms' must be a finite number!");
    }
    this.state.world_time_ms = Math.max(0, world_time_ms);
  }

  /**
   * A dungeon world's step: post its roster as adventurers arrive, count the
   * slain, open the way out once they all are (see
   * simulation/dungeon/advance-dungeon.ts). A no-op outside dungeons.
   */
  public advanceDungeon(): void {
    advanceDungeon(this.dungeonSimulationOpts());
  }

  /** An overworld's rifts: close the expired, maybe open one near a player. */
  public maybeSpawnDungeonPortals(): void {
    spawnDungeonPortalsIfDue(this.dungeonSimulationOpts());
  }

  /**
   * The tutorial world's step: stand its training dummies up, raise its
   * rift out, and move every player on through the steps they have done
   * (see simulation/tutorial/advance-tutorial.ts). A no-op anywhere else.
   */
  public advanceTutorial(): void {
    advanceTutorial({
      state: this.state,
      config: this.config,
      log: this.logs.to("tutorial"),
      logInventory: this.logs.to("inventory"),
      logBlockEdit: this.logs.to("blockEdit"),
    });
  }
}

export default GameStateBuilderWorld;
