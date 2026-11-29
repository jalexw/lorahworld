import {
  createLorahworldServerConfigSchema,
  type LorahworldServerConfig,
  IN_GAME_DAY_TICKS,
  DefaultChunkSize,
  DefaultChunkRenderDistance,
  DefaultClientMaxRenderDistance,
} from "@lorahworld/common/LorahworldServerConfig";
import {
  DEFAULT_TERRAIN_GENERATOR_ID,
  isKnownTerrainGeneratorId,
  listTerrainGeneratorIds,
} from "@lorahworld/common/ChunkTerrainGenerator";
import {
  DEFAULT_DUNGEON_PORTALS_SETTING,
  DEFAULT_BUILDING_SETTING,
  BUILDING_SETTINGS,
  isValidBuildingSetting,
  type BuildingSetting,
  DEFAULT_PVP_SETTING,
  PVP_SETTINGS,
  isValidPvpSetting,
  type PvpSetting,
  DEFAULT_INVENTORY_ON_DEATH_SETTING,
  DEFAULT_MOB_DESPAWNING_SETTING,
  DEFAULT_MOB_SPAWNING_SETTING,
  DEFAULT_WORLD_ID,
  DEFAULT_WORLD_MOVEMENT_FRICTION,
  DUNGEON_PORTALS_SETTINGS,
  INVENTORY_ON_DEATH_SETTINGS,
  isValidDungeonPortalsSetting,
  isValidInventoryOnDeathSetting,
  isValidMobDespawningSetting,
  isValidMobSpawningSetting,
  MAX_WORLD_ID_LENGTH,
  MOB_DESPAWNING_SETTINGS,
  MOB_SPAWNING_SETTINGS,
  type DungeonPortalsSetting,
  type InventoryOnDeathSetting,
  type MobDespawningSetting,
  type MobSpawningSetting,
  type WorldMovementFriction,
} from "@lorahworld/common/WorldDefinition";
import {
  isValidMovementFrictionCoefficient,
  MAX_MOVEMENT_FRICTION,
} from "@lorahworld/common/physics";
import { resolveTestWorld } from "@lorahworld/common/TestWorlds";
import {
  ATMOSPHERE_TYPE_IDS,
  DEFAULT_ATMOSPHERE_TYPE_ID,
  isValidAtmosphereTypeId,
  type AtmosphereTypeId,
} from "@lorahworld/common/Atmosphere";
import {
  DEFAULT_TUTORIAL_SETTING,
  TUTORIAL_SETTINGS,
  TUTORIAL_WORLD_ID,
  isValidTutorialSetting,
  type TutorialSetting,
} from "@lorahworld/common/Tutorial";
import { ApiServerId, getAppEnvironment, getSchemavaultsApiServerId, type SchemaVaultsAppEnvironment } from "@schemavaults/auth-server-sdk";
import { getSchemaVaultsResourceUrl } from "@schemavaults/auth-server-sdk/oauth-protected-resource";
import { z } from "zod";
import { parsePerfReportingConfig, type IPerfReportingConfig } from "@lorahworld/game-server/utils/perf-config";
import { parseSocketPingTimeoutMs } from "./socket-heartbeat-config";
import { parseAutosaveIntervalMs, parseShutdownTimeoutMs } from "./shutdown-config";
import { parseAcceptedClientVersions } from "./client-version-config";

const SERVER_NAME = "lorahworld-server" as const satisfies string;

export const serverConfigSchema = createLorahworldServerConfigSchema(z);

export type { LorahworldServerConfig };

/**
 * Server-local runtime config: the shared {@link LorahworldServerConfig} plus
 * flags that must never leave this server (the shared schema is strict and
 * doubles as a wire type, so the insecure-dev flag is deliberately not part of
 * it).
 */
export type LorahworldServerRuntimeConfig = LorahworldServerConfig & {
  /**
   * DEV ONLY: accept a self-declared uid from the socket handshake instead of
   * validating an access token. See {@link parseInsecureUidAuthFlag}.
   */
  dangerously_allow_insecure_uid_auth: boolean;
  /**
   * Optional shared password every socket must present in its handshake before
   * it is allowed to connect (on top of, not instead of, authentication).
   * `null` when unset — the server is then open to any authenticated player.
   *
   * This is a secret: it must never be included in the public config announced
   * to clients (see {@link toPublicServerConfig}).
   */
  game_server_password: string | null;
  /**
   * The versions of the Lorahworld client this server accepts, a semver
   * range over the version each client presents in its handshake:
   * `ACCEPTED_CLIENT_VERSIONS`, else the code's built-in minimum (see
   * ./client-version-config.ts). Server-only: a refused client is told the
   * range in its refusal.
   */
  accepted_client_versions: string;
  /**
   * uids granted admin rights on boot (`ADMIN_UIDS`). They are inserted into
   * the admins table, which stays the source of truth — removing a uid from
   * the environment does not revoke an already granted admin.
   *
   * Server-only: who the admins are is nobody else's business.
   */
  admin_uids: readonly string[];
  /** Performance reporting (`PERF_*` env vars, see ./perf-config.ts). Server-only. */
  perf: IPerfReportingConfig;
  /**
   * This server's RFC 8707 resource URL (`SCHEMAVAULTS_RESOURCE_URL`, e.g.
   * `https://game.example.com`), or `null` when unset. Published as the
   * `resource` of the `/.well-known/oauth-protected-resource` metadata, and
   * accepted as an access token audience next to the API server id (OAuth
   * clients that discover the server from that metadata request their
   * tokens for this URL). Unset, the metadata route answers 404.
   *
   * Not a secret, but server-only: clients learn it from the metadata
   * route, not the `serverConfig` event.
   */
  resource_url: string | null;
  /**
   * How long a game socket may leave the heartbeat unanswered before it is
   * dropped (`SOCKET_PING_TIMEOUT_MS`, default Socket.IO's 20 s; see
   * ./socket-heartbeat-config.ts). Server-only: clients learn it from the
   * Socket.IO handshake.
   */
  socket_ping_timeout_ms: number;
  /**
   * Whether characters entering the server for the first time start in the
   * tutorial world (`TUTORIAL_WORLD`, see {@link resolveTutorialSetting}).
   * Server-only: where a join lands is the server's business.
   */
  tutorial_world: TutorialSetting;
  /**
   * Milliseconds between autosaves of the players' state in every running
   * world (`AUTOSAVE_INTERVAL_SECONDS`, default 60 s; 0 = off — see
   * ./shutdown-config.ts). Server-only.
   */
  autosave_interval_ms: number;
  /**
   * How long a graceful shutdown may take before the process exits anyway
   * (`SHUTDOWN_TIMEOUT_SECONDS`, default 20 s; see ./shutdown-config.ts).
   * Server-only.
   */
  shutdown_timeout_ms: number;
};

const DEFAULT_SERVER_TICKRATE = 40 as const satisfies number;
const DEFAULT_MAX_PLAYERS = 8 as const satisfies number;

function parseDefaultWorldId(): string {
  const world_id = process.env.DEFAULT_WORLD_ID?.trim() || DEFAULT_WORLD_ID;
  if (world_id.length > MAX_WORLD_ID_LENGTH) {
    throw new TypeError(
      `Environment variable 'WORLD_ID' must not exceed ${MAX_WORLD_ID_LENGTH} characters!`,
    );
  }
  if (world_id === TUTORIAL_WORLD_ID) {
    throw new TypeError(
      `Environment variable 'DEFAULT_WORLD_ID' must not be '${TUTORIAL_WORLD_ID}': that world id is reserved for the tutorial world!`,
    );
  }
  return world_id;
}

/**
 * Resolve the TUTORIAL_WORLD setting from the environment. Pure so it can be
 * unit tested.
 *
 * Mirrors {@link resolveDefaultMobSpawning}: unset, a default world id
 * naming one of the hardcoded test worlds turns the tutorial off (an e2e
 * harness booting a fixture wants its players in the fixture, not in the
 * tutorial) — otherwise new characters start in the tutorial ('enabled').
 */
export function resolveTutorialSetting(opts: {
  raw_value: string | undefined;
  default_world_id: string;
}): TutorialSetting {
  const configured = opts.raw_value?.trim();
  if (!configured) {
    return resolveTestWorld(opts.default_world_id) ? "disabled" : DEFAULT_TUTORIAL_SETTING;
  }
  if (!isValidTutorialSetting(configured)) {
    throw new TypeError(
      `Environment variable 'TUTORIAL_WORLD' must be one of: ${TUTORIAL_SETTINGS.join(", ")} (received '${configured}')!`,
    );
  }
  return configured;
}

/**
 * Resolve the default terrain generator id from the environment. Pure so it
 * can be unit tested.
 *
 * When DEFAULT_TERRAIN_GENERATOR is unset and the default world id names one
 * of the hardcoded test worlds (see @lorahworld/common/TestWorlds), the test
 * world's own fixture generator wins over the global default — so
 * `DEFAULT_WORLD_ID=test-bridge` alone boots a server serving that test
 * world, with every place that consults config.default_terrain_generator
 * (world row creation, world loading, default-world regeneration after an
 * admin deletion) agreeing on the fixture generator.
 */
export function resolveDefaultTerrainGeneratorId(opts: {
  raw_value: string | undefined;
  default_world_id: string;
}): string {
  const configured = opts.raw_value?.trim();
  if (!configured) {
    const testWorld = resolveTestWorld(opts.default_world_id);
    if (testWorld) {
      return testWorld.terrain_generator.id;
    }
    return DEFAULT_TERRAIN_GENERATOR_ID;
  }
  if (!isKnownTerrainGeneratorId(configured)) {
    throw new TypeError(
      `Environment variable 'TERRAIN_GENERATOR' references unknown terrain generator '${configured}'! Known generators: ${listTerrainGeneratorIds().join(", ")}`,
    );
  }
  return configured;
}

function parseTerrainGeneratorId(default_world_id: string): string {
  return resolveDefaultTerrainGeneratorId({
    raw_value: process.env.DEFAULT_TERRAIN_GENERATOR,
    default_world_id,
  });
}

/**
 * Resolve the default mob spawning setting from the environment. Pure so it
 * can be unit tested.
 *
 * Mirrors {@link resolveDefaultTerrainGeneratorId}: when DEFAULT_MOB_SPAWNING
 * is unset and the default world id names one of the hardcoded test worlds,
 * the test world's own setting wins (the fixtures for non-combat mechanics
 * spawn no mobs at all) — otherwise worlds default to 'standard'.
 */
export function resolveDefaultMobSpawning(opts: {
  raw_value: string | undefined;
  default_world_id: string;
}): MobSpawningSetting {
  const configured = opts.raw_value?.trim();
  if (!configured) {
    const testWorld = resolveTestWorld(opts.default_world_id);
    if (testWorld) {
      return testWorld.mob_spawning;
    }
    return DEFAULT_MOB_SPAWNING_SETTING;
  }
  if (!isValidMobSpawningSetting(configured)) {
    throw new TypeError(
      `Environment variable 'DEFAULT_MOB_SPAWNING' must be one of: ${MOB_SPAWNING_SETTINGS.join(", ")} (received '${configured}')!`,
    );
  }
  return configured;
}

function parseMobSpawning(default_world_id: string): MobSpawningSetting {
  return resolveDefaultMobSpawning({
    raw_value: process.env.DEFAULT_MOB_SPAWNING,
    default_world_id,
  });
}

/**
 * Resolve the default inventory-on-death rule from the environment. Pure so
 * it can be unit tested.
 *
 * Mirrors {@link resolveDefaultMobSpawning}: when DEFAULT_INVENTORY_ON_DEATH
 * is unset and the default world id names one of the hardcoded test worlds,
 * the test world's own rule wins (the fixtures keep everything, so a killed
 * test player never litters the scene) — otherwise worlds default to
 * 'keep_all'.
 */
export function resolveDefaultInventoryOnDeath(opts: {
  raw_value: string | undefined;
  default_world_id: string;
}): InventoryOnDeathSetting {
  const configured = opts.raw_value?.trim();
  if (!configured) {
    const testWorld = resolveTestWorld(opts.default_world_id);
    if (testWorld) {
      return testWorld.inventory_on_death;
    }
    return DEFAULT_INVENTORY_ON_DEATH_SETTING;
  }
  if (!isValidInventoryOnDeathSetting(configured)) {
    throw new TypeError(
      `Environment variable 'DEFAULT_INVENTORY_ON_DEATH' must be one of: ${INVENTORY_ON_DEATH_SETTINGS.join(", ")} (received '${configured}')!`,
    );
  }
  return configured;
}

function parseInventoryOnDeath(default_world_id: string): InventoryOnDeathSetting {
  return resolveDefaultInventoryOnDeath({
    raw_value: process.env.DEFAULT_INVENTORY_ON_DEATH,
    default_world_id,
  });
}

/**
 * Resolve the default dungeon portal setting from the environment. Pure so
 * it can be unit tested.
 *
 * Mirrors {@link resolveDefaultInventoryOnDeath}: when DEFAULT_DUNGEON_PORTALS
 * is unset and the default world id names one of the hardcoded test worlds,
 * the test world's own setting wins (the fixtures keep rifts out of their
 * scenes) — otherwise worlds default to 'enabled'.
 */
export function resolveDefaultDungeonPortals(opts: {
  raw_value: string | undefined;
  default_world_id: string;
}): DungeonPortalsSetting {
  const configured = opts.raw_value?.trim();
  if (!configured) {
    const testWorld = resolveTestWorld(opts.default_world_id);
    if (testWorld) {
      return testWorld.dungeon_portals;
    }
    return DEFAULT_DUNGEON_PORTALS_SETTING;
  }
  if (!isValidDungeonPortalsSetting(configured)) {
    throw new TypeError(
      `Environment variable 'DEFAULT_DUNGEON_PORTALS' must be one of: ${DUNGEON_PORTALS_SETTINGS.join(", ")} (received '${configured}')!`,
    );
  }
  return configured;
}

function parseDungeonPortals(default_world_id: string): DungeonPortalsSetting {
  return resolveDefaultDungeonPortals({
    raw_value: process.env.DEFAULT_DUNGEON_PORTALS,
    default_world_id,
  });
}

/**
 * Resolve the default building setting from the environment. Pure so it can
 * be unit tested.
 *
 * Mirrors {@link resolveDefaultDungeonPortals}: when DEFAULT_BUILDING is
 * unset and the default world id names one of the hardcoded test worlds,
 * the test world's own setting wins — otherwise worlds default to
 * 'enabled'.
 */
export function resolveDefaultBuilding(opts: {
  raw_value: string | undefined;
  default_world_id: string;
}): BuildingSetting {
  const configured = opts.raw_value?.trim();
  if (!configured) {
    const testWorld = resolveTestWorld(opts.default_world_id);
    if (testWorld) {
      return testWorld.building;
    }
    return DEFAULT_BUILDING_SETTING;
  }
  if (!isValidBuildingSetting(configured)) {
    throw new TypeError(
      `Environment variable 'DEFAULT_BUILDING' must be one of: ${BUILDING_SETTINGS.join(", ")} (received '${configured}')!`,
    );
  }
  return configured;
}

function parseBuilding(default_world_id: string): BuildingSetting {
  return resolveDefaultBuilding({
    raw_value: process.env.DEFAULT_BUILDING,
    default_world_id,
  });
}

/**
 * Resolve the default PvP setting from the environment. Pure so it can be
 * unit tested.
 *
 * Mirrors {@link resolveDefaultBuilding}: when DEFAULT_PVP is unset and the
 * default world id names one of the hardcoded test worlds, the test world's
 * own setting wins — otherwise worlds default to 'enabled'.
 */
export function resolveDefaultPvp(opts: {
  raw_value: string | undefined;
  default_world_id: string;
}): PvpSetting {
  const configured = opts.raw_value?.trim();
  if (!configured) {
    const testWorld = resolveTestWorld(opts.default_world_id);
    if (testWorld) {
      return testWorld.pvp;
    }
    return DEFAULT_PVP_SETTING;
  }
  if (!isValidPvpSetting(configured)) {
    throw new TypeError(
      `Environment variable 'DEFAULT_PVP' must be one of: ${PVP_SETTINGS.join(", ")} (received '${configured}')!`,
    );
  }
  return configured;
}

function parsePvp(default_world_id: string): PvpSetting {
  return resolveDefaultPvp({
    raw_value: process.env.DEFAULT_PVP,
    default_world_id,
  });
}

/**
 * Resolve the default mob despawning setting from the environment. Pure so
 * it can be unit tested.
 *
 * Mirrors {@link resolveDefaultMobSpawning}: when DEFAULT_MOB_DESPAWNING is
 * unset and the default world id names one of the hardcoded test worlds, the
 * test world's own setting wins (fixtures never cull hand-placed mobs) —
 * otherwise worlds default to 'distant'.
 */
export function resolveDefaultMobDespawning(opts: {
  raw_value: string | undefined;
  default_world_id: string;
}): MobDespawningSetting {
  const configured = opts.raw_value?.trim();
  if (!configured) {
    const testWorld = resolveTestWorld(opts.default_world_id);
    if (testWorld) {
      return testWorld.mob_despawning;
    }
    return DEFAULT_MOB_DESPAWNING_SETTING;
  }
  if (!isValidMobDespawningSetting(configured)) {
    throw new TypeError(
      `Environment variable 'DEFAULT_MOB_DESPAWNING' must be one of: ${MOB_DESPAWNING_SETTINGS.join(", ")} (received '${configured}')!`,
    );
  }
  return configured;
}

function parseMobDespawning(default_world_id: string): MobDespawningSetting {
  return resolveDefaultMobDespawning({
    raw_value: process.env.DEFAULT_MOB_DESPAWNING,
    default_world_id,
  });
}

/**
 * Resolve the default atmosphere type from the environment. Pure so it can
 * be unit tested.
 *
 * Mirrors {@link resolveDefaultMobSpawning}: when DEFAULT_ATMOSPHERE is unset
 * and the default world id names one of the hardcoded test worlds, the test
 * world's own atmosphere wins — otherwise worlds default to the open-sky
 * 'overworld'.
 */
export function resolveDefaultAtmosphere(opts: {
  raw_value: string | undefined;
  default_world_id: string;
}): AtmosphereTypeId {
  const configured = opts.raw_value?.trim();
  if (!configured) {
    const testWorld = resolveTestWorld(opts.default_world_id);
    if (testWorld) {
      return testWorld.atmosphere;
    }
    return DEFAULT_ATMOSPHERE_TYPE_ID;
  }
  if (!isValidAtmosphereTypeId(configured)) {
    throw new TypeError(
      `Environment variable 'DEFAULT_ATMOSPHERE' must be one of: ${ATMOSPHERE_TYPE_IDS.join(", ")} (received '${configured}')!`,
    );
  }
  return configured;
}

function parseAtmosphere(default_world_id: string): AtmosphereTypeId {
  return resolveDefaultAtmosphere({
    raw_value: process.env.DEFAULT_ATMOSPHERE,
    default_world_id,
  });
}

/**
 * Resolve the default movement friction (ground + air) from the environment.
 * Pure so it can be unit tested.
 *
 * Mirrors {@link resolveDefaultMobSpawning}: each coefficient that is unset
 * falls back to the test world's own friction when the default world id
 * names one of the hardcoded test worlds, and otherwise to the shipped
 * default (see packages/lorahworld-common/src/physics/MovementFriction.ts).
 * A configured value must be a finite number in [0, MAX_MOVEMENT_FRICTION].
 */
export function resolveDefaultMovementFriction(opts: {
  raw_ground_friction: string | undefined;
  raw_air_friction: string | undefined;
  default_world_id: string;
}): WorldMovementFriction {
  const testWorld = resolveTestWorld(opts.default_world_id);
  const fallback: WorldMovementFriction =
    testWorld?.movement_friction ?? DEFAULT_WORLD_MOVEMENT_FRICTION;

  const parse = (
    variable: "DEFAULT_GROUND_FRICTION" | "DEFAULT_AIR_FRICTION",
    raw_value: string | undefined,
    fallback_value: number,
  ): number => {
    const configured = raw_value?.trim();
    if (!configured) {
      return fallback_value;
    }
    const parsed: number = Number(configured);
    if (!isValidMovementFrictionCoefficient(parsed)) {
      throw new TypeError(
        `Environment variable '${variable}' must be a number between 0 (frictionless) and ${MAX_MOVEMENT_FRICTION} (received '${configured}')!`,
      );
    }
    return parsed;
  };

  return {
    ground_friction: parse(
      "DEFAULT_GROUND_FRICTION",
      opts.raw_ground_friction,
      fallback.ground_friction,
    ),
    air_friction: parse(
      "DEFAULT_AIR_FRICTION",
      opts.raw_air_friction,
      fallback.air_friction,
    ),
  };
}

function parseMovementFriction(default_world_id: string): WorldMovementFriction {
  return resolveDefaultMovementFriction({
    raw_ground_friction: process.env.DEFAULT_GROUND_FRICTION,
    raw_air_friction: process.env.DEFAULT_AIR_FRICTION,
    default_world_id,
  });
}

/**
 * Decide whether the DANGEROUSLY_ALLOW_INSECURE_UID_AUTH flag is honored.
 *
 * Pure so it can be unit tested. Throws plain Errors (never via the winston
 * logger — logger.ts loads this module at import time, so importing it here
 * would create a cycle).
 *
 * The app environment is authoritative:
 * - unset / anything but "true" → disabled
 * - "true" in the 'staging' or 'production' environment → throws (refuse to
 *   boot rather than run without authentication)
 * - "true" in the 'development' environment with NODE_ENV=production → throws
 *   (a production build claiming the development environment is a misconfig)
 * - "true" in the 'development' or 'test' environment → enabled. Test
 *   deployments may legitimately run the compiled production binary, so
 *   NODE_ENV is not consulted for 'test'.
 */
export function parseInsecureUidAuthFlag(opts: {
  environment: SchemaVaultsAppEnvironment;
  raw_flag_value: string | undefined;
  node_env: string | undefined;
}): boolean {
  const { environment, raw_flag_value, node_env } = opts;

  if (raw_flag_value?.trim() !== "true") {
    return false;
  }

  if (environment === "staging" || environment === "production") {
    throw new Error(
      `Refusing to boot: DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true in the '${environment}' environment. ` +
        "This flag disables authentication and is only allowed in the development and test environments.",
    );
  }

  if (environment === "development" && node_env === "production") {
    throw new Error(
      "Refusing to boot: DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true with NODE_ENV=production in the 'development' environment. " +
        "A production build claiming the development environment is a misconfiguration.",
    );
  }

  return true;
}

/**
 * Read the optional shared game server password from the environment.
 *
 * Pure so it can be unit tested. Surrounding whitespace is trimmed (a `.env`
 * file or compose interpolation easily picks up a stray trailing space), and an
 * unset/blank value means "no password required" rather than "the empty string
 * is the password" — otherwise a misconfigured deployment would lock every
 * player out instead of staying open.
 */
export function parseGameServerPassword(
  raw_value: string | undefined,
): string | null {
  if (typeof raw_value !== "string") {
    return null;
  }
  const password: string = raw_value.trim();
  if (password.length === 0) {
    return null;
  }
  return password;
}

/**
 * Read the uids to grant admin rights to on boot from the environment.
 *
 * Pure so it can be unit tested. Accepts a comma- and/or whitespace-separated
 * list ("a, b" or "a b"), ignores blanks, and de-duplicates. Unset or blank
 * means "grant nobody" — existing admins in the database are untouched either
 * way, since this only ever adds.
 */
export function parseAdminUids(raw_value: string | undefined): readonly string[] {
  if (typeof raw_value !== "string") {
    return [];
  }
  const uids: string[] = raw_value
    .split(/[\s,]+/)
    .map((uid: string): string => uid.trim())
    .filter((uid: string): boolean => uid.length > 0);
  return [...new Set(uids)];
}

function parsePort(): number {
  let PORT_ENV_VAR = process.env.PORT;
  if (!PORT_ENV_VAR) {
    if (process.env.NODE_ENV !== "test") {
      throw new Error(
        `${SERVER_NAME} did not receive port number to listen on! Ensure environment variable 'PORT' is set!`,
      );
    } else {
      PORT_ENV_VAR = "4269";
    }
  }
  const parsed = Number.parseInt(PORT_ENV_VAR);
  if (isNaN(parsed)) {
    throw new TypeError(
      `${SERVER_NAME} received invalid port number to listen on!`,
    );
  }
  return parsed satisfies number;
}

function parseServerConfig(): LorahworldServerRuntimeConfig {
  let tickrate: number = DEFAULT_SERVER_TICKRATE;
  if (process.env.TICKRATE && typeof process.env.TICKRATE === "string") {
    const parsed_tickrate = Number.parseInt(process.env.TICKRATE);
    if (isNaN(parsed_tickrate)) {
      throw new TypeError(
        "Failed to parse tickrate for server from environment variables!",
      );
    }
    tickrate = parsed_tickrate;
  }

  const debug: boolean =
    typeof process.env.DEBUG === "string" && process.env.DEBUG.includes("true");
  const environment = getAppEnvironment();

  // Parsed before the terrain generator: a default world id naming one of the
  // hardcoded test worlds implies that test world's fixture generator.
  const default_world_id: string = parseDefaultWorldId();
  const default_movement_friction: WorldMovementFriction =
    parseMovementFriction(default_world_id);

  const dangerously_allow_insecure_uid_auth: boolean = parseInsecureUidAuthFlag({
    environment,
    raw_flag_value: process.env.DANGEROUSLY_ALLOW_INSECURE_UID_AUTH,
    node_env: process.env.NODE_ENV,
  });

  let api_server_id: ApiServerId;
  try {
    api_server_id = getSchemavaultsApiServerId();
  } catch (e: unknown) {
    // Insecure dev mode has no auth server to scope tokens to, so the blank
    // placeholder id is fine there too.
    if (environment === 'test' || dangerously_allow_insecure_uid_auth) {
      api_server_id = "lorahworld-server";
    } else {
      throw e;
    }
  }

  return {
    environment,
    api_server_id,
    dangerously_allow_insecure_uid_auth,
    game_server_password: parseGameServerPassword(
      process.env.GAME_SERVER_PASSWORD,
    ),
    // The built-in minimum unless set; throws (refusing to boot) on a value
    // that is not a semver range
    accepted_client_versions: parseAcceptedClientVersions(
      process.env.ACCEPTED_CLIENT_VERSIONS,
    ),
    admin_uids: parseAdminUids(process.env.ADMIN_UIDS),
    perf: parsePerfReportingConfig(process.env),
    // Throws (refusing to boot) on a set but unusable URL, e.g. plain http
    // in production.
    resource_url: getSchemaVaultsResourceUrl(environment),
    socket_ping_timeout_ms: parseSocketPingTimeoutMs(process.env.SOCKET_PING_TIMEOUT_MS),
    tutorial_world: resolveTutorialSetting({
      raw_value: process.env.TUTORIAL_WORLD,
      default_world_id,
    }),
    autosave_interval_ms: parseAutosaveIntervalMs(process.env.AUTOSAVE_INTERVAL_SECONDS),
    shutdown_timeout_ms: parseShutdownTimeoutMs(process.env.SHUTDOWN_TIMEOUT_SECONDS),
    tickrate,
    ticks_per_game_day: IN_GAME_DAY_TICKS,
    debug,
    game_server_port: parsePort(),
    server_name: SERVER_NAME,
    max_players: DEFAULT_MAX_PLAYERS,
    respawn_time: tickrate * 2,
    max_health: 100,
    max_mana: 100,
    chunk_size: DefaultChunkSize,
    chunk_render_distance: DefaultChunkRenderDistance,
    client_max_render_distance: DefaultClientMaxRenderDistance,
    default_world_id,
    default_terrain_generator: parseTerrainGeneratorId(default_world_id),
    default_mob_spawning: parseMobSpawning(default_world_id),
    default_mob_despawning: parseMobDespawning(default_world_id),
    default_ground_friction: default_movement_friction.ground_friction,
    default_air_friction: default_movement_friction.air_friction,
    default_atmosphere: parseAtmosphere(default_world_id),
    default_inventory_on_death: parseInventoryOnDeath(default_world_id),
    default_dungeon_portals: parseDungeonPortals(default_world_id),
    default_building: parseBuilding(default_world_id),
    default_pvp: parsePvp(default_world_id),
  } as const satisfies LorahworldServerRuntimeConfig;
}

/**
 * Strip the server-only flags and secrets off the runtime config, leaving the
 * shared {@link LorahworldServerConfig} that may be announced to clients (the
 * `serverConfig` socket event). The result is validated against the strict
 * shared schema so a future server-only field can never leak onto the wire
 * unnoticed.
 */
export function toPublicServerConfig(
  config: LorahworldServerRuntimeConfig,
): LorahworldServerConfig {
  const {
    dangerously_allow_insecure_uid_auth: _server_only,
    game_server_password: _secret,
    accepted_client_versions: _accepted_client_versions,
    admin_uids: _admins,
    perf: _perf,
    resource_url: _resource_url,
    socket_ping_timeout_ms: _ping_timeout,
    tutorial_world: _tutorial,
    autosave_interval_ms: _autosave,
    shutdown_timeout_ms: _shutdown_timeout,
    ...publicConfig
  } = config;
  return serverConfigSchema.parse(
    publicConfig satisfies LorahworldServerConfig,
  );
}

export class ServerConfigLoader {
  private config: LorahworldServerRuntimeConfig;
  private static instance: ServerConfigLoader;

  private constructor() {
    this.config = parseServerConfig();
  }

  public static load(): LorahworldServerRuntimeConfig {
    if (!ServerConfigLoader.instance) {
      ServerConfigLoader.instance = new ServerConfigLoader();
    }
    return ServerConfigLoader.instance.config;
  }
}

export default ServerConfigLoader;
