
import { Server as BunSocketIoEngine } from "@socket.io/bun-engine";
import {
  ServerConfigLoader,
  type LorahworldServerConfig,
} from "@/utils/config";
import LorahworldServer from "@/lorahworld-server";
import LOGGER from "@/utils/logger";
import type { Server as BunHttpServer } from "bun";
import type { ApiServerId, SchemaVaultsAppEnvironment } from "@schemavaults/auth-server-sdk";
import { RouteGuardFactory } from "@schemavaults/auth-server-sdk/route_guards";
import DBH from "@/db";
import allowWebsocketUpgradeRequest from "@/utils/allowWebsocketUpgradeRequest";
import migrateToLatest from "@/db/migrate-to-latest";
import ensureWorldExists from "@/db/queries/worlds/ensureWorldExists";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import { createWorldRuntime } from "@/world/world-runtime";
import WorldManager, {
  DEFAULT_WORLD_IDLE_SHUTDOWN_MS,
} from "@/world/WorldManager";
import setupConnectionHandlers from "@/setup-connection-handlers";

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

  const loadedConfig: LorahworldServerConfig = ServerConfigLoader.load();

  const debug: boolean = loadedConfig.debug;
  const environment: SchemaVaultsAppEnvironment = loadedConfig.environment;
  const game_server_port: number = loadedConfig.game_server_port;
  const api_server_id: ApiServerId = loadedConfig.api_server_id;

  LOGGER.verbose("Attempting to initialize database handle...");

  // The handle must stay alive for the lifetime of the process: world workers
  // keep persisting freshly generated terrain chunks (via the main thread) long
  // after main() returns, so this is intentionally not `await using`.
  const dbh = new DBH({ environment });

  LOGGER.verbose("Attempting to ensure latest database migrations have been applied...");

  await migrateToLatest(dbh.db);

  // Ensure the default world row exists so sockets that do not request a
  // specific world (i.e. the unmodified client) always have a world to land in.
  LOGGER.verbose(`Attempting to ensure default world '${loadedConfig.world_id}' exists...`);

  const defaultWorld: WorldDefinition = await ensureWorldExists(dbh.db, {
    id: loadedConfig.world_id,
    name: loadedConfig.world_id,
    terrain_generator: loadedConfig.terrain_generator,
  });
  if (defaultWorld.terrain_generator !== loadedConfig.terrain_generator) {
    LOGGER.log(
      `World '${defaultWorld.id}' already uses terrain generator '${defaultWorld.terrain_generator}'; ignoring configured '${loadedConfig.terrain_generator}'.`,
    );
  }

  LOGGER.verbose(`Attempting to setup Lorahworld server on port '${game_server_port satisfies number}'...`);

  const server = LorahworldServer.setupServer();

  if (debug) {
    LOGGER.verbose("Attempting to connect Lorahworld server to Socket.IO Bun Engine...");
  }

  const route_guard_factory = new RouteGuardFactory({
    environment,
  })

  const engine = new BunSocketIoEngine({
    path: "/lorahworld.socket/",
    cors: {
      origin: "*",
    },
    allowRequest: async (req: Request, server: BunHttpServer<unknown>): Promise<void> => await allowWebsocketUpgradeRequest({
      req,
      server,
      api_server_id,
      logger: LOGGER,
      route_guard_factory
    })
  });

  server.bind(engine);

  LOGGER.verbose("Server engine ready. Setting up world manager...");

  // Each world runs its own game loop in its own worker thread; the manager
  // spawns a worker on the first join to a world and tears it down once empty.
  const runtime = createWorldRuntime({
    db: dbh.db,
    baseConfig: loadedConfig,
    logger: LOGGER,
  });

  const worldManager = new WorldManager({
    server,
    baseConfig: loadedConfig,
    defaultWorldId: defaultWorld.id,
    runtime,
    logger: LOGGER,
    idleShutdownMs: parseIdleShutdownMs(),
  });

  setupConnectionHandlers(server, worldManager);

  const SETUP_DURATION_MS: number = Date.now() - START_SERVER_SETUP_TIME;
  LOGGER.verbose(
    `World manager ready after spending ${SETUP_DURATION_MS}ms on setup; world workers spawn on demand.`,
  );

  Bun.serve({
    ...engine.handler(),
    port: game_server_port,
  })
}
