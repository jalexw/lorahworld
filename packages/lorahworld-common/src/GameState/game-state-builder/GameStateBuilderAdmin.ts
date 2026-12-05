// GameStateBuilderAdmin.ts
//
// What the server and its admins command of a world: the per-player admin
// commands (answered through the admin-result log), the map editor's edits,
// the world's settings, and the server's own bookkeeping (rifts to gone
// dungeons, parties kept on the main thread).

import { setWeather, type TSetWeatherResult } from "@/Atmosphere/weather-simulation";
import type {
  IEditTerrainCommand,
  IGiveItemCommand,
  IGrantLoadoutCommand,
  IGrantSkillExperienceCommand,
  IHealPlayerCommand,
  IOpenDungeonPortalCommand,
  IPlacePrefabCommand,
  ISetGameModeCommand,
  ISetGodModeCommand,
} from "../admin-player-commands";
import type {
  ICloseDungeonPortalCommand,
  ISetBuildingCommand,
  ISetDungeonPortalsCommand,
  ISetInventoryOnDeathCommand,
  ISetMobSpawningCommand,
  ISetPlayerPartyCommand,
  ISetPvpCommand,
  ISetWeatherCommand,
} from "../admin-world-commands";
import {
  applyBuildingSetting,
  applyDungeonPortalsSetting,
  applyInventoryOnDeathSetting,
  applyMobSpawningSetting,
  applyPvpSetting,
  applySetPlayerParty,
  closeDungeonPortalSite,
  resolveEditTerrain,
  resolveGiveItem,
  resolveGrantLoadout,
  resolveGrantSkillExperience,
  resolveHealPlayer,
  resolveOpenDungeonPortal,
  resolvePlacePrefab,
  resolveSetGameMode,
  resolveSetGodMode,
  type IApplyBuildingSettingResult,
  type IApplyDungeonPortalsSettingResult,
  type IApplyInventoryOnDeathSettingResult,
  type IApplyMobSpawningSettingResult,
  type IApplyPvpSettingResult,
} from "../simulation";
import GameStateBuilderWorld from "./GameStateBuilderWorld";

export abstract class GameStateBuilderAdmin extends GameStateBuilderWorld {
  // Per-player commands: each result is queued for the tick to answer

  /** Admin `/heal`. */
  public applyHealPlayer(command: IHealPlayerCommand): void {
    this.logs.push("adminResult", resolveHealPlayer(this.droppedItemSimulationOpts(), command));
  }

  /** Admin `/item`: as applyHealPlayer, logging the inventory change too. */
  public applyGiveItem(command: IGiveItemCommand): void {
    this.logs.push("adminResult", resolveGiveItem(this.droppedItemSimulationOpts(), command));
  }

  /** Admin `/xp`: as applyHealPlayer, the player told of their progress. */
  public applyGrantSkillExperience(command: IGrantSkillExperienceCommand): void {
    this.logs.push("adminResult", resolveGrantSkillExperience(this.combatSimulationOpts(), command));
  }

  /** Admin `/loadout`: every tree maxed and the ability weapons handed out. */
  public applyGrantLoadout(command: IGrantLoadoutCommand): void {
    this.logs.push("adminResult", resolveGrantLoadout(this.combatSimulationOpts(), command));
  }

  /** Admin `/god`: the player made invulnerable, or mortal again. */
  public applySetGodMode(command: ISetGodModeCommand): void {
    this.logs.push("adminResult", resolveSetGodMode(this.state, command));
  }

  /** Admin `/gamemode`: the player switched to survival or spectator. */
  public applySetGameMode(command: ISetGameModeCommand): void {
    const opts = {
      state: this.state,
      chunk_size: this.config.chunk_size,
      logBlockEdit: this.logs.to("blockEdit"),
    };
    this.logs.push("adminResult", resolveSetGameMode(opts, command));
  }

  /** Admin `/rift`: open a rift to a dungeon beside a player. */
  public applyOpenDungeonPortal(command: IOpenDungeonPortalCommand): void {
    this.logs.push("adminResult", resolveOpenDungeonPortal(this.dungeonSimulationOpts(), command));
  }

  /** The map editor's prefab tool: a prefab set down whole, as one map edit. */
  public applyPlacePrefab(command: IPlacePrefabCommand): void {
    this.logs.push("adminResult", resolvePlacePrefab(this.mapEditorSimulationOpts(), command));
  }

  /** The map editor's terrain brush: one stroke, as one map edit. */
  public applyEditTerrain(command: IEditTerrainCommand): void {
    this.logs.push("adminResult", resolveEditTerrain(this.mapEditorSimulationOpts(), command));
  }

  // World settings: each switch is logged with what it was

  private logSettingChange(setting: string, now: string, was: string, extra: string = "."): void {
    this.logger.log(
      `${setting} in world '${this.world_id}' set to ${now} by an admin (was ${was})${extra}`,
    );
  }

  /** Admin `/weather`: switch the weather and start a fresh spell of it. */
  public applySetWeather(command: ISetWeatherCommand): TSetWeatherResult {
    const result = setWeather({
      state: this.state,
      tickrate: this.config.tickrate,
      weather: command.weather,
    });
    if (result.ok) {
      this.logSettingChange("Weather", result.weather, result.previous);
    } else {
      this.logger.warn(
        `Ignoring setWeather '${command.weather}' for world '${this.world_id}': its atmosphere '${this.state.atmosphere}' cannot have that weather.`,
      );
    }
    return result;
  }

  /**
   * Admin `/mobs`: switch the world's mob spawning setting. Switching to
   * peaceful clears the monsters already in the world in the same tick (the
   * animals stay); switching to no-mobs clears every mob.
   */
  public applySetMobSpawning(command: ISetMobSpawningCommand): IApplyMobSpawningSettingResult {
    const opts = this.combatSimulationOpts();
    const result = applyMobSpawningSetting({
      state: opts.state,
      log: opts.log,
      mob_spawning: command.mob_spawning,
    });
    const cleared: number = result.cleared_mob_ids.length;
    this.logSettingChange(
      "Mob spawning",
      result.mob_spawning,
      result.previous,
      cleared > 0 ? `; cleared ${cleared} mob(s).` : ".",
    );
    return result;
  }

  /** Admin `/ondeath`: switch what a killed player's inventory does. */
  public applySetInventoryOnDeath(
    command: ISetInventoryOnDeathCommand,
  ): IApplyInventoryOnDeathSettingResult {
    const result = applyInventoryOnDeathSetting({
      state: this.state,
      inventory_on_death: command.inventory_on_death,
    });
    this.logSettingChange("Inventory on death", result.inventory_on_death, result.previous);
    return result;
  }

  /** Admin `/building`: switch whether players may change the world's blocks. */
  public applySetBuilding(command: ISetBuildingCommand): IApplyBuildingSettingResult {
    const result = applyBuildingSetting(this.state, command.building);
    this.logSettingChange("Building", result.building, result.previous);
    return result;
  }

  /** Admin `/pvp`: switch whether players may hurt each other. */
  public applySetPvp(command: ISetPvpCommand): IApplyPvpSettingResult {
    const result = applyPvpSetting(this.state, command.pvp);
    this.logSettingChange("PvP", result.pvp, result.previous);
    return result;
  }

  /** Admin `/dungeonportals`: switch whether rifts open; disabling closes them. */
  public applySetDungeonPortals(
    command: ISetDungeonPortalsCommand,
  ): IApplyDungeonPortalsSettingResult {
    const result = applyDungeonPortalsSetting(this.dungeonSimulationOpts(), command.dungeon_portals);
    const closed: number = result.closed_dungeon_world_ids.length;
    this.logSettingChange(
      "Dungeon portals",
      result.dungeon_portals,
      result.previous,
      closed > 0 ? `; closed ${closed} rift(s).` : ".",
    );
    return result;
  }

  // The server's own bookkeeping

  /** The server closing the rift to a dungeon that is gone. */
  public applyCloseDungeonPortal(command: ICloseDungeonPortalCommand): boolean {
    return closeDungeonPortalSite(this.dungeonSimulationOpts(), command.dungeon_world_id);
  }

  /** The server telling the world a player joined or left a party. */
  public applySetPlayerParty(command: ISetPlayerPartyCommand): boolean {
    return applySetPlayerParty(this.state, command);
  }
}

export default GameStateBuilderAdmin;
