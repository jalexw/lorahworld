// in-process-world-runtime.ts
//
// The world runtime (world/world-runtime.ts) of a game played offline:
// worlds run in-process (in-process-world-worker.ts) and nothing is written
// anywhere that outlives the page.
//
// A world's settings and its dungeon record come from the storage, like the
// dedicated server's. Its terrain and blocks are not stored at all: a world
// boots empty and generates its chunks as they are walked into, and what is
// built in it lives in the running world only — so the local server keeps
// worlds running while they are empty (see create-local-game-server.ts)
// rather than tearing them down and losing them. What players carry between
// worlds, and dungeons' progress, go to the (in-memory) storage through the
// same serialized queue as on the dedicated server.

import type { ILogger } from "@lorahworld/common/ILogger";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import { createEmptyWorldBlockData } from "@lorahworld/common/Blocks";
import type { WorldDungeon } from "@lorahworld/common/Dungeons";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import { getWorldDayLengthMs, resolveWorldTimeEpochMs } from "@lorahworld/common/WorldTime";
import type { IGameServerStorage } from "@/storage/IGameServerStorage";
import WorldPersistenceQueue from "@/terrain/WorldPersistenceQueue";
import type {
  ILoadedWorldTerrain,
  IWorldRuntime,
  IWorldWorker,
} from "@/world/world-runtime";
import createInProcessWorldWorker from "./in-process-world-worker";

export interface ICreateInProcessWorldRuntimeOpts {
  storage: IGameServerStorage;
  config: LorahworldServerConfig;
  logger: ILogger;
}

export function createInProcessWorldRuntime({
  storage,
  config,
  logger,
}: ICreateInProcessWorldRuntimeOpts): IWorldRuntime {
  return {
    // Nothing to write terrain or blocks to: the worlds need not report them
    persistsWorldEdits: false,

    createWorker(): IWorldWorker {
      return createInProcessWorldWorker();
    },

    async loadTerrain(worldId: string): Promise<ILoadedWorldTerrain> {
      // A world booted before it was ever stored is stored with the
      // server's defaults (the stored world wins)
      const world: WorldDefinition = await storage.worlds.ensureExists({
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
      const dungeon: WorldDungeon | null = await storage.dungeons.get(worldId);
      return {
        // Nothing is stored: every chunk is generated afresh
        terrain: { terrains: {}, chunks: {} },
        blocks: createEmptyWorldBlockData(),
        terrain_generator: world.terrain_generator,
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
        saveChunk: async (): Promise<void> => {},
        persistBlockEdit: async (): Promise<void> => {},
        persistPlayerState: (snapshot) =>
          storage.characterStates.save(snapshot.character_id, snapshot.state),
        persistDungeonProgress: (progress) =>
          storage.dungeons.saveProgress(worldId, progress),
        logger,
      });
    },
  };
}

export default createInProcessWorldRuntime;
