// world-runtime.ts
//
// The dedicated server's world runtime (`@lorahworld/game-server`'s
// IWorldRuntime): each world's game loop runs on a Bun worker thread of its
// own, and its terrain, blocks and departing players are loaded from and
// persisted to Postgres.

import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Kysely } from "@schemavaults/dbh";
import type { LorahworldServerDatabaseTables } from "@/db";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { IWorldTerrainData } from "@lorahworld/common/TerrainMap";
import type { ILogger } from "@lorahworld/common/ILogger";
import {
  getWorldDayLengthMs,
  resolveWorldTimeEpochMs,
} from "@lorahworld/common/WorldTime";
import WorldPersistenceQueue from "@lorahworld/game-server/terrain/WorldPersistenceQueue";
import type {
  ILoadedWorldTerrain,
  IWorldRuntime,
  IWorldWorker,
} from "@lorahworld/game-server/world/world-runtime";
import { asSocketBinary } from "./socket-binary";
import ensureWorldExists from "@/db/queries/worlds/ensureWorldExists";
import loadWorldTerrain from "@/db/queries/world-terrain/loadWorldTerrain";
import saveChunkTerrain from "@/db/queries/world-terrain/saveChunkTerrain";
import loadWorldBlocks from "@/db/queries/world-blocks/loadWorldBlocks";
import saveChunkBlocks from "@/db/queries/world-blocks/saveChunkBlocks";
import applyBlockEdit from "@/db/queries/world-blocks/applyBlockEdit";
import saveCharacterState from "@/db/queries/character-states/saveCharacterState";
import getWorldDungeon from "@/db/queries/world-dungeons/getWorldDungeon";
import saveWorldDungeonProgress from "@/db/queries/world-dungeons/saveWorldDungeonProgress";
import type { WorldDungeon } from "@lorahworld/common/Dungeons";
import type { IWorldBlockData } from "@lorahworld/common/Blocks";
import type {
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  BuildingSetting,
  MobDespawningSetting,
  MobSpawningSetting,
  WorldMovementFriction,
} from "@lorahworld/common/WorldDefinition";
import type { AtmosphereTypeId } from "@lorahworld/common/Atmosphere";
import type {
  TMainToWorkerMessage,
  TWorkerToMainMessage,
} from "@lorahworld/game-server/world/world-messages";

/**
 * Locate the world worker module. In development Bun runs the TypeScript source
 * directly, so the `.ts` sibling exists; the production build (see
 * `build:bundle`) emits a bundled `.js` chunk next to the entrypoint instead.
 * The path is built from a variable extension so Bun's bundler does not try to
 * statically resolve it (it cannot rewrite `new Worker(new URL(...))` here).
 */
export function resolveWorkerUrl(base: string = import.meta.url): URL {
  for (const ext of ["ts", "js"] as const) {
    const candidate = new URL(`./world.worker.${ext}`, base);
    try {
      if (existsSync(fileURLToPath(candidate))) {
        return candidate;
      }
    } catch {
      // ignore and try the next extension
    }
  }
  // Default to the bundled chunk name when neither could be stat-checked.
  const fallbackExt = "js";
  return new URL(`./world.worker.${fallbackExt}`, base);
}

export type { IWorldWorker, ILoadedWorldTerrain, IWorldRuntime };

export interface ICreateWorldRuntimeOpts {
  db: Kysely<LorahworldServerDatabaseTables>;
  config: LorahworldServerConfig;
  logger: ILogger;
}

/**
 * Production runtime: spawns the real Bun worker thread, loads terrain from
 * Postgres, and persists chunks back to it.
 */
export function createWorldRuntime({
  db,
  config,
  logger,
}: ICreateWorldRuntimeOpts): IWorldRuntime {
  return {
    // The Socket.IO engine only sends Node Buffers as binary
    socketBinary: asSocketBinary,

    createWorker(): IWorldWorker {
      const worker = new Worker(resolveWorkerUrl(), { type: "module" });
      return {
        postMessage: (message: TMainToWorkerMessage): void => {
          worker.postMessage(message);
        },
        terminate: (): void => {
          worker.terminate();
        },
        addEventListener: (
          type: "message",
          listener: (event: { data: TWorkerToMainMessage }) => void,
        ): void => {
          worker.addEventListener(type, (event: MessageEvent): void => {
            listener({ data: event.data as TWorkerToMainMessage });
          });
        },
      };
    },

    async loadTerrain(worldId: string): Promise<ILoadedWorldTerrain> {
      // Auto-create the row if a brand new world is being booted (the default
      // world is also ensured at startup). The stored generator wins.
      const world = await ensureWorldExists(db, {
        id: worldId,
        name: worldId,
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
      });
      const dungeon: WorldDungeon | null = await getWorldDungeon(db, worldId);
      const terrain: IWorldTerrainData = await loadWorldTerrain(db, worldId, logger);
      const blocks: IWorldBlockData = await loadWorldBlocks(
        db,
        worldId,
        config.chunk_size,
        logger,
      );
      return {
        terrain,
        blocks,
        terrain_generator: world.terrain_generator,
        // A world whose time was set by an admin resumes from that time (and
        // has kept running since), not from its original epoch.
        time_epoch_ms: resolveWorldTimeEpochMs({
          time_epoch_ms: world.time_epoch_ms,
          day_length_ms: getWorldDayLengthMs(config),
          time_override: world.time_override,
        }),
        mob_spawning: world.mob_spawning,
        mob_despawning: world.mob_despawning,
        movement_friction: {
          ground_friction: world.ground_friction,
          air_friction: world.air_friction,
        },
        atmosphere: world.atmosphere,
        inventory_on_death: world.inventory_on_death,
        dungeon_portals: world.dungeon_portals,
        building: world.building,
        pvp: world.pvp,
        dungeon,
      };
    },

    createPersistenceQueue(worldId: string): WorldPersistenceQueue {
      return new WorldPersistenceQueue({
        // One transaction per chunk: a crash can no longer persist the
        // terrain row without its generated blocks (which would silently
        // lose the chunk's trees — terrain present means "already
        // generated", so they would never be regenerated).
        saveChunk: async (chunk, terrains, blocks) => {
          await db.transaction().execute(async (trx) => {
            await saveChunkTerrain(trx, {
              world_id: worldId,
              chunk_x: chunk.x,
              chunk_y: chunk.y,
              terrains,
            });
            await saveChunkBlocks(trx, {
              world_id: worldId,
              chunk_x: chunk.x,
              chunk_y: chunk.y,
              blocks,
            });
          });
        },
        // A map edit (a prefab, a stroke of the terrain brush) is many
        // writes, and lands whole or not at all
        persistBlockEdit: (edit) =>
          edit.kind === "mapEdited"
            ? db.transaction().execute((trx) =>
                applyBlockEdit(trx, { world_id: worldId, chunk_size: config.chunk_size, edit }),
              )
            : applyBlockEdit(db, {
                world_id: worldId,
                chunk_size: config.chunk_size,
                edit,
              }),
        // What a departing player carries out, keyed by their character
        persistPlayerState: (snapshot) =>
          saveCharacterState(db, {
            character_id: snapshot.character_id,
            state: snapshot.state,
          }),
        // A dungeon's slain roster and cleared flag
        persistDungeonProgress: (progress) =>
          saveWorldDungeonProgress(db, { world_id: worldId, progress }),
        logger,
      });
    },
  };
}
