// WorldAdminCommands.ts
//
// The admin commands about worlds: their clocks, weather and settings,
// listing, creating, deleting and swapping worlds, the server's
// performance and announcements. Each resolves with the server's
// acknowledgement — a refusal with a reason when the player is not an
// admin or the world is unknown — and rejects if none arrives within
// `timeoutMs`. A setting command names one world, or applies to every
// world when `world` is undefined.

import type {
  BuildingSetting,
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  MobSpawningSetting,
  PvpSetting,
  WorldId,
} from "@lorahworld/common/WorldDefinition";
import type { WeatherCondition } from "@lorahworld/common/Atmosphere";
import type {
  CreateWorldRequest,
  CreateWorldResponse,
  DeleteWorldResponse,
  QueryServerPerformanceResponse,
  QueryWorldsResponse,
  SendServerAnnouncementRequest,
  SendServerAnnouncementResponse,
  SetBuildingResponse,
  SetDungeonPortalsResponse,
  SetInventoryOnDeathResponse,
  SetMobSpawningResponse,
  SetPvpResponse,
  SetTimeResponse,
  SetWeatherResponse,
  SwapWorldResponse,
} from "@lorahworld/common/SocketEvents";
import { emitAcknowledged } from "./emit-acknowledged";
import { SocialRequests } from "./SocialRequests";

type TWorld = WorldId | undefined;

export abstract class WorldAdminCommands extends SocialRequests {
  /** Set the time of day (0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 = midnight). */
  public setTime(daylight_cycle: number, world: TWorld, timeoutMs: number): Promise<SetTimeResponse> {
    return emitAcknowledged(this.io, timeoutMs, "setTime", daylight_cycle, world);
  }

  /**
   * Switch the weather (every loaded world when none is named); refused
   * where the world's atmosphere cannot have that weather.
   */
  public setWeather(weather: WeatherCondition, world: TWorld, timeoutMs: number): Promise<SetWeatherResponse> {
    return emitAcknowledged(this.io, timeoutMs, "setWeather", weather, world);
  }

  /**
   * Switch mob spawning (`standard` | `peaceful` | `no-mobs`). The setting
   * is persisted and pushed into running worlds, where `peaceful` also
   * clears the monsters already there and `no-mobs` every mob.
   */
  public setMobSpawning(
    mob_spawning: MobSpawningSetting,
    world: TWorld,
    timeoutMs: number,
  ): Promise<SetMobSpawningResponse> {
    return emitAcknowledged(this.io, timeoutMs, "setMobSpawning", mob_spawning, world);
  }

  /** Switch what a killed player's inventory does. */
  public setInventoryOnDeath(
    inventory_on_death: InventoryOnDeathSetting,
    world: TWorld,
    timeoutMs: number,
  ): Promise<SetInventoryOnDeathResponse> {
    return emitAcknowledged(this.io, timeoutMs, "setInventoryOnDeath", inventory_on_death, world);
  }

  /** Switch whether players may change the blocks (every world but the dungeons when none is named). */
  public setBuilding(building: BuildingSetting, world: TWorld, timeoutMs: number): Promise<SetBuildingResponse> {
    return emitAcknowledged(this.io, timeoutMs, "setBuilding", building, world);
  }

  /** Switch whether players may hurt each other. */
  public setPvp(pvp: PvpSetting, world: TWorld, timeoutMs: number): Promise<SetPvpResponse> {
    return emitAcknowledged(this.io, timeoutMs, "setPvp", pvp, world);
  }

  /** Switch whether rifts to dungeons open (every world but the dungeons when none is named). */
  public setDungeonPortals(
    dungeon_portals: DungeonPortalsSetting,
    world: TWorld,
    timeoutMs: number,
  ): Promise<SetDungeonPortalsResponse> {
    return emitAcknowledged(this.io, timeoutMs, "setDungeonPortals", dungeon_portals, world);
  }

  /** List every world stored on the server, with creation time and live state (loaded? how many players?). */
  public queryWorlds(timeoutMs: number): Promise<QueryWorldsResponse> {
    return emitAcknowledged(this.io, timeoutMs, "queryWorlds");
  }

  /**
   * The server's latest performance report (each running world's game loop
   * over its last report window, and the main thread's).
   */
  public queryServerPerformance(timeoutMs: number): Promise<QueryServerPerformanceResponse> {
    return emitAcknowledged(this.io, timeoutMs, "queryServerPerformance");
  }

  /**
   * Store a brand new world with the given id, name, terrain generator and
   * settings (no worker runs it until a player joins it); refused when the
   * id is taken or the generator unknown.
   */
  public createWorld(request: CreateWorldRequest, timeoutMs: number): Promise<CreateWorldResponse> {
    return emitAcknowledged(this.io, timeoutMs, "createWorld", request);
  }

  /**
   * Permanently delete the named world — terrain and blocks included —
   * kicking any players in it back to the lobby. The server's default world
   * is re-created from scratch afterwards (with the currently configured
   * default terrain generator).
   */
  public deleteWorld(world: WorldId, timeoutMs: number): Promise<DeleteWorldResponse> {
    return emitAcknowledged(this.io, timeoutMs, "deleteWorld", world);
  }

  /**
   * Move this player into the named world. Only initiates the swap — the
   * server separately sends `worldSwapped`, which is what actually drives
   * the client's leave-and-rejoin into the destination. A world that does
   * not exist yet is refused unless `create` is set.
   */
  public swapWorld(world: WorldId, create: boolean, timeoutMs: number): Promise<SwapWorldResponse> {
    return emitAcknowledged(this.io, timeoutMs, "swapWorld", world, create);
  }

  /**
   * Send a message to every connected player as a `serverMessage` (the
   * chat's `/announce`); answered with how many players it reached.
   */
  public sendServerAnnouncement(
    request: SendServerAnnouncementRequest,
    timeoutMs: number,
  ): Promise<SendServerAnnouncementResponse> {
    return emitAcknowledged(this.io, timeoutMs, "sendServerAnnouncement", request);
  }
}

export default WorldAdminCommands;
