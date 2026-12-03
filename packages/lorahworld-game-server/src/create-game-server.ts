// create-game-server.ts
//
// Assembles a game server from the three things its host supplies: the
// sockets players connect on (transport/GameServerTransport.ts), where
// worlds, characters and admins are stored (storage/IGameServerStorage.ts),
// and how a world is run and persisted (world/world-runtime.ts). Everything
// between — the world manager, the dungeon and admin controllers, the socket
// event handlers — is the same whoever hosts it:
//
// - the dedicated server (apps/lorahworld-server) hands in Socket.IO,
//   Postgres and one Bun worker thread per world;
// - a game played offline in the browser hands in the in-memory transport,
//   storage and in-process worlds of `local/`.

import type { ILogger } from "@lorahworld/common/ILogger";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import { resolveTestWorld } from "@lorahworld/common/TestWorlds";
import { TUTORIAL_WORLD_ID } from "@lorahworld/common/Tutorial";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import AdminPlayerCommandController from "@/admin/AdminPlayerCommandController";
import WorldBuildingController from "@/admin/WorldBuildingController";
import WorldPvpController from "@/admin/WorldPvpController";
import WorldCreationController from "@/admin/WorldCreationController";
import WorldDeletionController from "@/admin/WorldDeletionController";
import WorldDungeonPortalsController from "@/admin/WorldDungeonPortalsController";
import WorldInventoryOnDeathController from "@/admin/WorldInventoryOnDeathController";
import WorldMobSpawningController from "@/admin/WorldMobSpawningController";
import WorldTimeController from "@/admin/WorldTimeController";
import WorldWeatherController from "@/admin/WorldWeatherController";
import DungeonController from "@/dungeons/DungeonController";
import ServerPerfMonitor from "@/perf/ServerPerfMonitor";
import setupConnectionHandlers from "@/setup-connection-handlers";
import { ServerPlayerListBroadcaster } from "@/socket-handlers/server-info/ServerPlayerListBroadcaster";
import { PartyController } from "@/parties/PartyController";
import type { IGameServerStorage } from "@/storage/IGameServerStorage";
import type { IGameServer } from "@/transport/GameServerTransport";
import tutorialWorldRowOpts from "@/tutorial/tutorial-world-row";
import type { IPerfReportingConfig } from "@/utils/perf-config";
import WorldManager, {
  DEFAULT_WORLD_IDLE_SHUTDOWN_MS,
  type IWorldManagerShutdownSummary,
} from "@/world/WorldManager";
import {
  DEFAULT_PLAYER_AUTOSAVE_INTERVAL_MS,
  startPlayerAutosaveTimer,
} from "@/world/player-autosave-timer";
import WorldSwapController from "@/world/WorldSwapController";
import type { IWorldRuntime } from "@/world/world-runtime";

export interface ICreateGameServerOpts {
  /** The sockets players connect on; whoever hosts it authenticates them. */
  server: IGameServer;
  /** The server's config, as its worlds run with it. */
  config: LorahworldServerConfig;
  /**
   * The config announced to clients (the `serverConfig` event), for a host
   * that keeps more in `config` than may leave it. Unset: `config`.
   */
  publicConfig?: LorahworldServerConfig;
  storage: IGameServerStorage;
  runtime: IWorldRuntime;
  logger: ILogger;
  /** Whether characters new to the server start in the tutorial world. */
  tutorial: boolean;
  /** uids made admins as the server boots (the stored admins stay authoritative). */
  adminUids?: readonly string[];
  /** Grace period after a world's last player leaves before it is torn down. */
  idleShutdownMs?: number;
  /**
   * How often every running world saves its players' state (only those
   * whose state changed), so a crash loses at most this much; 0 turns the
   * autosave off. Unset: {@link DEFAULT_PLAYER_AUTOSAVE_INTERVAL_MS}.
   */
  autosaveIntervalMs?: number;
  /** How the server reports on its own performance. */
  perf: IPerfReportingConfig;
}

/** What players are told as the server shuts down, unless the host says otherwise. */
export const DEFAULT_SHUTDOWN_ANNOUNCEMENT =
  "The server is shutting down. Your progress is being saved." as const satisfies string;

export interface IGameServerShutdownOpts {
  /**
   * What every connected player is told first: the `serverShuttingDown`
   * notice (clients show their server shutdown screen), and this as a
   * `serverMessage` in the chat, for clients from before that screen.
   * Unset: {@link DEFAULT_SHUTDOWN_ANNOUNCEMENT}; null: nothing at all.
   */
  announcement?: string | null;
}

export interface IGameServerInstance {
  worlds: WorldManager;
  /** The default world as it is stored (a stored world keeps its own settings). */
  defaultWorld: WorldDefinition;
  perf: ServerPerfMonitor;
  /**
   * Shut the game down gracefully: tell everyone connected (the
   * `serverShuttingDown` notice and a chat line), stop the
   * autosave and the perf windows, refuse new joins, and stop every world —
   * saving each player still in one and flushing its queued writes.
   * Resolves once all of it has settled; the host then disconnects the
   * sockets and closes its storage. Calling it again answers the first
   * call's promise.
   */
  shutdown(opts?: IGameServerShutdownOpts): Promise<IWorldManagerShutdownSummary>;
}

/** The storage's world a new server ensures exists, from the config's defaults. */
function defaultWorldOpts(config: LorahworldServerConfig, name: string) {
  return {
    id: config.default_world_id,
    name,
    terrain_generator: config.default_terrain_generator,
    mob_spawning: config.default_mob_spawning,
    mob_despawning: config.default_mob_despawning,
    movement_friction: {
      ground_friction: config.default_ground_friction,
      air_friction: config.default_air_friction,
    },
    atmosphere: config.default_atmosphere,
    inventory_on_death: config.default_inventory_on_death,
    dungeon_portals: config.default_dungeon_portals,
    building: config.default_building,
    pvp: config.default_pvp,
  };
}

/**
 * Prepare the storage (default world, tutorial world, seeded admins), build
 * the server and start answering the sockets that connect. Resolves once the
 * server is ready for its first player; world workers start on demand.
 */
export async function createGameServer(
  opts: ICreateGameServerOpts,
): Promise<IGameServerInstance> {
  const { server, config, storage, runtime, logger } = opts;

  // Ensure the default world exists so sockets that do not request a
  // specific world (i.e. the unmodified client) always have a world to land
  // in. A default world id naming one of the hardcoded test worlds serves
  // that fixture (the host's config already resolved its generator) — how
  // e2e harnesses boot a server with a known, deterministic scene.
  logger.verbose(`Attempting to ensure default world '${config.default_world_id}' exists...`);
  const defaultTestWorld = resolveTestWorld(config.default_world_id);
  if (defaultTestWorld) {
    logger.log(
      `Default world '${defaultTestWorld.world_id}' is the hardcoded test world '${defaultTestWorld.display_name}' (terrain generator '${defaultTestWorld.terrain_generator.id}').`,
    );
  }
  const defaultWorld: WorldDefinition = await storage.worlds.ensureExists(
    defaultWorldOpts(config, defaultTestWorld?.display_name ?? config.default_world_id),
  );
  if (defaultWorld.terrain_generator !== config.default_terrain_generator) {
    logger.log(
      `World '${defaultWorld.id}' already uses terrain generator '${defaultWorld.terrain_generator}'; ignoring configured '${config.default_terrain_generator}'.`,
    );
  }

  // The tutorial world every new character starts in: stored with its own
  // fixed settings while the tutorial is enabled. Disabled, new characters
  // skip it (a stored one is left be, but nobody is ever sent into it).
  if (opts.tutorial) {
    const tutorialWorld: WorldDefinition = await storage.worlds.ensureExists(
      tutorialWorldRowOpts(),
    );
    logger.log(
      `Tutorial enabled: new characters start in world '${tutorialWorld.id}' (${tutorialWorld.name}).`,
    );
  } else {
    logger.log("Tutorial disabled: new characters start in the default world.");
  }

  // The stored admins stay authoritative afterwards, so this only ever
  // bootstraps.
  for (const admin_uid of opts.adminUids ?? []) {
    await storage.admins.ensureExists({
      uid: admin_uid,
      note: "Seeded as the server booted.",
    });
    logger.log(`Ensured user '${admin_uid}' is an admin.`);
  }

  // Performance reporting (see the server-performance skill): the host
  // thread profiles itself, every world profiles its game loop and reports
  // once a window; the admin /perf command reads the lot. (The counters
  // close over worldManager below; they are only read once a window closes.)
  const perfMonitor = new ServerPerfMonitor({
    settings: opts.perf,
    logger,
    countSockets: (): number => server.of("/").sockets.size,
    countPendingWrites: (): number => worldManager.pendingWrites,
  });
  perfMonitor.start();

  const worldManager: WorldManager = new WorldManager({
    server,
    config,
    defaultWorldId: defaultWorld.id,
    // New characters go through the tutorial first (while it is enabled);
    // nobody is ever sent back into it
    tutorial: { world_id: TUTORIAL_WORLD_ID, enabled: opts.tutorial },
    runtime,
    characters: storage.characters,
    characterStates: storage.characterStates,
    logger,
    idleShutdownMs: opts.idleShutdownMs ?? DEFAULT_WORLD_IDLE_SHUTDOWN_MS,
    // Players standing in a portal block are moved to its destination world.
    // (Closure over the controller declared below; contacts can only arrive
    // once a world is running, well after setup completes.)
    onPortalContact: (contact): void => {
      worldSwapController.onPortalContact(contact);
    },
    // Rifts closing make their dungeons unreachable; a dungeon world done
    // with (cleared, or its rift gone) is dropped once everyone has left.
    onDungeonPortals: (_world_id, _opened, closed): void => {
      dungeonController.onDungeonPortalsClosed(closed);
    },
    onWorldClosed: (summary): void => {
      dungeonController.onWorldClosed(summary);
    },
    // Who plays where changed: everyone's player list is sent again, and
    // the parties' views catch up with their members (closures over the
    // broadcaster and the parties declared below, like the portals')
    onPlayersChanged: (): void => {
      playerList.schedule();
      parties.onPlayersChanged();
    },
    // Each world a player joins hears which party they are in
    getPlayerPartyId: (uid: string): string | null => parties.getPartyId(uid),
    perf: opts.perf,
    onPerfReport: (report): void => perfMonitor.onWorldReport(report),
  });

  // Every client's list of who is online and where, sent again whenever
  // that changes (connections and disconnections tell it too)
  const playerList = new ServerPlayerListBroadcaster({
    server,
    worlds: worldManager,
    admins: storage.admins,
    logger,
  });

  // Parties: kept here on the main thread, since they span worlds (see
  // parties/PartyController.ts)
  const parties = new PartyController({
    server,
    worlds: worldManager,
    logger,
  });

  // Dungeons: created on the first step through a rift, dropped once
  // nobody can (or needs to) go back. Rifts never outlive a restart, so the
  // dungeons left over from the last run are dropped now.
  const dungeonController = new DungeonController({
    worlds: worldManager,
    getWorld: (world_id) => storage.worlds.get(world_id),
    createDungeonWorld: (dungeonOpts) => storage.dungeons.create(dungeonOpts),
    getWorldDungeon: (world_id) => storage.dungeons.get(world_id),
    listWorldDungeons: () => storage.dungeons.list(),
    deleteWorldRow: (world_id) => storage.worlds.delete(world_id),
    logger,
  });
  const purgedDungeons: number = await dungeonController.purgeDungeonsAtBoot();
  if (purgedDungeons > 0) {
    logger.log(`Dropped ${purgedDungeons} dungeon world(s) left over from the last run.`);
  }

  // Privileged commands (setTime, deleteWorld) are gated on the admins, and
  // applied to both the storage and any world that is currently loaded.
  const worldTimeController = new WorldTimeController({
    persist: (overrideOpts) => storage.worlds.setTimeOverride(overrideOpts),
    worlds: worldManager,
    config,
    logger,
  });
  // Weather is live state: the controller only talks to loaded worlds.
  const worldWeatherController = new WorldWeatherController({
    worlds: worldManager,
    logger,
  });
  // The world settings below are stored and also apply live: each
  // controller stores the setting, then pushes it into any running world.
  const worldMobSpawningController = new WorldMobSpawningController({
    persist: (mobSpawningOpts) => storage.worlds.setMobSpawning(mobSpawningOpts),
    worlds: worldManager,
    logger,
  });
  const worldInventoryOnDeathController = new WorldInventoryOnDeathController({
    persist: (inventoryOnDeathOpts) =>
      storage.worlds.setInventoryOnDeath(inventoryOnDeathOpts),
    worlds: worldManager,
    logger,
  });
  const worldBuildingController = new WorldBuildingController({
    persist: (buildingOpts) => storage.worlds.setBuilding(buildingOpts),
    worlds: worldManager,
    logger,
  });
  const worldPvpController = new WorldPvpController({
    persist: (pvpOpts) => storage.worlds.setPvp(pvpOpts),
    worlds: worldManager,
    logger,
  });
  const worldDungeonPortalsController = new WorldDungeonPortalsController({
    persist: (dungeonPortalsOpts) => storage.worlds.setDungeonPortals(dungeonPortalsOpts),
    worlds: worldManager,
    logger,
  });
  // New worlds from the admin worlds page: only the world is stored; it
  // boots from that on the first join.
  const worldCreationController = new WorldCreationController({
    worlds: worldManager,
    insertWorld: (world) => storage.worlds.create(world),
    logger,
  });
  const worldDeletionController = new WorldDeletionController({
    worlds: worldManager,
    deleteWorldRow: (world_id) => storage.worlds.delete(world_id),
    recreateWorld: (recreateOpts) => storage.worlds.ensureExists(recreateOpts),
    ...(opts.tutorial ? { tutorial_world: tutorialWorldRowOpts() } : {}),
    config,
    logger,
  });
  // Moves players between worlds: the admin swapWorld command, and portal
  // block contacts reported by the worlds.
  const worldSwapController = new WorldSwapController({
    worlds: worldManager,
    getWorld: (world_id) => storage.worlds.get(world_id),
    logger,
    dungeons: dungeonController,
  });
  // The admin per-player chat commands (/heal, /item): resolved to a player
  // here, applied by that player's world.
  const adminPlayerCommandController = new AdminPlayerCommandController({
    worlds: worldManager,
    admins: storage.admins,
    logger,
  });

  // The periodic autosave (see world/player-autosave-timer.ts): players'
  // state is saved as they leave and as the server stops, and every
  // interval in between so a crash cannot take more than that.
  const autosaveIntervalMs: number =
    opts.autosaveIntervalMs ?? DEFAULT_PLAYER_AUTOSAVE_INTERVAL_MS;
  const autosaveTimer = startPlayerAutosaveTimer({
    intervalMs: autosaveIntervalMs,
    autosave: (): number => worldManager.autosaveNow(),
  });
  logger.log(
    autosaveTimer.enabled
      ? `Autosaving players' state every ${Math.round(autosaveIntervalMs / 1000)}s.`
      : "Autosave disabled: players' state is saved as they leave and as the server stops.",
  );

  let shuttingDown: Promise<IWorldManagerShutdownSummary> | null = null;
  const shutdown = (
    shutdownOpts: IGameServerShutdownOpts = {},
  ): Promise<IWorldManagerShutdownSummary> => {
    if (shuttingDown) {
      return shuttingDown;
    }
    const announcement: string | null =
      shutdownOpts.announcement === undefined
        ? DEFAULT_SHUTDOWN_ANNOUNCEMENT
        : shutdownOpts.announcement;
    shuttingDown = (async (): Promise<IWorldManagerShutdownSummary> => {
      if (announcement) {
        const server_timestamp: number = Date.now();
        server.emit("serverMessage", {
          type: "serverMessage",
          server_timestamp,
          message: announcement,
        });
        server.emit("serverShuttingDown", { type: "serverShuttingDown", server_timestamp });
      }
      autosaveTimer.stop();
      perfMonitor.stop();
      playerList.dispose();
      parties.dispose();
      const summary: IWorldManagerShutdownSummary = await worldManager.shutdown();
      logger.log(
        `Game server stopped: closed ${summary.worlds} world(s), saving ${summary.players} player(s) still in them.`,
      );
      return summary;
    })();
    return shuttingDown;
  };

  setupConnectionHandlers({
    server,
    worlds: worldManager,
    characters: storage.characters,
    admins: storage.admins,
    worldTime: worldTimeController,
    worldWeather: worldWeatherController,
    worldMobSpawning: worldMobSpawningController,
    worldInventoryOnDeath: worldInventoryOnDeathController,
    worldBuilding: worldBuildingController,
    worldPvp: worldPvpController,
    worldDungeonPortals: worldDungeonPortalsController,
    worldCreation: worldCreationController,
    worldDeletion: worldDeletionController,
    worldSwap: worldSwapController,
    adminPlayerCommands: adminPlayerCommandController,
    listWorlds: () => storage.worlds.list(),
    listWorldDungeons: () => storage.dungeons.list(),
    perf: perfMonitor,
    playerList,
    parties,
    config: opts.publicConfig ?? config,
  });

  return { worlds: worldManager, defaultWorld, perf: perfMonitor, shutdown };
}

export default createGameServer;
