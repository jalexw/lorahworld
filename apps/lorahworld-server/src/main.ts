
import { Server as BunSocketIoEngine } from "@socket.io/bun-engine";
import {
  ServerConfigLoader,
  toPublicServerConfig,
  type LorahworldServerRuntimeConfig,
} from "@/utils/config";
import LorahworldServer from "@/lorahworld-server";
import LOGGER from "@/utils/logger";
import type { ApiServerId, SchemaVaultsAppEnvironment } from "@schemavaults/auth-server-sdk";
import { RouteGuardFactory } from "@schemavaults/auth-server-sdk/route_guards";
import { resourceUrlAudiences } from "@schemavaults/auth-server-sdk/oauth-protected-resource";
import DBH from "@/db";
import setupAuthMiddleware from "@/setup-auth-middleware";
import setupInsecureDevAuthMiddleware from "@/setup-insecure-dev-auth-middleware";
import setupGameServerPasswordMiddleware from "@/setup-game-server-password-middleware";
import migrateToLatest from "@/db/migrate-to-latest";
import ensureWorldExists from "@/db/queries/worlds/ensureWorldExists";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import { resolveTestWorld } from "@lorahworld/common/TestWorlds";
import { TUTORIAL_WORLD_ID } from "@lorahworld/common/Tutorial";
import tutorialWorldRowOpts from "@/tutorial/tutorial-world-row";
import { createWorldRuntime } from "@/world/world-runtime";
import WorldManager, {
  DEFAULT_WORLD_IDLE_SHUTDOWN_MS,
} from "@/world/WorldManager";
import DbCharacterStore from "@/characters/DbCharacterStore";
import DbCharacterStateStore from "@/characters/DbCharacterStateStore";
import DbAdminStore from "@/admin/DbAdminStore";
import AdminPlayerCommandController from "@/admin/AdminPlayerCommandController";
import WorldTimeController from "@/admin/WorldTimeController";
import WorldWeatherController from "@/admin/WorldWeatherController";
import WorldMobSpawningController from "@/admin/WorldMobSpawningController";
import WorldInventoryOnDeathController from "@/admin/WorldInventoryOnDeathController";
import WorldBuildingController from "@/admin/WorldBuildingController";
import WorldCreationController from "@/admin/WorldCreationController";
import WorldDeletionController from "@/admin/WorldDeletionController";
import WorldSwapController from "@/world/WorldSwapController";
import ensureAdminExists from "@/db/queries/admins/ensureAdminExists";
import setWorldTimeOverride from "@/db/queries/worlds/setWorldTimeOverride";
import setWorldMobSpawning from "@/db/queries/worlds/setWorldMobSpawning";
import setWorldInventoryOnDeath from "@/db/queries/worlds/setWorldInventoryOnDeath";
import setWorldBuilding from "@/db/queries/worlds/setWorldBuilding";
import listWorlds from "@/db/queries/worlds/listWorlds";
import createWorld from "@/db/queries/worlds/createWorld";
import deleteWorld from "@/db/queries/worlds/deleteWorld";
import getWorld from "@/db/queries/worlds/getWorld";
import setWorldDungeonPortals from "@/db/queries/worlds/setWorldDungeonPortals";
import createDungeonWorld from "@/db/queries/world-dungeons/createDungeonWorld";
import getWorldDungeon from "@/db/queries/world-dungeons/getWorldDungeon";
import listWorldDungeons from "@/db/queries/world-dungeons/listWorldDungeons";
import WorldDungeonPortalsController from "@/admin/WorldDungeonPortalsController";
import DungeonController from "@/dungeons/DungeonController";
import setupConnectionHandlers from "@/setup-connection-handlers";
import ServerPerfMonitor from "@/perf/ServerPerfMonitor";
import {
  GAME_SERVER_API_SERVER_ID_ROUTE,
  GAME_SERVER_HEALTHCHECK_ROUTE,
} from "@lorahworld/common/GameServerHttpRoutes";
import DefaultGameClientUrl from "./utils/DefaultGameClientUrl";
import {
  createOAuthProtectedResourceRequestHandler,
  isOAuthProtectedResourceMetadataPath,
} from "@/oauth-protected-resource-route";

function parseIdleShutdownMs(): number {
  const raw = process.env.WORLD_IDLE_SHUTDOWN_MS;
  if (!raw) {
    return DEFAULT_WORLD_IDLE_SHUTDOWN_MS;
  }
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed) || parsed < 0) {
    LOGGER.warn(
      `Invalid WORLD_IDLE_SHUTDOWN_MS '${raw}'; using default ${DEFAULT_WORLD_IDLE_SHUTDOWN_MS}ms.`,
    );
    return DEFAULT_WORLD_IDLE_SHUTDOWN_MS;
  }
  return parsed;
}

export default async function main(): Promise<void> {
  const START_SERVER_SETUP_TIME: number = Date.now();

  LOGGER.verbose("Attempting to load Lorahworld server configuration...");

  const config: LorahworldServerRuntimeConfig = ServerConfigLoader.load();

  const debug: boolean = config.debug;
  const environment: SchemaVaultsAppEnvironment = config.environment;
  const game_server_port: number = config.game_server_port;
  const api_server_id: ApiServerId = config.api_server_id;

  LOGGER.verbose("Attempting to initialize database handle...");

  // The handle must stay alive for the lifetime of the process: world workers
  // keep persisting freshly generated terrain chunks (via the main thread) long
  // after main() returns, so this is intentionally not `await using`.
  const dbh = new DBH({ environment });

  LOGGER.verbose("Attempting to ensure latest database migrations have been applied...");

  await migrateToLatest(dbh.db);

  // Ensure the default world row exists so sockets that do not request a
  // specific world (i.e. the unmodified client) always have a world to land in.
  LOGGER.verbose(`Attempting to ensure default world '${config.default_world_id}' exists...`);

  // A default world id naming one of the hardcoded test worlds serves that
  // fixture (the config loader already resolved its generator) — how e2e
  // harnesses boot a server with a known, deterministic scene.
  const defaultTestWorld = resolveTestWorld(config.default_world_id);
  if (defaultTestWorld) {
    LOGGER.log(
      `Default world '${defaultTestWorld.world_id}' is the hardcoded test world '${defaultTestWorld.display_name}' (terrain generator '${defaultTestWorld.terrain_generator.id}').`,
    );
  }
  const defaultWorld: WorldDefinition = await ensureWorldExists(dbh.db, {
    id: config.default_world_id,
    name: defaultTestWorld?.display_name ?? config.default_world_id,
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
  });
  if (defaultWorld.terrain_generator !== config.default_terrain_generator) {
    LOGGER.log(
      `World '${defaultWorld.id}' already uses terrain generator '${defaultWorld.terrain_generator}'; ignoring configured '${config.default_terrain_generator}'.`,
    );
  }

  // The tutorial world every new character starts in (TUTORIAL_WORLD): its
  // row is ensured with its own fixed settings while the tutorial is
  // enabled. Disabled, new characters skip it (an existing row is left be,
  // but nobody is ever sent into it).
  const tutorialEnabled: boolean = config.tutorial_world === "enabled";
  if (tutorialEnabled) {
    const tutorialWorld: WorldDefinition = await ensureWorldExists(dbh.db, tutorialWorldRowOpts());
    LOGGER.log(
      `Tutorial enabled: new characters start in world '${tutorialWorld.id}' (${tutorialWorld.name}).`,
    );
  } else {
    LOGGER.log("Tutorial disabled: new characters start in the default world.");
  }

  // Grant admin rights to the uids configured in the environment. The admins
  // table stays authoritative afterwards, so this only ever bootstraps.
  for (const admin_uid of config.admin_uids) {
    await ensureAdminExists(dbh.db, {
      uid: admin_uid,
      note: "Seeded from the ADMIN_UIDS environment variable.",
    });
    LOGGER.log(`Ensured user '${admin_uid}' is an admin.`);
  }

  LOGGER.verbose(`Attempting to setup Lorahworld server on port '${game_server_port satisfies number}'...`);

  const server = LorahworldServer.setupServer();

  if (debug) {
    LOGGER.verbose("Attempting to connect Lorahworld server to Socket.IO Bun Engine...");
  }

  // Tokens are normally scoped to the API server id; an OAuth client that
  // found this server through its protected resource metadata (below)
  // requests them for the resource URL instead, so accept that audience too.
  const route_guard_factory = new RouteGuardFactory({
    environment,
    accepted_audiences: config.resource_url
      ? resourceUrlAudiences(config.resource_url)
      : undefined,
  })

  // Authentication happens in the Socket.IO `server.use` middleware below: the
  // access token rides the handshake `auth` payload, which is invisible at this
  // engine layer, so `allowRequest` only handles transport concerns (CORS is
  // configured above). The middleware refuses unauthenticated sockets before
  // any `connection` handler runs.
  const engine = new BunSocketIoEngine({
    path: "/lorahworld.socket/",
    // A socket that leaves the heartbeat unanswered this long is dropped
    // (see utils/socket-heartbeat-config.ts)
    pingTimeout: config.socket_ping_timeout_ms,
    cors: {
      origin: "*",
    },
  });

  server.bind(engine);

  // Optional shared-password gate in front of authentication: when
  // GAME_SERVER_PASSWORD is set, a socket that does not present it is refused
  // before its access token is ever looked at. Registered first so it runs
  // before the auth middleware below.
  setupGameServerPasswordMiddleware({
    server,
    game_server_password: config.game_server_password,
  });

  // Authenticate every socket and bind its authenticated uid to socket.data.
  // In insecure dev mode (opt-in, development-only) the socket self-declares
  // its uid in the handshake instead of presenting an access token.
  if (config.dangerously_allow_insecure_uid_auth) {
    setupInsecureDevAuthMiddleware({ server, environment });
  } else {
    setupAuthMiddleware({ server, route_guard_factory, api_server_id });
  }

  LOGGER.verbose("Server engine ready. Setting up world manager...");

  // Each world runs its own game loop in its own worker thread; the manager
  // spawns a worker on the first join to a world and tears it down once empty.
  const runtime = createWorldRuntime({
    db: dbh.db,
    config,
    logger: LOGGER,
  });

  // Characters (per-user playable identities) live in Postgres; both the
  // connection handlers (CRUD) and the world manager (join resolution) share
  // the same store.
  const characterStore = new DbCharacterStore(dbh.db);
  // What each character carries between visits (inventory, stats, vitals,
  // location): loaded on join here, written by the world persistence queue
  // as players leave (see world-runtime.ts).
  const characterStateStore = new DbCharacterStateStore(dbh.db);

  // Performance reporting (see the server-performance skill): the main
  // thread profiles itself, every world worker profiles its game loop and
  // reports once a window; the admin /perf command reads the lot. (The
  // counters close over worldManager below; they are only read once a
  // window closes.)
  const perfMonitor = new ServerPerfMonitor({
    settings: config.perf,
    logger: LOGGER,
    countSockets: (): number => server.sockets.sockets.size,
    countPendingWrites: (): number => worldManager.pendingWrites,
  });
  perfMonitor.start();

  const worldManager = new WorldManager({
    server,
    config,
    defaultWorldId: defaultWorld.id,
    // New characters go through the tutorial first (while it is enabled);
    // nobody is ever sent back into it
    tutorial: { world_id: TUTORIAL_WORLD_ID, enabled: tutorialEnabled },
    runtime,
    characters: characterStore,
    characterStates: characterStateStore,
    logger: LOGGER,
    idleShutdownMs: parseIdleShutdownMs(),
    // Players standing in a portal block are moved to its destination world.
    // (Closure over the controller declared below; contacts can only arrive
    // once a world worker is running, well after setup completes.)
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
    perf: config.perf,
    onPerfReport: (report): void => perfMonitor.onWorldReport(report),
  });

  // Dungeons: created on the first step through a rift, dropped once
  // nobody can (or needs to) go back. Rifts never outlive a restart, so the
  // dungeons left over from the last run are dropped now.
  const dungeonController = new DungeonController({
    worlds: worldManager,
    getWorld: (world_id) => getWorld(dbh.db, world_id),
    createDungeonWorld: (dungeonOpts) => createDungeonWorld(dbh.db, dungeonOpts),
    getWorldDungeon: (world_id) => getWorldDungeon(dbh.db, world_id),
    listWorldDungeons: () => listWorldDungeons(dbh.db),
    deleteWorldRow: (world_id) => deleteWorld(dbh.db, world_id),
    logger: LOGGER,
  });
  const purgedDungeons: number = await dungeonController.purgeDungeonsAtBoot();
  if (purgedDungeons > 0) {
    LOGGER.log(`Dropped ${purgedDungeons} dungeon world(s) left over from the last run.`);
  }

  // Privileged commands (setTime, deleteWorld) are gated on the admins table,
  // and applied to both the database and any world that is currently loaded.
  const adminStore = new DbAdminStore(dbh.db);
  const worldTimeController = new WorldTimeController({
    persist: (overrideOpts) => setWorldTimeOverride(dbh.db, overrideOpts),
    worlds: worldManager,
    config,
    logger: LOGGER,
  });
  // Weather is live state: the controller only talks to loaded workers.
  const worldWeatherController = new WorldWeatherController({
    worlds: worldManager,
    logger: LOGGER,
  });
  // Mob spawning is a persisted world setting that also applies live: the
  // controller writes the row, then pushes it into any running worker.
  const worldMobSpawningController = new WorldMobSpawningController({
    persist: (mobSpawningOpts) => setWorldMobSpawning(dbh.db, mobSpawningOpts),
    worlds: worldManager,
    logger: LOGGER,
  });
  // What a killed player's inventory does is a persisted world rule that
  // also applies live: the controller writes the row, then pushes it into
  // any running worker, where it decides the next death.
  const worldInventoryOnDeathController = new WorldInventoryOnDeathController({
    persist: (inventoryOnDeathOpts) =>
      setWorldInventoryOnDeath(dbh.db, inventoryOnDeathOpts),
    worlds: worldManager,
    logger: LOGGER,
  });
  // Whether players may build is a persisted world setting that also
  // applies live: the controller writes the row, then pushes it into any
  // running worker, where it decides the next block edit.
  const worldBuildingController = new WorldBuildingController({
    persist: (buildingOpts) => setWorldBuilding(dbh.db, buildingOpts),
    worlds: worldManager,
    logger: LOGGER,
  });
  // Whether rifts to dungeons open is a persisted world setting that also
  // applies live: the controller writes the row, then pushes it into any
  // running worker (disabling closes its open rifts).
  const worldDungeonPortalsController = new WorldDungeonPortalsController({
    persist: (dungeonPortalsOpts) => setWorldDungeonPortals(dbh.db, dungeonPortalsOpts),
    worlds: worldManager,
    logger: LOGGER,
  });
  // New worlds from the admin worlds page: only the row is stored; a worker
  // boots the world from it on the first join.
  const worldCreationController = new WorldCreationController({
    worlds: worldManager,
    insertWorld: (world) => createWorld(dbh.db, world),
    logger: LOGGER,
  });
  const worldDeletionController = new WorldDeletionController({
    worlds: worldManager,
    deleteWorldRow: (world_id) => deleteWorld(dbh.db, world_id),
    recreateWorld: (recreateOpts) => ensureWorldExists(dbh.db, recreateOpts),
    ...(tutorialEnabled ? { tutorial_world: tutorialWorldRowOpts() } : {}),
    config,
    logger: LOGGER,
  });
  // Moves players between worlds: the admin swapWorld command, and portal
  // block contacts reported by the world workers.
  const worldSwapController = new WorldSwapController({
    worlds: worldManager,
    getWorld: (world_id) => getWorld(dbh.db, world_id),
    logger: LOGGER,
    dungeons: dungeonController,
  });
  // The admin per-player chat commands (/heal, /item): resolved to a player
  // here, applied by that player's world worker.
  const adminPlayerCommandController = new AdminPlayerCommandController({
    worlds: worldManager,
    admins: adminStore,
    logger: LOGGER,
  });

  // Hand the connection handlers the wire-safe public config (server-only
  // flags stripped) so they can answer queryServerConfig.
  setupConnectionHandlers({
    server,
    worlds: worldManager,
    characters: characterStore,
    admins: adminStore,
    worldTime: worldTimeController,
    worldWeather: worldWeatherController,
    worldMobSpawning: worldMobSpawningController,
    worldInventoryOnDeath: worldInventoryOnDeathController,
    worldBuilding: worldBuildingController,
    worldDungeonPortals: worldDungeonPortalsController,
    worldCreation: worldCreationController,
    worldDeletion: worldDeletionController,
    worldSwap: worldSwapController,
    adminPlayerCommands: adminPlayerCommandController,
    listWorlds: () => listWorlds(dbh.db),
    listWorldDungeons: () => listWorldDungeons(dbh.db),
    perf: perfMonitor,
    config: toPublicServerConfig(config),
  });

  const SETUP_DURATION_MS: number = Date.now() - START_SERVER_SETUP_TIME;
  LOGGER.verbose(
    `World manager ready after spending ${SETUP_DURATION_MS}ms on setup; world workers spawn on demand.`,
  );

  const handler = engine.handler();

  // RFC 9728 protected resource metadata (public, CORS-enabled and cached by
  // the SDK route itself); a 404 unless SCHEMAVAULTS_RESOURCE_URL is set.
  const handleOAuthProtectedResourceRequest = createOAuthProtectedResourceRequestHandler({
    resource_url: config.resource_url,
    environment,
  });

  // CORS headers for the unauthenticated public endpoints (discovery and
  // healthcheck): the client (a different origin) fetches them before
  // connecting.
  const publicEndpointCorsHeaders: Record<string, string> = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "*",
  };

  Bun.serve({
    ...handler,
    fetch(req, httpServer): Response | Promise<Response> {
      const url = new URL(req.url);
      if (req.method === 'GET' && (url.pathname === "/" || url.pathname === "")) {
        // Redirect to the game client for connecting to this server
        return Response.redirect(
          DefaultGameClientUrl() satisfies string,
          303
        );
      }
      if (url.pathname === GAME_SERVER_API_SERVER_ID_ROUTE) {
        if (req.method === "OPTIONS") {
          return new Response(null, { status: 204, headers: publicEndpointCorsHeaders });
        }
        return Response.json({ api_server_id }, { headers: publicEndpointCorsHeaders });
      }
      // Healthcheck: reachable only once setup (migrations, default world,
      // world manager) has completed, so a 200 means "ready", not just "up".
      if (url.pathname === GAME_SERVER_HEALTHCHECK_ROUTE) {
        if (req.method === "OPTIONS") {
          return new Response(null, { status: 204, headers: publicEndpointCorsHeaders });
        }
        return Response.json({ status: "ok" }, { headers: publicEndpointCorsHeaders });
      }
      if (isOAuthProtectedResourceMetadataPath(url.pathname)) {
        return handleOAuthProtectedResourceRequest(req);
      }
      return handler.fetch(req, httpServer);
    },
    port: game_server_port,
  })
}
