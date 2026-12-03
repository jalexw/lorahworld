// admin-world-commands.ts
//
// Privileged commands an admin runs against a whole world's live game state
// rather than one player in it — switching the world's weather (the chat's
// `/weather`), its mob spawning setting (`/mobs`), its inventory-on-death
// rule (`/ondeath`), whether rifts to dungeons open in it
// (`/dungeonportals`), whether players may build in it (`/building`) or
// whether they may hurt each other in it (`/pvp`) — and the ones the server
// itself sends a world: close the rift to a dungeon that is gone, and say
// which party a player is in. They ride the game loop's discrete action
// queue like the per-player commands in `admin-player-commands.ts`, so they
// apply in game-loop order, but need no request-id round trip: whether a
// world can take the command at all (is it loaded? can its atmosphere have
// that weather?) is decided on the main thread from the world's atmosphere
// before the command is forwarded, so the loop's answer is never a surprise.

import type { WeatherCondition } from "@/Atmosphere/WeatherCondition";
import type {
  BuildingSetting,
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  MobSpawningSetting,
  PvpSetting,
  WorldId,
} from "@/WorldDefinition";

/** Switch the world's weather and start a fresh spell of it. */
export interface ISetWeatherCommand {
  type: "setWeather";
  weather: WeatherCondition;
}

/**
 * Switch the world's mob spawning setting. Flipping to a setting that keeps
 * some mobs out also clears the ones of those kinds already in the world —
 * `peaceful` its monsters, `no-mobs` everything (see
 * apply-set-mob-spawning.ts).
 */
export interface ISetMobSpawningCommand {
  type: "setMobSpawning";
  mob_spawning: MobSpawningSetting;
}

/**
 * Switch what a killed player's inventory does in the world (see
 * apply-set-inventory-on-death.ts); decides the next death, touches nothing
 * already dropped or carried.
 */
export interface ISetInventoryOnDeathCommand {
  type: "setInventoryOnDeath";
  inventory_on_death: InventoryOnDeathSetting;
}

/**
 * Switch whether rifts to dungeons open in the world (see
 * simulation/dungeon/apply-set-dungeon-portals.ts); disabling closes every
 * rift standing open.
 */
export interface ISetDungeonPortalsCommand {
  type: "setDungeonPortals";
  dungeon_portals: DungeonPortalsSetting;
}

/**
 * Switch whether players may change the world's blocks (see
 * simulation/apply-set-building.ts); disabling stops every break in
 * progress.
 */
export interface ISetBuildingCommand {
  type: "setBuilding";
  building: BuildingSetting;
}

/**
 * Switch whether players may hurt each other in the world (see
 * simulation/apply-set-pvp.ts); decides the next blow, touches nothing
 * already dealt.
 */
export interface ISetPvpCommand {
  type: "setPvp";
  pvp: PvpSetting;
}

/**
 * Close the rift leading to a dungeon world, if one stands open in this
 * world: the server sends it once that dungeon is gone (cleared and left,
 * so deleted), so nobody steps into a dungeon that no longer exists.
 */
export interface ICloseDungeonPortalCommand {
  type: "closeDungeonPortal";
  dungeon_world_id: WorldId;
}

/**
 * Put a player in a party, or out of one (`party_id` null): the server's
 * main thread keeps the parties (they span worlds) and tells the world of
 * its players' as they join or leave one (see simulation/parties.ts).
 * Ignored for a player no longer in the world.
 */
export interface ISetPlayerPartyCommand {
  type: "setPlayerParty";
  uid: string;
  party_id: string | null;
}

export type TAdminWorldCommand =
  | ISetWeatherCommand
  | ISetMobSpawningCommand
  | ISetInventoryOnDeathCommand
  | ISetDungeonPortalsCommand
  | ISetBuildingCommand
  | ISetPvpCommand
  | ICloseDungeonPortalCommand
  | ISetPlayerPartyCommand;

export function isAdminWorldCommand(
  input: unknown,
): input is TAdminWorldCommand {
  if (typeof input !== "object" || input === null || !("type" in input)) {
    return false;
  }
  return (
    input.type === "setWeather" ||
    input.type === "setMobSpawning" ||
    input.type === "setInventoryOnDeath" ||
    input.type === "setDungeonPortals" ||
    input.type === "setBuilding" ||
    input.type === "setPvp" ||
    input.type === "closeDungeonPortal" ||
    input.type === "setPlayerParty"
  );
}
