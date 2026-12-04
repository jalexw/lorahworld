// SocketHandlerContext.ts
//
// What every socket event handler is built from: the server-wide
// dependencies handed to setupConnectionHandlers once at boot, plus the
// socket that just connected.

import type { IGameServerSocket } from "@/transport/GameServerTransport";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import type { IGameServer } from "@/transport/GameServerTransport";
import type { WorldManager } from "@/world/WorldManager";
import type { ICharacterStore } from "@/characters/ICharacterStore";
import type { IAdminStore } from "@/admin/IAdminStore";
import type { IWorldTimeController } from "@/admin/WorldTimeController";
import type { IWorldWeatherController } from "@/admin/WorldWeatherController";
import type { IWorldMobSpawningController } from "@/admin/WorldMobSpawningController";
import type { IWorldInventoryOnDeathController } from "@/admin/WorldInventoryOnDeathController";
import type { IWorldBuildingController } from "@/admin/WorldBuildingController";
import type { IWorldPvpController } from "@/admin/WorldPvpController";
import type { IWorldDungeonPortalsController } from "@/admin/WorldDungeonPortalsController";
import type { WorldDungeon } from "@lorahworld/common/Dungeons";
import type { IWorldCreationController } from "@/admin/WorldCreationController";
import type { IWorldDeletionController } from "@/admin/WorldDeletionController";
import type { IWorldSwapController } from "@/world/WorldSwapController";
import type { IAdminPlayerCommandController } from "@/admin/AdminPlayerCommandController";
import type { IServerPerfReporter } from "@/perf/ServerPerfMonitor";
import type { IServerPlayerListBroadcaster } from "./server-info/ServerPlayerListBroadcaster";
import type { PartyController } from "@/parties/PartyController";

/** A connected client, typed with the shared wire protocol. */
export type TGameServerSocket = IGameServerSocket;

export interface ISocketHandlerDependencies {
  server: IGameServer;
  worlds: WorldManager;
  characters: ICharacterStore;
  /** Decides who may run privileged commands (e.g. setTime). */
  admins: IAdminStore;
  /** Applies the admin setTime command (persistence + live worlds). */
  worldTime: IWorldTimeController;
  /** Applies the admin setWeather command (live worlds only). */
  worldWeather: IWorldWeatherController;
  /** Applies the admin setMobSpawning command (persistence + live worlds). */
  worldMobSpawning: IWorldMobSpawningController;
  /** Applies the admin setInventoryOnDeath command (persistence + live worlds). */
  worldInventoryOnDeath: IWorldInventoryOnDeathController;
  /** Applies the admin setBuilding command (persistence + live worlds). */
  worldBuilding: IWorldBuildingController;
  /** Applies the admin setPvp command (persistence + live worlds). */
  worldPvp: IWorldPvpController;
  /** Applies the admin setDungeonPortals command (persistence + live worlds). */
  worldDungeonPortals: IWorldDungeonPortalsController;
  /** Applies the admin createWorld command (stores a new world row). */
  worldCreation: IWorldCreationController;
  /** Applies the admin deleteWorld command (kick + delete + regenerate). */
  worldDeletion: IWorldDeletionController;
  /** Applies the admin swapWorld command and gates portal placement. */
  worldSwap: IWorldSwapController;
  /** Applies the admin healPlayer / giveItem / grantSkillExperience / grantLoadout / setGodMode / setGameMode commands. */
  adminPlayerCommands: IAdminPlayerCommandController;
  /** Lists every stored world, for the admin queryWorlds command. */
  listWorlds: () => Promise<readonly WorldDefinition[]>;
  /**
   * Every dungeon world's record by world id, for the admin queryWorlds
   * command; omitted (tests) means no world is a dungeon.
   */
  listWorldDungeons?: () => Promise<ReadonlyMap<string, WorldDungeon>>;
  /**
   * The server's latest performance report, for the admin
   * queryServerPerformance command; omitted (tests) means none is kept.
   */
  perf?: IServerPerfReporter;
  /**
   * Sends every client the player list again once who is connected changes
   * (a socket connecting or disconnecting); omitted (tests) means the list
   * only goes out when asked for.
   */
  playerList?: IServerPlayerListBroadcaster;
  /**
   * The parties (they span worlds, so the main thread keeps them): the
   * party commands, party chat, and a player's connections opening and
   * closing (an away member keeps their place a while). Omitted (tests)
   * means parties are not available.
   */
  parties?: PartyController;
  /**
   * Public (wire-safe) config, already stripped of server-only flags — see
   * toPublicServerConfig in utils/config.ts.
   */
  config: LorahworldServerConfig;
}

/** The dependencies plus the one socket a set of listeners is built for. */
export interface ISocketHandlerContext extends ISocketHandlerDependencies {
  socket: TGameServerSocket;
}
