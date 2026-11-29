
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
import setupClientVersionMiddleware from "@/setup-client-version-middleware";
import migrateToLatest from "@/db/migrate-to-latest";
import createDbGameServerStorage from "@/db/DbGameServerStorage";
import { createWorldRuntime } from "@/world/world-runtime";
import {
  createGameServer,
  type IGameServerInstance,
} from "@lorahworld/game-server/create-game-server";
import { setGameServerLogger } from "@lorahworld/game-server/utils/logger";
import { DEFAULT_WORLD_IDLE_SHUTDOWN_MS } from "@lorahworld/game-server/world/WorldManager";
import {
  GAME_SERVER_API_SERVER_ID_ROUTE,
  GAME_SERVER_HEALTHCHECK_ROUTE,
} from "@lorahworld/common/GameServerHttpRoutes";
import DefaultGameClientUrl from "./utils/DefaultGameClientUrl";
import {
  createOAuthProtectedResourceRequestHandler,
  isOAuthProtectedResourceMetadataPath,
} from "@/oauth-protected-resource-route";
import createGracefulShutdown, { installShutdownSignalHandlers } from "@/graceful-shutdown";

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

  // The game server package logs to this server's log
  setGameServerLogger(LOGGER);

  const debug: boolean = config.debug;
  const environment: SchemaVaultsAppEnvironment = config.environment;
  const game_server_port: number = config.game_server_port;
  const api_server_id: ApiServerId = config.api_server_id;

  LOGGER.verbose("Attempting to initialize database handle...");

  // The handle must stay alive for the lifetime of the process: world workers
  // keep persisting freshly generated terrain chunks (via the main thread) long
  // after main() returns, so this is intentionally not `await using`.
  const dbh = new DBH({ environment });

  // Graceful shutdown (SIGTERM — every deploy's `docker compose down` — or
  // SIGINT; see graceful-shutdown.ts). Installed this early so a stop
  // during boot exits promptly too; the steps skip whatever has not been
  // set up yet.
  let gameServer: IGameServerInstance | null = null;
  let socketServer: LorahworldServer | null = null;
  let httpListener: ReturnType<typeof Bun.serve> | null = null;
  const shutdown = createGracefulShutdown({
    timeoutMs: config.shutdown_timeout_ms,
    logger: LOGGER,
    exit: (code: number): void => process.exit(code),
    run: async (): Promise<void> => {
      // New sockets are refused and the healthcheck fails from here on
      // (see the middleware and the route below). Tell the players, stop
      // every world — each saves the players still in it — and wait for
      // their writes to land.
      await gameServer?.shutdown();
      // Then let everyone go and stop answering
      socketServer?.disconnectSockets(true);
      await httpListener?.stop(true);
      // Nothing writes any more
      await dbh.destroy();
    },
  });
  installShutdownSignalHandlers(shutdown);

  LOGGER.verbose("Attempting to ensure latest database migrations have been applied...");

  await migrateToLatest(dbh.db);

  LOGGER.verbose(`Attempting to setup Lorahworld server on port '${game_server_port satisfies number}'...`);

  const server = LorahworldServer.setupServer();
  socketServer = server;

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

  // While the server shuts down, refuse new sockets before anything else
  // looks at them: its worlds are stopping and joins are refused anyway.
  server.use((_socket, next): void => {
    if (shutdown.isShuttingDown) {
      next(new Error("The server is shutting down. Try again once it is back."));
      return;
    }
    next();
  });

  // The client version gate, first of all: a client this server does not
  // accept (ACCEPTED_CLIENT_VERSIONS) is told so — and told which versions
  // it does accept — before its password or token is looked at. Unset, it
  // only logs each socket's version.
  setupClientVersionMiddleware({
    server,
    accepted_client_versions: config.accepted_client_versions,
  });

  // Optional shared-password gate in front of authentication: when
  // GAME_SERVER_PASSWORD is set, a socket that does not present it is refused
  // before its access token is ever looked at. Registered ahead of the auth
  // middleware below so it runs before it.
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

  LOGGER.verbose("Server engine ready. Setting up the game server...");

  // The game itself — the world manager, the admin and dungeon controllers,
  // the socket event handlers — is the `@lorahworld/game-server` package,
  // which also runs in the browser for offline play. This server is its
  // dedicated host: Socket.IO for sockets, Postgres for storage, and one Bun
  // worker thread per world (spawned on the first join to a world and torn
  // down once it is empty).
  gameServer = await createGameServer({
    server,
    config,
    // The wire-safe public config (server-only flags stripped), announced
    // to clients on queryServerConfig
    publicConfig: toPublicServerConfig(config),
    storage: createDbGameServerStorage(dbh.db),
    runtime: createWorldRuntime({
      db: dbh.db,
      config,
      logger: LOGGER,
    }),
    logger: LOGGER,
    // The tutorial world every new character starts in (TUTORIAL_WORLD)
    tutorial: config.tutorial_world === "enabled",
    // Grant admin rights to the uids configured in the environment
    // (ADMIN_UIDS); the admins table stays authoritative afterwards
    adminUids: config.admin_uids,
    idleShutdownMs: parseIdleShutdownMs(),
    // Players' state is saved as they leave a world and as the server
    // shuts down; every AUTOSAVE_INTERVAL_SECONDS in between, too, so a
    // crash loses no more than that
    autosaveIntervalMs: config.autosave_interval_ms,
    perf: config.perf,
  });

  const SETUP_DURATION_MS: number = Date.now() - START_SERVER_SETUP_TIME;
  LOGGER.verbose(
    `Game server ready after spending ${SETUP_DURATION_MS}ms on setup; world workers spawn on demand.`,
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

  httpListener = Bun.serve({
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
      // the game server) has completed, so a 200 means "ready", not just "up";
      // a 503 once a graceful shutdown has begun.
      if (url.pathname === GAME_SERVER_HEALTHCHECK_ROUTE) {
        if (req.method === "OPTIONS") {
          return new Response(null, { status: 204, headers: publicEndpointCorsHeaders });
        }
        if (shutdown.isShuttingDown) {
          return Response.json(
            { status: "shutting_down" },
            { status: 503, headers: publicEndpointCorsHeaders },
          );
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
